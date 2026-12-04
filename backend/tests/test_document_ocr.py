"""Tests for document extraction, selective PDF OCR, storage security, and resume analysis."""
from __future__ import annotations

import io
import sys
from pathlib import Path
from unittest.mock import patch

import docx
import pymupdf
import pytesseract
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.api import documents as documents_api  # noqa: E402
from app.core.config import Settings  # noqa: E402
from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.document import UploadedDocument  # noqa: E402
from app.services import document_extractor, document_storage  # noqa: E402

AUTH_HEADERS = {"X-Student-Id": "student-ocr-test"}


def _make_pdf_bytes(pages: list[dict]) -> bytes:
    """Create a real PDF using PyMuPDF.

    Each item may define `text` (digital text) and/or `image_text` (rendered raster image page).
    """
    doc = pymupdf.open()
    for spec in pages:
        page = doc.new_page(width=595, height=842)
        if spec.get("text"):
            page.insert_text((50, 80), spec["text"], fontsize=12)
        if spec.get("image_text") is not None:
            img = Image.new("RGB", (600, 220), color=(255, 255, 255))
            draw = ImageDraw.Draw(img)
            draw.text((24, 60), spec["image_text"], fill=(15, 15, 15))
            buf = io.BytesIO()
            img.save(buf, format="PNG")
            page.insert_image(pymupdf.Rect(40, 120, 540, 320), stream=buf.getvalue())
    out = doc.tobytes()
    doc.close()
    return out


def _make_docx_bytes(text: str) -> bytes:
    document = docx.Document()
    for line in text.splitlines():
        document.add_paragraph(line)
    buf = io.BytesIO()
    document.save(buf)
    return buf.getvalue()


def _setup_isolated_client(tmp_path: Path):
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine, tables=[UploadedDocument.__table__])
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    return client, TestingSessionLocal, engine, tmp_path


def _patch_doc_settings(monkeypatch, tmp_path: Path, max_upload_bytes: int = 5 * 1024 * 1024) -> None:
    test_settings = Settings(
        document_storage_dir=str(tmp_path),
        supabase_url="",
        supabase_service_role_key="",
        max_upload_bytes=max_upload_bytes,
    )
    monkeypatch.setattr(documents_api, "settings", test_settings)
    monkeypatch.setattr(document_storage, "settings", test_settings)
    monkeypatch.setattr(document_extractor, "settings", test_settings)


