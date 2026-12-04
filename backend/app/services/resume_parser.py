"""Resume skill & structural analysis decoupled from document extraction/OCR."""
from __future__ import annotations

import re

from app.services.document_extractor import (
    DocumentExtractionError,
    extract_document_text,
    extract_docx_document,
    extract_pdf_document,
)
from app.services.document_storage import validate_uploaded_document
from app.services.resume_recommendations import build_resume_recommendations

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
    "Python": ["python", "python3"],
    "Java": ["java", "core java"],
    "JavaScript": ["javascript", "js"],
    "TypeScript": ["typescript", "ts"],
    "HTML": ["html", "html5"],
    "CSS": ["css", "css3", "tailwind", "tailwindcss"],
    "SQL": ["sql", "mysql", "sqlite", "t-sql", "pl/sql"],
    "PostgreSQL": ["postgresql", "postgres"],
    "MongoDB": ["mongodb", "mongo"],
    "Redis": ["redis"],
    "React": ["react", "reactjs", "react.js", "next.js", "nextjs"],
    "Node.js": ["node.js", "nodejs", "express.js", "expressjs"],
    "FastAPI": ["fastapi"],
    "REST APIs": ["rest api", "rest apis", "restful"],
    "Machine Learning": ["machine learning", "scikit-learn", "sklearn", "ml", "xgboost"],
    "Deep Learning": ["deep learning", "neural network", "cnn", "transformer"],
    "Generative AI": ["generative ai", "gen ai", "genai", "llm", "llms", "rag", "langchain"],
    "PyTorch": ["pytorch"],
    "TensorFlow": ["tensorflow", "keras"],
    "Docker": ["docker", "containerization"],
    "Kubernetes": ["kubernetes", "k8s"],
    "AWS": ["aws", "amazon web services"],
    "Google Cloud": ["gcp", "google cloud"],
    "Microsoft Azure": ["azure", "microsoft azure"],
    "CI/CD": ["ci/cd", "ci cd", "github actions", "jenkins"],
    "Automated Testing": ["pytest", "junit", "playwright", "selenium", "unit testing"],
    "Microservices": ["microservices", "distributed systems"],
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
    return extract_pdf_document(file_bytes).extracted_text


def extract_docx_text(file_bytes: bytes) -> str:
    return extract_docx_document(file_bytes).extracted_text


def extract_resume_text(filename: str, file_bytes: bytes) -> str:
    if not filename or "." not in filename:
        raise ValueError("Only PDF, DOCX, and TXT files are supported.")
    extension = filename.lower().rsplit(".", 1)[-1]
    if extension not in {"pdf", "docx", "txt"}:
        raise ValueError("Only PDF, DOCX, and TXT files are supported.")
    return extract_document_text(extension, file_bytes).extracted_text


def extract_text_from_bytes(filename: str, raw: bytes) -> tuple[str, str]:
    validated = validate_uploaded_document(filename, None, raw)
    result = extract_document_text(validated.extension, raw)
    return result.extracted_text, result.extraction_method


def analyze_resume_text(
    filename: str,
    text: str,
    *,
    extractor_used: str = "reviewed_text",
    page_count: int = 1,
    ocr_pages: list[int] | None = None,
    document_id: str | None = None,
    target_role: str | None = None,
    db=None,
) -> dict:
    """Run deterministic skill and structural resume diagnostics on already-extracted text."""
    cleaned = (text or "").strip()
    if not cleaned:
        raise DocumentExtractionError("Extracted resume text is empty.", 422)

    text = cleaned
    extractor = extractor_used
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

    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip() and not re.match(r"^---\s*Page\s+\d+\s*---$", line.strip())
    ]
    education_pattern = re.compile(
        r"\b(b\.?tech|b\.?e|b\.?s|b\.?sc|m\.?tech|m\.?s|bachelor|master|university|college|institute|cgpa|gpa|degree)\b",
        re.I,
    )
    project_pattern = re.compile(
        r"\b(project|projects|built|developed|implemented|deployed|architected|created)\b",
        re.I,
    )
    education_lines = [
        line for line in lines if "@" not in line and education_pattern.search(line)
    ][:4]
    project_lines = [
        line for line in lines if project_pattern.search(line)
    ][:4]

    extracted_education = [
        {
            "degree": line[:120],
            "institution": "Extracted from uploaded document",
            "period": "",
        }
        for line in education_lines
    ]
    extracted_projects = [
        {
            "name": line[:80],
            "summary": line[:220],
            "technologies": [
                sk for sk in detected if sk.lower() in line.lower()
            ][:5],
        }
        for line in project_lines
    ]

    has_education = bool(education_lines)
    has_projects = bool(project_lines)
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

    recs = build_resume_recommendations(detected, target_role=target_role, db=db)

    return {
        "document_id": document_id,
        "file_name": filename,
        "extractor_used": extractor,
        "page_count": page_count,
        "ocr_pages": ocr_pages or [],
        "character_count": len(text),
        "extracted_text_preview": text[:1200],
        "extracted_text": text,
        "detected_email": emails[0] if emails else None,
        "detected_portfolio": github_links[0] if github_links else None,
        "detected_name_guess": lines[0][:80] if lines else None,
        "extracted_education": extracted_education,
        "extracted_projects": extracted_projects,
        "extracted_skills": detected,
        "extracted_soft_skills": detected_soft,
        "inferred_target_role": recs["inferred_target_role"],
        "skill_recommendations": recs["skill_recommendations"],
        "technologies_to_learn_next": recs["technologies_to_learn_next"],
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


def analyze_resume_bytes(
    filename: str,
    raw: bytes,
    *,
    target_role: str | None = None,
    db=None,
) -> dict:
    validated = validate_uploaded_document(filename, None, raw)
    extracted = extract_document_text(validated.extension, raw)
    return analyze_resume_text(
        validated.original_filename,
        extracted.extracted_text,
        extractor_used=extracted.extraction_method,
        page_count=extracted.page_count,
        ocr_pages=extracted.ocr_pages,
        target_role=target_role,
        db=db,
    )
