"""Document text extraction and selective page-level OCR service.

Supports:
- Normal digital PDFs via PyMuPDF (fitz)
- Scanned / image-based PDFs via PyMuPDF rasterization + Pillow preprocessing + Tesseract OCR
- Mixed PDFs (OCR applied only to low/no-text pages, preserving reading order and page numbers)
- TXT files via Python encoding detection
- DOCX files via python-docx
"""
from __future__ import annotations

import io
import logging
import os
import re
import shutil
from dataclasses import dataclass, field
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

from app.core.config import settings

logger = logging.getLogger(__name__)


class DocumentExtractionError(ValueError):
    """Base error raised when readable text cannot be extracted."""

    def __init__(self, message: str, status_code: int = 422) -> None:
        super().__init__(message)
        self.status_code = status_code


class OcrUnavailableError(DocumentExtractionError):
    """Raised when OCR is required for scanned pages but Tesseract is missing or unusable."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=503)


class OcrProcessingError(DocumentExtractionError):
    """Raised when Tesseract OCR encounters an execution error."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=422)


@dataclass(frozen=True)
class PageExtraction:
    page_number: int
    method: str
    ocr_used: bool
    character_count: int
    text: str


@dataclass(frozen=True)
class DocumentExtractionResult:
    extracted_text: str
    page_count: int
    extraction_method: str
    processing_status: str = "completed"
    ocr_pages: list[int] = field(default_factory=list)
    pages: list[PageExtraction] = field(default_factory=list)


def _import_fitz():
    try:
        import pymupdf as fitz_mod  # type: ignore
    except ImportError:
        import fitz as fitz_mod  # type: ignore
    return fitz_mod