def test_extract_normal_pdf_docx_and_txt(monkeypatch, tmp_path: Path) -> None:
    _patch_doc_settings(monkeypatch, tmp_path)
    client, SessionLocal, engine, _ = _setup_isolated_client(tmp_path)

    try:
        # 1. Normal multi-page digital PDF (should NOT trigger OCR)
        pdf_bytes = _make_pdf_bytes(
            [
                {"text": "Jane Doe\njane.doe@example.edu\nSkills: Python, SQL, FastAPI, Docker"},
                {"text": "Projects: Built distributed task queue in Git and Kubernetes with 99% uptime."},
            ]
        )
        with patch.object(document_extractor, "run_ocr_on_image") as mock_ocr:
            res = client.post(
                "/api/documents/extract",
                headers=AUTH_HEADERS,
                files={"file": ("../evil/Resume Final!.pdf", pdf_bytes, "application/pdf")},
            )
        assert res.status_code == 200
        mock_ocr.assert_not_called()
        body = res.json()
        assert body["extraction_method"] == "pymupdf"
        assert body["page_count"] == 2
        assert body["ocr_pages"] == []
        assert body["processing_status"] == "completed"
        assert "--- Page 1 ---" in body["extracted_text"]
        assert "--- Page 2 ---" in body["extracted_text"]
        assert body["extracted_text"].index("Jane Doe") < body["extracted_text"].index("Projects:")
        # Ensure path traversal stripped & internal storage_key/path never leaked
        assert ".." not in body["original_filename"]
        assert "/" not in body["original_filename"]
        assert "storage_key" not in body
        assert str(tmp_path) not in res.text

        # Verify original file was preserved in private local storage
        stored_files = list(tmp_path.rglob("*.pdf"))
        assert len(stored_files) == 1
        assert stored_files[0].read_bytes() == pdf_bytes

        # 2. Pass reviewed extracted text to existing resume intelligence pipeline
        analyze_res = client.post(
            "/api/resume/analyze-text",
            json={
                "document_id": body["document_id"],
                "file_name": body["original_filename"],
                "extracted_text": body["extracted_text"],
                "extraction_method": body["extraction_method"],
                "page_count": body["page_count"],
                "ocr_pages": body["ocr_pages"],
            },
        )
        assert analyze_res.status_code == 200
        analysis = analyze_res.json()
        assert "Python" in analysis["extracted_skills"]
        assert "FastAPI" in analysis["extracted_skills"]
        assert analysis["detected_email"] == "jane.doe@example.edu"
        assert analysis["inferred_target_role"]
        assert len(analysis["skill_recommendations"]) >= 1
        assert len(analysis["technologies_to_learn_next"]) >= 1
        owned_lower = {s.lower() for s in analysis["extracted_skills"]}
        for rec in analysis["skill_recommendations"]:
            assert rec["skill"].lower() not in owned_lower
        for tech in analysis["technologies_to_learn_next"]:
            assert tech["technology"].lower() not in owned_lower
            assert tech["stage"] in {"Immediate Next", "Short-Term Stack", "Production Scale"}

        # 3. DOCX file
        docx_bytes = _make_docx_bytes("Alex Builder\nalex@edu.org\nSkills: React, TypeScript, SQL")
        docx_res = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={
                "file": (
                    "resume.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert docx_res.status_code == 200
        assert docx_res.json()["extraction_method"] == "python_docx"
        assert "TypeScript" in docx_res.json()["extracted_text"]

        # 4. TXT file (UTF-8 and cp1252)
        txt_res = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={"file": ("notes.txt", "Skills: Python, AWS, Git — Lead Engineer".encode("cp1252"), "text/plain")},
        )
        assert txt_res.status_code == 200
        assert txt_res.json()["extraction_method"] == "plain_text"
        assert "AWS" in txt_res.json()["extracted_text"]

        # Verify DB persistence & ownership isolation
        with SessionLocal() as db:
            assert db.query(UploadedDocument).count() == 3
        forbidden_get = client.get(
            f"/api/documents/{body['document_id']}",
            headers={"X-Student-Id": "other-student"},
        )
        assert forbidden_get.status_code == 404
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_scanned_and_mixed_pdf_selective_ocr_and_preprocessing(monkeypatch, tmp_path: Path) -> None:
    _patch_doc_settings(monkeypatch, tmp_path)
    client, _SessionLocal, engine, _ = _setup_isolated_client(tmp_path)

    seen_modes: list[str] = []

    def fake_tesseract_ocr(img: Image.Image, lang: str | None = None, config: str = "") -> str:
        # Confirm Pillow preprocessing converted image to single-channel grayscale ('L')
        seen_modes.append(img.mode)
        return "Scanned Resume Content: Python, PyTorch, Docker, AWS"

    try:
        # 1. Pure scanned image PDF
        scanned_pdf = _make_pdf_bytes([{"image_text": "Python PyTorch Docker AWS"}])
        with patch.object(pytesseract, "image_to_string", side_effect=fake_tesseract_ocr):
            res = client.post(
                "/api/documents/extract",
                headers=AUTH_HEADERS,
                files={"file": ("scanned.pdf", scanned_pdf, "application/pdf")},
            )
        assert res.status_code == 200
        body = res.json()
        assert body["extraction_method"] == "pymupdf_ocr"
        assert body["page_count"] == 1
        assert body["ocr_pages"] == [1]
        assert "PyTorch" in body["extracted_text"]
        assert seen_modes == ["L"]

        # 2. Mixed PDF: Page 1 digital text, Page 2 scanned image
        mixed_pdf = _make_pdf_bytes(
            [
                {"text": "Page One Header: John Candidate | john@uni.edu | B.Tech Computer Science 2027"},
                {"image_text": "Page Two Skills: Kubernetes TensorFlow SQL"},
            ]
        )
        ocr_calls = 0

        def mixed_ocr(img: Image.Image, lang: str | None = None, config: str = "") -> str:
            nonlocal ocr_calls
            ocr_calls += 1
            return "Scanned Page Two Skills: Kubernetes, TensorFlow, SQL"

        with patch.object(pytesseract, "image_to_string", side_effect=mixed_ocr):
            mixed_res = client.post(
                "/api/documents/extract",
                headers=AUTH_HEADERS,
                files={"file": ("mixed.pdf", mixed_pdf, "application/pdf")},
            )
        assert mixed_res.status_code == 200
        mixed_body = mixed_res.json()
        assert ocr_calls == 1, "OCR must run ONLY on the scanned page, not the digital page"
        assert mixed_body["extraction_method"] == "pymupdf_mixed_ocr"
        assert mixed_body["page_count"] == 2
        assert mixed_body["ocr_pages"] == [2]
        assert "--- Page 1 ---" in mixed_body["extracted_text"]
        assert "--- Page 2 ---" in mixed_body["extracted_text"]
        assert mixed_body["extracted_text"].index("--- Page 1 ---") < mixed_body["extracted_text"].index("--- Page 2 ---")
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_security_validation_errors_and_ocr_failures(monkeypatch, tmp_path: Path) -> None:
    _patch_doc_settings(monkeypatch, tmp_path, max_upload_bytes=1024)
    client, SessionLocal, engine, _ = _setup_isolated_client(tmp_path)

    try:
        # Unauthenticated request rejected with 401
        unauth = client.post(
            "/api/documents/extract",
            files={"file": ("a.txt", b"Python", "text/plain")},
        )
        assert unauth.status_code == 401

        # Empty file rejected
        empty_res = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        assert empty_res.status_code == 400

        # Oversized file rejected (413)
        oversized = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={"file": ("big.txt", b"A" * 2048, "text/plain")},
        )
        assert oversized.status_code == 413

        # Unsupported extension rejected
        bad_ext = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
        )
        assert bad_ext.status_code == 400

        # Executable disguised as .pdf rejected
        spoof_pdf = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={"file": ("fake.pdf", b"MZ\x90\x00hello", "application/pdf")},
        )
        assert spoof_pdf.status_code == 400

        # Mismatched MIME type rejected
        bad_mime = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={"file": ("notes.txt", b"Python SQL", "text/html")},
        )
        assert bad_mime.status_code == 400

        # Corrupted PDF rejected
        corrupt_pdf = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={"file": ("corrupt.pdf", b"%PDF-1.4\ncorrupt-payload", "application/pdf")},
        )
        assert corrupt_pdf.status_code == 422

        # Corrupted DOCX rejected
        corrupt_docx = client.post(
            "/api/documents/extract",
            headers=AUTH_HEADERS,
            files={
                "file": (
                    "corrupt.docx",
                    b"not-a-zip-docx",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert corrupt_docx.status_code == 422

        # Restore max_upload_bytes for scanned PDF OCR failure tests
        _patch_doc_settings(monkeypatch, tmp_path, max_upload_bytes=5 * 1024 * 1024)
        scanned_pdf = _make_pdf_bytes([{"image_text": "Unreadable scan"}])

        # OCR engine missing / permission error -> 503 clear message, no fake text
        with patch.object(pytesseract, "image_to_string", side_effect=pytesseract.TesseractNotFoundError()):
            ocr_missing = client.post(
                "/api/documents/extract",
                headers=AUTH_HEADERS,
                files={"file": ("scan_missing.pdf", scanned_pdf, "application/pdf")},
            )
        assert ocr_missing.status_code == 503
        assert "Tesseract" in ocr_missing.json()["detail"]

        # OCR processing error -> 422 clear message, no fake text
        with patch.object(pytesseract, "image_to_string", side_effect=pytesseract.TesseractError(1, "ocr error")):
            ocr_err = client.post(
                "/api/documents/extract",
                headers=AUTH_HEADERS,
                files={"file": ("scan_err.pdf", scanned_pdf, "application/pdf")},
            )
        assert ocr_err.status_code == 422
        assert "OCR failed" in ocr_err.json()["detail"]

        with SessionLocal() as db:
            failed_rows = db.query(UploadedDocument).filter_by(processing_status="failed").all()
            assert len(failed_rows) >= 2
            assert all(row.extracted_text is None for row in failed_rows)
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
