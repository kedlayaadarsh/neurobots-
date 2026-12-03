
import re

from app.models.skill import Skill


SKILL_ALIASES = {
    "Python": ["python"],
    "Java": ["java"],
    "SQL": ["sql", "structured query language"],
    "Data Structures and Algorithms": [
        "data structures and algorithms",
        "dsa",
        "data structures",
        "algorithms"
    ],
    "Git": ["git", "github", "gitlab"],
    "REST APIs": ["rest api", "restful api", "rest apis"],
    "Docker": ["docker", "containerization"],
    "PostgreSQL": ["postgresql", "postgres"],
    "Linux": ["linux"],
    "Testing": ["software testing", "unit testing", "pytest", "testing"]
}


def detect_skills(resume_text: str, available_skills: list[Skill]):
    text = resume_text.lower()
    detected = []

    for skill in available_skills:
        aliases = SKILL_ALIASES.get(skill.name, [skill.name.lower()])

        matched_terms = []

        for alias in aliases:
            pattern = r"(?<!\w)" + re.escape(alias.lower()) + r"(?!\w)"

            if re.search(pattern, text):
                matched_terms.append(alias)

        if matched_terms:
            detected.append({
                "skill_id": str(skill.id),
                "skill_name": skill.name,
                "matched_terms": matched_terms
            })

    return detected