def resolve_tesseract_cmd() -> str | None:
    """Find a configured or standard-location Tesseract binary without leaking paths."""
    candidates = [
        settings.tesseract_cmd.strip(),
        os.getenv("TESSERACT_CMD", "").strip(),
        shutil.which("tesseract") or "",
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return candidate
    return None


def preprocess_image_for_ocr(image: Image.Image) -> Image.Image:
    """Convert page render to clean grayscale and enhance contrast for Tesseract OCR."""
    gray = ImageOps.grayscale(image)
    contrasted = ImageOps.autocontrast(gray, cutoff=1)
    enhanced = ImageEnhance.Contrast(contrasted).enhance(1.4)
    if enhanced.width >= 400 and enhanced.height >= 400:
        enhanced = enhanced.filter(ImageFilter.MedianFilter(size=3))
    return enhanced


def run_ocr_on_image(image: Image.Image, *, lang: str | None = None) -> str:
    """Run Tesseract OCR via pytesseract with graceful error translation."""
    import pytesseract

    tesseract_bin = resolve_tesseract_cmd()
    if tesseract_bin:
        pytesseract.pytesseract.tesseract_cmd = tesseract_bin

    processed = preprocess_image_for_ocr(image)
    ocr_lang = (lang or settings.ocr_lang or "eng").strip() or "eng"

    try:
        text = pytesseract.image_to_string(processed, lang=ocr_lang, config="--psm 3")
        return text.strip()
    except pytesseract.TesseractNotFoundError as exc:
        logger.error("Tesseract binary not found during OCR: %s", exc)
        raise OcrUnavailableError(
            "Scanned document requires OCR, but Tesseract OCR is not installed or configured on the server."
        ) from exc
    except (PermissionError, FileNotFoundError) as exc:
        logger.error("Tesseract binary could not be executed (%s).", type(exc).__name__)
        raise OcrUnavailableError(
            "Scanned document requires OCR, but the Tesseract OCR executable could not be started on the server."
        ) from exc
    except pytesseract.TesseractError as exc:
        logger.error("Tesseract OCR failed: %s", exc)
        raise OcrProcessingError(
            "OCR failed while reading text from a scanned page. Ensure the document is legible and try again."
        ) from exc
    except OSError as exc:
        logger.error("OS error running Tesseract OCR: %s", type(exc).__name__)
        raise OcrUnavailableError(
            "OCR engine encountered a system error while processing scanned pages."
        ) from exc


def extract_txt_document(raw: bytes) -> DocumentExtractionResult:
    """Decode TXT bytes using UTF-8 with safe fallback encodings."""
    decoded: str | None = None
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            decoded = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue

    if decoded is None:
        raise DocumentExtractionError("Could not decode TXT file as readable text.", 422)

    cleaned = decoded.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not cleaned:
        raise DocumentExtractionError("No readable text found in TXT file.", 422)

    page = PageExtraction(
        page_number=1,
        method="plain_text",
        ocr_used=False,
        character_count=len(cleaned),
        text=cleaned,
    )
    return DocumentExtractionResult(
        extracted_text=cleaned,
        page_count=1,
        extraction_method="plain_text",
        processing_status="completed",
        ocr_pages=[],
        pages=[page],
    )


def extract_docx_document(raw: bytes) -> DocumentExtractionResult:
    """Extract paragraphs and table rows from a DOCX document."""
    import docx

    try:
        document = docx.Document(io.BytesIO(raw))
    except Exception as exc:
        raise DocumentExtractionError("Could not parse DOCX file. Check that it is not corrupted.", 422) from exc

    chunks: list[str] = []
    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            chunks.append(paragraph.text.strip())
    for table in document.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                chunks.append(row_text)

    combined = "\n".join(chunks).strip()
    if not combined:
        raise DocumentExtractionError("No readable text found in DOCX file.", 422)

    page = PageExtraction(
        page_number=1,
        method="python_docx",
        ocr_used=False,
        character_count=len(combined),
        text=combined,
    )
    return DocumentExtractionResult(
        extracted_text=combined,
        page_count=1,
        extraction_method="python_docx",
        processing_status="completed",
        ocr_pages=[],
        pages=[page],
    )


def _page_needs_ocr(raw_page_text: str, min_chars: int) -> bool:
    meaningful = re.sub(r"\s+", " ", raw_page_text).strip()
    return len(meaningful) < min_chars


def extract_pdf_document(raw: bytes) -> DocumentExtractionResult:
    """Extract text page-by-page via PyMuPDF and run OCR only on low-text pages."""
    fitz_mod = _import_fitz()
    try:
        doc = fitz_mod.open(stream=raw, filetype="pdf")
    except Exception as exc:
        raise DocumentExtractionError("Could not open PDF file. It may be corrupted or encrypted.", 422) from exc

    try:
        page_count = len(doc)
        if page_count == 0:
            raise DocumentExtractionError("PDF contains zero pages.", 422)

        if getattr(doc, "needs_pass", False):
            raise DocumentExtractionError(
                "Password-protected PDFs are not supported. Upload an unlocked PDF.",
                422,
            )

        min_chars = max(1, settings.ocr_min_text_chars_per_page)
        scale = max(1.0, settings.ocr_render_dpi / 72.0)
        render_matrix = fitz_mod.Matrix(scale, scale)

        # First pass: read embedded digital text for every page to classify digital vs scanned pages.
        raw_texts: list[str] = []
        has_images_flags: list[bool] = []
        for page in doc:
            raw_texts.append((page.get_text("text") or "").strip())
            has_images_flags.append(bool(page.get_images(full=True)))

        page_results: list[PageExtraction] = []
        ocr_pages: list[int] = []
        digital_pages = 0

        for idx, page in enumerate(doc):
            page_num = idx + 1
            native_text = raw_texts[idx]
            needs_ocr = _page_needs_ocr(native_text, min_chars)

            # Run OCR when a page has embedded images and little text, or zero extractable text.
            if needs_ocr and (has_images_flags[idx] or not native_text):
                pix = page.get_pixmap(matrix=render_matrix, alpha=False)
                with Image.open(io.BytesIO(pix.tobytes("png"))) as img:
                    ocr_text = run_ocr_on_image(img)

                combined_page_text = ocr_text or native_text
                ocr_pages.append(page_num)
                page_results.append(
                    PageExtraction(
                        page_number=page_num,
                        method="tesseract_ocr",
                        ocr_used=True,
                        character_count=len(combined_page_text),
                        text=combined_page_text,
                    )
                )
            else:
                if native_text:
                    digital_pages += 1
                page_results.append(
                    PageExtraction(
                        page_number=page_num,
                        method="pymupdf",
                        ocr_used=False,
                        character_count=len(native_text),
                        text=native_text,
                    )
                )

        ordered_chunks: list[str] = []
        for p in page_results:
            if not p.text:
                continue
            if page_count > 1:
                ordered_chunks.append(f"--- Page {p.page_number} ---\n{p.text}")
            else:
                ordered_chunks.append(p.text)

        combined_text = "\n\n".join(ordered_chunks).strip()
        if not combined_text:
            raise DocumentExtractionError(
                "No readable text was found in this PDF (even after OCR).",
                422,
            )

        if ocr_pages and digital_pages > 0:
            method = "pymupdf_mixed_ocr"
        elif ocr_pages:
            method = "pymupdf_ocr"
        else:
            method = "pymupdf"

        return DocumentExtractionResult(
            extracted_text=combined_text,
            page_count=page_count,
            extraction_method=method,
            processing_status="completed",
            ocr_pages=ocr_pages,
            pages=page_results,
        )
    finally:
        doc.close()


def extract_document_text(extension: str, raw: bytes) -> DocumentExtractionResult:
    """Dispatch validated bytes to the matching extractor for pdf, docx, or txt."""
    ext = extension.lower().strip()
    if ext == "pdf":
        return extract_pdf_document(raw)
    if ext == "docx":
        return extract_docx_document(raw)
    if ext == "txt":
        return extract_txt_document(raw)
    raise DocumentExtractionError("Unsupported file extension.", 400)
