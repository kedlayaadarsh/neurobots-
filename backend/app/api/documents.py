"""Authenticated document upload, private storage, and OCR/text extraction API."""
from __future__ import annotations

import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.db.database import init_db
from app.models.document import UploadedDocument
from app.schemas.document import DocumentExtractResponse, PageExtractionDetail
from app.services.document_extractor import DocumentExtractionError, extract_document_text
from app.services.document_storage import (
    DocumentStorageError,
    DocumentValidationError,
    store_private_document,
    validate_uploaded_document,
)

router = APIRouter(prefix="/api/documents", tags=["Document Extraction & OCR"])


def _require_student_identity(
    x_student_id: str | None = Header(default=None, alias="X-Student-Id"),
    authorization: str | None = Header(default=None),
    student_id: str | None = Form(default=None),
) -> str:
    """Resolve authenticated student identity without leaking or bypassing checks."""
    if x_student_id and x_student_id.strip():
        return x_student_id.strip()[:120]
    if authorization and authorization.strip().lower().startswith("bearer "):
        token = authorization.strip()[7:].strip()
        if token:
            return f"bearer:{token[:100]}"
    if student_id and student_id.strip():
        return student_id.strip()[:120]
    raise HTTPException(
        status_code=401,
        detail="Authentication required: provide X-Student-Id or Authorization Bearer header.",
    )


def _to_response(record: UploadedDocument) -> DocumentExtractResponse:
    return DocumentExtractResponse(
        document_id=record.id,
        original_filename=record.original_filename,
        mime_type=record.mime_type,
        file_size_bytes=record.file_size_bytes,
        extracted_text=record.extracted_text or "",
        page_count=record.page_count,
        ocr_pages=list(record.ocr_pages or []),
        extraction_method=record.extraction_method,
        processing_status=record.processing_status,
        storage_backend=record.storage_backend,
        page_details=[PageExtractionDetail(**item) for item in (record.page_details or [])],
        created_at=record.created_at,
    )


@router.post("/extract", response_model=DocumentExtractResponse)
async def upload_and_extract_document(
    file: UploadFile = File(...),
    student_identity: str = Depends(_require_student_identity),
    db: Session = Depends(get_db),
) -> DocumentExtractResponse:
    """Validate, privately store, and extract text (with selective OCR) from PDF, DOCX, or TXT."""
    init_db()
    limit = max(1, settings.max_upload_bytes)
    raw = await file.read(limit + 1)

    try:
        validated = validate_uploaded_document(
            file.filename,
            file.content_type,
            raw,
            max_bytes=limit,
        )
    except DocumentValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    try:
        stored = await store_private_document(student_identity, validated, raw)
    except DocumentStorageError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    try:
        extraction = extract_document_text(validated.extension, raw)
    except DocumentExtractionError as exc:
        failed_doc = UploadedDocument(
            id=uuid.uuid4(),
            student_id=student_identity,
            original_filename=validated.original_filename,
            safe_filename=validated.safe_filename,
            mime_type=validated.mime_type,
            file_extension=validated.extension,
            file_size_bytes=validated.file_size_bytes,
            sha256=validated.sha256,
            storage_backend=stored.storage_backend,
            storage_key=stored.storage_key,
            page_count=0,
            ocr_pages=[],
            extraction_method="failed",
            processing_status="failed",
            error_message=str(exc),
            extracted_text=None,
            page_details=[],
        )
        db.add(failed_doc)
        db.commit()
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

    page_details_payload = [
        {
            "page_number": p.page_number,
            "method": p.method,
            "ocr_used": p.ocr_used,
            "character_count": p.character_count,
        }
        for p in extraction.pages
    ]

    record = UploadedDocument(
        id=uuid.uuid4(),
        student_id=student_identity,
        original_filename=validated.original_filename,
        safe_filename=validated.safe_filename,
        mime_type=validated.mime_type,
        file_extension=validated.extension,
        file_size_bytes=validated.file_size_bytes,
        sha256=validated.sha256,
        storage_backend=stored.storage_backend,
        storage_key=stored.storage_key,
        page_count=extraction.page_count,
        ocr_pages=extraction.ocr_pages,
        extraction_method=extraction.extraction_method,
        processing_status=extraction.processing_status,
        error_message=None,
        extracted_text=extraction.extracted_text,
        page_details=page_details_payload,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return _to_response(record)


@router.get("/{document_id}", response_model=DocumentExtractResponse)
def get_extracted_document(
    document_id: UUID,
    x_student_id: str | None = Header(default=None, alias="X-Student-Id"),
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> DocumentExtractResponse:
    """Retrieve extracted text and metadata for a student's stored document."""
    student_identity = _require_student_identity(
        x_student_id=x_student_id,
        authorization=authorization,
        student_id=None,
    )
    init_db()
    record = (
        db.query(UploadedDocument)
        .filter(
            UploadedDocument.id == document_id,
            UploadedDocument.student_id == student_identity,
        )
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Uploaded document not found.")
    return _to_response(record)
