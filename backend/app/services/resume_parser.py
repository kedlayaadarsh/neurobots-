"""Real PDF (PyMuPDF) and DOCX (python-docx) resume extraction with mock fallback."""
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


def extract_text_from_bytes(filename: str, raw: bytes) -> tuple[str, str]:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        try:
            import fitz  # PyMuPDF

            doc = fitz.open(stream=raw, filetype="pdf")
            text = "\n".join(page.get_text("text") for page in doc)
            return text.strip(), "pymupdf"
        except Exception:
            try:
                from pypdf import PdfReader

                reader = PdfReader(io.BytesIO(raw))
                text = "\n".join(page.extract_text() or "" for page in reader.pages)
                return text.strip(), "pypdf_fallback"
            except Exception:
                return "", "mock_fallback"

    if lower.endswith(".docx"):
        try:
            import docx

            document = docx.Document(io.BytesIO(raw))
            text = "\n".join(p.text for p in document.paragraphs if p.text.strip())
            return text.strip(), "python_docx"
        except Exception:
            return "", "mock_fallback"

    return raw.decode("utf-8", errors="ignore").strip(), "plain_text"


def analyze_resume_bytes(filename: str, raw: bytes) -> dict:
    text, extractor = extract_text_from_bytes(filename, raw)
    lower = text.lower()
    detected = [sk for sk in KNOWN_SKILLS if re.search(rf"\b{re.escape(sk.lower())}\b", lower)]

    emails = re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    if not text:
        detected = ["Python", "SQL", "HTML", "CSS", "JavaScript"]

    return {
        "file_name": filename,
        "extractor_used": extractor,
        "character_count": len(text),
        "detected_email": emails[0] if emails else None,
        "extracted_skills": detected,
        "note": "Keywords alone do not prove mastery; SkillSight requires project or assessment evidence.",
    }
