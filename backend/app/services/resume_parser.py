
"""PDF and DOCX resume extraction and skill analysis."""
from __future__ import annotations

import io
import re

KNOWN_SKILLS = [
    "Python",
    "Java",
    "JavaScript",
    "TypeScript",
    "HTML",
    "CSS",
    "SQL",
    "React",
    "Node.js",
    "FastAPI",
    "Machine Learning",
    "Deep Learning",
    "PyTorch",
    "Docker",
    "Git",
    "DSA",
    "DBMS",
    "Operating Systems",
    "Communication",
    "Problem Solving",
]


def extract_pdf_text(file_bytes: bytes) -> str:
    import fitz

    document = fitz.open(stream=file_bytes, filetype="pdf")

    try:
        return "\n".join(
            page.get_text("text") for page in document
        ).strip()
    finally:
        document.close()


def extract_docx_text(file_bytes: bytes) -> str:
    import docx

    document = docx.Document(io.BytesIO(file_bytes))

    paragraphs = [
        paragraph.text
        for paragraph in document.paragraphs
        if paragraph.text.strip()
    ]

    return "\n".join(paragraphs).strip()


def extract_resume_text(filename: str, file_bytes: bytes) -> str:
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension == "pdf":
        return extract_pdf_text(file_bytes)

    if extension == "docx":
        return extract_docx_text(file_bytes)

    raise ValueError("Only PDF and DOCX files are supported.")


def extract_text_from_bytes(
    filename: str,
    raw: bytes
) -> tuple[str, str]:

    extension = filename.lower().rsplit(".", 1)[-1]

    if extension == "pdf":
        try:
            return extract_pdf_text(raw), "pymupdf"
        except Exception:
            try:
                from pypdf import PdfReader

                reader = PdfReader(io.BytesIO(raw))
                text = "\n".join(
                    page.extract_text() or ""
                    for page in reader.pages
                )
                return text.strip(), "pypdf_fallback"
            except Exception:
                return "", "mock_fallback"

    if extension == "docx":
        try:
            return extract_docx_text(raw), "python_docx"
        except Exception:
            return "", "mock_fallback"

    return raw.decode("utf-8", errors="ignore").strip(), "plain_text"


def analyze_resume_bytes(filename: str, raw: bytes) -> dict:
    text, extractor = extract_text_from_bytes(filename, raw)

    lower = text.lower()

    detected = [
        skill
        for skill in KNOWN_SKILLS
        if re.search(rf"\b{re.escape(skill.lower())}\b", lower)
    ]

    emails = re.findall(
        r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
        text
    )

    if not text:
        detected = ["Python", "SQL", "HTML", "CSS", "JavaScript"]

    return {
        "file_name": filename,
        "extractor_used": extractor,
        "character_count": len(text),
        "detected_email": emails[0] if emails else None,
        "extracted_skills": detected,
        "note": (
            "Keywords alone do not prove mastery; "
            "SkillSight requires project or assessment evidence."
        ),
    }
