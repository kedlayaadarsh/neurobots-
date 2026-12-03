"""PDF and DOCX resume extraction and skill analysis (no silent mock fallbacks on invalid files)."""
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
    "TensorFlow",
    "Docker",
    "Kubernetes",
    "AWS",
    "Git",
    "DSA",
    "DBMS",
    "Operating Systems",
    "Linux",
    "Data Visualization",
    "Statistics",
    "Linear Algebra",
]

SOFT_SKILLS = [
    "Communication",
    "Problem Solving",
    "Leadership",
    "Teamwork",
    "Agile",
    "Mentoring",
    "Documentation",
]

SKILL_PATTERNS: dict[str, list[str]] = {
    "Python": ["python"],
    "Java": ["java"],
    "JavaScript": ["javascript", "js"],
    "TypeScript": ["typescript", "ts"],
    "HTML": ["html", "html5"],
    "CSS": ["css", "css3", "tailwind"],
    "SQL": ["sql", "postgresql", "postgres", "mysql", "sqlite"],
    "React": ["react", "reactjs", "react.js"],
    "Node.js": ["node.js", "nodejs"],
    "FastAPI": ["fastapi"],
    "Machine Learning": ["machine learning", "scikit-learn", "sklearn", "ml"],
    "Deep Learning": ["deep learning", "neural network", "cnn", "transformer"],
    "PyTorch": ["pytorch"],
    "TensorFlow": ["tensorflow", "keras"],
    "Docker": ["docker", "containerization"],
    "Kubernetes": ["kubernetes", "k8s"],
    "AWS": ["aws", "amazon web services"],
    "Git": ["git", "github", "gitlab"],
    "DSA": ["dsa", "data structures", "algorithms", "data structures and algorithms"],
    "DBMS": ["dbms", "database management", "normalization", "acid"],
    "Operating Systems": ["operating systems", "os"],
    "Linux": ["linux", "ubuntu", "bash"],
    "Data Visualization": ["data visualization", "tableau", "power bi", "recharts", "matplotlib"],
    "Statistics": ["statistics", "probability", "hypothesis testing", "a/b testing"],
    "Linear Algebra": ["linear algebra", "numpy"],
}


def extract_pdf_text(file_bytes: bytes) -> str:
    try:
        import pymupdf as pdf_lib  # type: ignore
    except ImportError:
        import fitz as pdf_lib  # type: ignore

    document = pdf_lib.open(stream=file_bytes, filetype="pdf")
    try:
        return "\n".join(page.get_text("text") for page in document).strip()
    finally:
        document.close()


def extract_docx_text(file_bytes: bytes) -> str:
    import docx

    document = docx.Document(io.BytesIO(file_bytes))
    chunks: list[str] = []
    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            chunks.append(paragraph.text.strip())
    for table in document.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                chunks.append(row_text)
    return "\n".join(chunks).strip()


def extract_resume_text(filename: str, file_bytes: bytes) -> str:
    if not filename or "." not in filename:
        raise ValueError("Only PDF and DOCX files are supported.")
    extension = filename.lower().rsplit(".", 1)[-1]
    if extension == "pdf":
        return extract_pdf_text(file_bytes)
    if extension == "docx":
        return extract_docx_text(file_bytes)
    raise ValueError("Only PDF and DOCX files are supported.")


def extract_text_from_bytes(filename: str, raw: bytes) -> tuple[str, str]:
    if not raw:
        raise ValueError("Uploaded file is empty.")
    if not filename or "." not in filename:
        raise ValueError("Only PDF and DOCX files are supported.")

    extension = filename.lower().rsplit(".", 1)[-1]
    if extension not in {"pdf", "docx"}:
        raise ValueError("Only PDF and DOCX files are supported.")

    if extension == "pdf":
        try:
            text = extract_pdf_text(raw)
            if text:
                return text, "pymupdf"
        except Exception as exc:
            first_err = exc
        else:
            first_err = ValueError("No readable text found in PDF.")

        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(raw))
            text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
            if text:
                return text, "pypdf_fallback"
        except Exception:
            pass
        raise ValueError(f"Could not extract readable text from PDF: {first_err}")

    try:
        text = extract_docx_text(raw)
    except Exception as exc:
        raise ValueError(f"Could not parse DOCX file: {exc}") from exc

    if not text:
        raise ValueError("No readable text found in DOCX file.")
    return text, "python_docx"


