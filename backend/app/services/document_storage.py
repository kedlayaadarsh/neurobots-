"""Secure validation and private storage for uploaded student documents."""
from __future__ import annotations

import hashlib
import logging
import re
import uuid
import zipfile
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt"}

CANONICAL_MIME_BY_EXT: dict[str, str] = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "txt": "text/plain",
}

ACCEPTED_MIME_TYPES: dict[str, set[str]] = {
    "pdf": {"application/pdf", "application/x-pdf", "application/octet-stream", ""},
    "docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/zip",
        "application/octet-stream",
        "",
    },
    "txt": {"text/plain", "text/markdown", "application/octet-stream", ""},
}

EXECUTABLE_SIGNATURES = (
    b"MZ",        # Windows PE/EXE/DLL
    b"\x7fELF",   # Linux ELF
    b"\xca\xfe\xba\xbe",  # Mach-O
    b"#!",        # Shell script shebang
)


class DocumentValidationError(ValueError):
    """Raised when filename, extension, MIME type, size, or content fails validation."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


class DocumentStorageError(RuntimeError):
    """Raised when storing the original file in private storage fails."""


@dataclass(frozen=True)
class ValidatedUpload:
    original_filename: str
    safe_filename: str
    extension: str
    mime_type: str
    file_size_bytes: int
    sha256: str


@dataclass(frozen=True)
class StoredDocumentObject:
    storage_backend: str
    storage_key: str


def _sanitize_slug(raw: str, fallback: str = "student") -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", raw).strip("._-")
    return (cleaned[:48] if cleaned else fallback)


def build_safe_filename(original_filename: str) -> tuple[str, str]:
    """Strip paths/unsafe characters and return (sanitized_original, uuid_prefixed_safe_name)."""
    base = Path(original_filename).name
    if "." not in base:
        raise DocumentValidationError("Filename must include a valid extension (.pdf, .docx, or .txt).", 400)

    stem_raw, ext_raw = base.rsplit(".", 1)
    ext = ext_raw.lower().strip()
    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentValidationError(
            "Unsupported file type. Only PDF, DOCX, and TXT files are supported.",
            400,
        )

    safe_stem = re.sub(r"[^A-Za-z0-9_-]+", "_", stem_raw).strip("_-") or "document"
    safe_stem = safe_stem[:60]
    safe_original = f"{safe_stem}.{ext}"
    safe_stored = f"{uuid.uuid4().hex}_{safe_stem}.{ext}"
    return safe_original, safe_stored


def validate_uploaded_document(
    filename: str | None,
    declared_mime_type: str | None,
    raw: bytes,
    max_bytes: int | None = None,
) -> ValidatedUpload:
    """Validate extension, MIME type, byte size, and magic signatures before parsing."""
    if not filename or not filename.strip():
        raise DocumentValidationError("Filename is missing.", 400)

    size_limit = max_bytes or settings.max_upload_bytes
    if not raw:
        raise DocumentValidationError("Uploaded file is empty.", 400)
    if len(raw) > size_limit:
        limit_mb = round(size_limit / (1024 * 1024), 1)
        raise DocumentValidationError(f"File size must be {limit_mb:g} MB or less.", 413)

    safe_original, safe_stored = build_safe_filename(filename)
    ext = safe_original.rsplit(".", 1)[-1]

    normalized_mime = (declared_mime_type or "").split(";", 1)[0].strip().lower()
    if normalized_mime not in ACCEPTED_MIME_TYPES[ext]:
        raise DocumentValidationError(
            f"MIME type '{normalized_mime}' does not match .{ext} file extension.",
            400,
        )

    # Guard against executable payloads disguised with document extensions.
    for sig in EXECUTABLE_SIGNATURES:
        if raw.startswith(sig):
            raise DocumentValidationError(
                "Uploaded file failed security signature validation.",
                400,
            )

    if ext == "pdf":
        if not raw.lstrip()[:1024].startswith(b"%PDF-"):
            raise DocumentValidationError(
                "Invalid PDF file: missing PDF header signature.",
                422,
            )
    elif ext == "docx":
        if not raw.startswith(b"PK\x03\x04"):
            raise DocumentValidationError(
                "Invalid DOCX file: expected a valid Office Open XML (.docx) archive.",
                422,
            )
        try:
            with zipfile.ZipFile(BytesIO(raw)) as zf:
                names = set(zf.namelist())
                if "word/document.xml" not in names:
                    raise DocumentValidationError(
                        "Invalid DOCX file: missing word/document.xml content.",
                        422,
                    )
        except DocumentValidationError:
            raise
        except Exception as exc:
            raise DocumentValidationError(
                "Corrupted DOCX archive could not be verified.",
                422,
            ) from exc
    elif ext == "txt":
        if b"\x00" in raw[:4096]:
            raise DocumentValidationError(
                "Invalid TXT file: binary content is not allowed.",
                422,
            )

    digest = hashlib.sha256(raw).hexdigest()
    canonical_mime = CANONICAL_MIME_BY_EXT[ext]
    return ValidatedUpload(
        original_filename=safe_original,
        safe_filename=safe_stored,
        extension=ext,
        mime_type=canonical_mime,
        file_size_bytes=len(raw),
        sha256=digest,
    )


async def store_private_document(
    student_id: str,
    validated: ValidatedUpload,
    raw: bytes,
) -> StoredDocumentObject:
    """Persist original file into private Supabase Storage (if configured) or private local storage."""
    student_slug = _sanitize_slug(student_id)
    storage_key = f"{student_slug}/{validated.safe_filename}"

    supabase_url = settings.supabase_url.strip().rstrip("/")
    service_role_key = settings.supabase_service_role_key.strip()
    bucket = settings.supabase_storage_bucket.strip() or "student-documents"

    if supabase_url and service_role_key:
        upload_url = f"{supabase_url}/storage/v1/object/{bucket}/{storage_key}"
        headers = {
            "Authorization": f"Bearer {service_role_key}",
            "apikey": service_role_key,
            "Content-Type": validated.mime_type,
            "x-upsert": "false",
        }
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                response = await client.post(upload_url, content=raw, headers=headers)
            if response.status_code in {200, 201}:
                return StoredDocumentObject(
                    storage_backend="supabase_private",
                    storage_key=f"{bucket}/{storage_key}",
                )
            logger.warning(
                "Supabase Storage upload returned HTTP %s; falling back to private local storage.",
                response.status_code,
            )
        except Exception as exc:
            logger.warning(
                "Supabase Storage upload failed (%s); falling back to private local storage.",
                type(exc).__name__,
            )

    base_dir = Path(settings.document_storage_dir).resolve()
    target_path = (base_dir / storage_key).resolve()
    if base_dir not in target_path.parents:
        raise DocumentStorageError("Invalid storage destination.")

    try:
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_bytes(raw)
    except Exception as exc:
        raise DocumentStorageError("Could not persist uploaded document securely.") from exc

    return StoredDocumentObject(
        storage_backend="local_private",
        storage_key=storage_key,
    )