def analyze_resume_bytes(filename: str, raw: bytes) -> dict:
    text, extractor = extract_text_from_bytes(filename, raw)
    lower = text.lower()

    detected: list[str] = []
    for canonical, aliases in SKILL_PATTERNS.items():
        if any(re.search(rf"(?<!\w){re.escape(alias)}(?!\w)", lower) for alias in aliases):
            detected.append(canonical)

    for skill in KNOWN_SKILLS:
        if skill not in detected and re.search(rf"(?<!\w){re.escape(skill.lower())}(?!\w)", lower):
            detected.append(skill)

    detected_soft = [
        skill
        for skill in SOFT_SKILLS
        if re.search(rf"(?<!\w){re.escape(skill.lower())}(?!\w)", lower)
    ]

    emails = re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    github_links = re.findall(r"(?:https?://)?(?:www\.)?github\.com/[A-Za-z0-9_.-]+", text, re.I)

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    has_education = any(
        kw in lower for kw in ("b.tech", "b.e", "b.s", "bachelor", "university", "college", "cgpa", "gpa")
    )
    has_projects = any(kw in lower for kw in ("project", "built", "developed", "implemented", "deployed"))
    has_metrics = bool(re.search(r"\b\d+%|\b\d+\+|\b\d+x\b", lower))

    diagnostics = [
        {
            "label": "Contact Email & Links",
            "status": "pass" if emails else "warn",
            "note": (
                f"Detected {emails[0]}" + (f" and {github_links[0]}" if github_links else "")
                if emails
                else "No email address detected in extracted text."
            ),
        },
        {
            "label": "Technical Skills Density",
            "status": "pass" if len(detected) >= 4 else "warn",
            "note": f"Detected {len(detected)} technical skills directly in document text.",
        },
        {
            "label": "Project Evidence & Metrics",
            "status": "pass" if (has_projects and has_metrics) else "warn" if has_projects else "missing",
            "note": (
                "Project descriptions and quantified metrics detected."
                if has_projects and has_metrics
                else "Project cues found; consider adding quantified outcomes (e.g., %, latency, users)."
                if has_projects
                else "Add a Projects section highlighting tools used and measurable results."
            ),
        },
        {
            "label": "Education Section",
            "status": "pass" if has_education else "warn",
            "note": "Academic credentials detected." if has_education else "Add degree, institution, and graduation year.",
        },
    ]

    completeness = min(
        98,
        35
        + (15 if emails else 0)
        + (10 if github_links else 0)
        + (15 if has_education else 0)
        + (15 if has_projects else 0)
        + min(10, len(detected) * 2),
    )
    compatibility = min(
        96,
        30 + min(45, len(detected) * 6) + (12 if has_projects else 0) + (9 if has_metrics else 0),
    )

    strengths: list[str] = []
    if detected:
        strengths.append(f"Demonstrated technical keywords: {', '.join(detected[:6])}.")
    if has_projects:
        strengths.append("Includes hands-on project descriptions suitable for technical interviews.")
    if github_links:
        strengths.append(f"Portfolio link present ({github_links[0]}).")
    if not strengths:
        strengths.append("Cleanly parseable text layout extracted via " + extractor + ".")

    missing_info: list[str] = []
    if not github_links:
        missing_info.append("No GitHub or portfolio URL detected in resume text.")
    if not has_metrics:
        missing_info.append("No quantified impact metrics (%, latency, scale) found.")
    if len(detected) < 4:
        missing_info.append("Fewer than 4 core technical skills explicitly named.")
    if not detected_soft:
        missing_info.append("Consider highlighting collaboration, documentation, or problem-solving impact.")

    return {
        "file_name": filename,
        "extractor_used": extractor,
        "character_count": len(text),
        "extracted_text_preview": text[:1200],
        "detected_email": emails[0] if emails else None,
        "detected_portfolio": github_links[0] if github_links else None,
        "detected_name_guess": lines[0][:80] if lines else None,
        "extracted_skills": detected,
        "extracted_soft_skills": detected_soft,
        "completeness_score": completeness,
        "compatibility_score": compatibility,
        "ats_diagnostics": diagnostics,
        "strengths": strengths,
        "missing_information": missing_info
        or ["No major structural omissions detected in extracted text."],
        "suggested_improvements": [
            "Verify detected skills and confirm proficiencies in your SkillSight profile.",
            "Link completed GitHub repositories in Project Lab to convert resume claims into verified proof.",
            "Run a role-specific Mock Interview targeting any missing skills.",
        ],
        "note": (
            "Extracted directly from your uploaded document. "
            "Keywords alone do not prove mastery; SkillSight validates via projects and interviews."
        ),
    }
