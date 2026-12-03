"""Deterministic IT skill dictionary, alias normalization, and per-posting deduplicated extractor."""
from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class CanonicalSkillRule:
    canonical_name: str
    category: str
    aliases: tuple[str, ...]


# Maintained IT skill taxonomy with aliases to normalize variants without double-counting.
SKILL_TAXONOMY: tuple[CanonicalSkillRule, ...] = (
    # Programming Languages
    CanonicalSkillRule("Python", "Programming Languages", ("python", "python3")),
    CanonicalSkillRule("Java", "Programming Languages", ("java", "core java", "java 8", "java 11", "java 17")),
    CanonicalSkillRule("JavaScript", "Programming Languages", ("javascript", "js", "ecmascript", "es6")),
    CanonicalSkillRule("TypeScript", "Programming Languages", ("typescript", "ts")),
    CanonicalSkillRule("C++", "Programming Languages", ("c++", "cpp")),
    CanonicalSkillRule("C#", "Programming Languages", ("c#", "csharp", "c-sharp")),
    CanonicalSkillRule("Go", "Programming Languages", ("golang", "go language")),
    CanonicalSkillRule("Rust", "Programming Languages", ("rust", "rustlang")),
    CanonicalSkillRule("SQL", "Data & Databases", ("sql", "t-sql", "pl/sql", "plsql", "structured query language")),

    # AI, ML & Generative AI
    CanonicalSkillRule(
        "Machine Learning",
        "Artificial Intelligence and Machine Learning",
        ("machine learning", "ml", "scikit-learn", "sklearn", "xgboost"),
    ),
    CanonicalSkillRule(
        "Deep Learning",
        "Artificial Intelligence and Machine Learning",
        ("deep learning", "neural networks", "cnn", "rnn"),
    ),
    CanonicalSkillRule(
        "Generative AI",
        "Generative AI",
        ("generative ai", "gen ai", "genai", "llm", "llms", "large language models", "rag", "langchain", "openai api"),
    ),
    CanonicalSkillRule("PyTorch", "Artificial Intelligence and Machine Learning", ("pytorch",)),
    CanonicalSkillRule("TensorFlow", "Artificial Intelligence and Machine Learning", ("tensorflow", "keras")),
    CanonicalSkillRule("NLP", "Artificial Intelligence and Machine Learning", ("nlp", "natural language processing")),

    # Cloud Computing & DevOps
    CanonicalSkillRule("AWS", "Cloud Computing", ("aws", "amazon web services", "ec2", "s3", "aws lambda")),
    CanonicalSkillRule("Microsoft Azure", "Cloud Computing", ("azure", "microsoft azure")),
    CanonicalSkillRule("Google Cloud", "Cloud Computing", ("gcp", "google cloud", "google cloud platform")),
    CanonicalSkillRule("Docker", "DevOps", ("docker", "containerization", "containers")),
    CanonicalSkillRule("Kubernetes", "DevOps", ("kubernetes", "k8s")),
    CanonicalSkillRule("Terraform", "DevOps", ("terraform", "infrastructure as code", "iac")),
    CanonicalSkillRule("CI/CD", "DevOps", ("ci/cd", "ci cd", "github actions", "jenkins", "gitlab ci")),
    CanonicalSkillRule("Linux", "DevOps", ("linux", "ubuntu", "rhel", "bash scripting", "shell scripting")),
    CanonicalSkillRule("Git", "DevOps", ("git", "github", "gitlab", "bitbucket")),

    # Web & Mobile Development
    CanonicalSkillRule("React", "Web Development", ("react", "reactjs", "react.js", "next.js", "nextjs")),
    CanonicalSkillRule("Angular", "Web Development", ("angular", "angularjs")),
    CanonicalSkillRule("Node.js", "Web Development", ("node.js", "nodejs", "express.js", "expressjs")),
    CanonicalSkillRule("FastAPI", "Web Development", ("fastapi", "fast api")),
    CanonicalSkillRule("Django", "Web Development", ("django", "django rest framework", "drf")),
    CanonicalSkillRule("Spring Boot", "Web Development", ("spring boot", "springboot", "spring framework")),
    CanonicalSkillRule("REST APIs", "Web Development", ("rest api", "rest apis", "restful api", "restful apis", "restful")),
    CanonicalSkillRule("GraphQL", "Web Development", ("graphql",)),
    CanonicalSkillRule("HTML", "Web Development", ("html", "html5")),
    CanonicalSkillRule("CSS", "Web Development", ("css", "css3", "tailwind", "tailwindcss")),
    CanonicalSkillRule("Flutter", "Mobile Development", ("flutter", "dart")),
    CanonicalSkillRule("React Native", "Mobile Development", ("react native",)),
    CanonicalSkillRule("Android", "Mobile Development", ("android", "kotlin", "jetpack compose")),

    # Data Engineering & Databases
    CanonicalSkillRule("PostgreSQL", "Data Engineering", ("postgresql", "postgres")),
    CanonicalSkillRule("MySQL", "Data Engineering", ("mysql",)),
    CanonicalSkillRule("MongoDB", "Data Engineering", ("mongodb", "mongo")),
    CanonicalSkillRule("Redis", "Data Engineering", ("redis",)),
    CanonicalSkillRule("Apache Spark", "Data Engineering", ("apache spark", "pyspark", "spark")),
    CanonicalSkillRule("Apache Kafka", "Data Engineering", ("kafka", "apache kafka")),
    CanonicalSkillRule("Snowflake", "Data Engineering", ("snowflake",)),
    CanonicalSkillRule("Power BI", "Data Engineering", ("power bi", "powerbi")),
    CanonicalSkillRule("Tableau", "Data Engineering", ("tableau",)),

    # Cybersecurity & Testing
    CanonicalSkillRule(
        "Cybersecurity",
        "Cybersecurity",
        ("cybersecurity", "cyber security", "infosec", "owasp", "penetration testing", "siem"),
    ),
    CanonicalSkillRule(
        "Automated Testing",
        "Software Engineering",
        ("pytest", "junit", "selenium", "playwright", "unit testing", "automated testing"),
    ),
    CanonicalSkillRule(
        "Data Structures and Algorithms",
        "Software Engineering",
        ("data structures", "algorithms", "dsa", "data structures and algorithms"),
    ),
    CanonicalSkillRule(
        "Microservices",
        "Software Engineering",
        ("microservices", "micro-services", "distributed systems"),
    ),
)

SKILL_CATEGORY_MAP: dict[str, str] = {
    rule.canonical_name: rule.category for rule in SKILL_TAXONOMY
}

_COMPILED_PATTERNS: list[tuple[CanonicalSkillRule, list[re.Pattern[str]]]] = [
    (
        rule,
        [
            re.compile(
                r"(?<![A-Za-z0-9_])" + re.escape(alias.lower()) + r"(?![A-Za-z0-9_])"
            )
            for alias in rule.aliases
        ],
    )
    for rule in SKILL_TAXONOMY
]


def extract_normalized_skills(title: str, description: str) -> list[str]:
    """Extract unique canonical skill names from a job title + description.

    Guarantees each skill is counted at most once per posting regardless of
    how many times or aliases appear in the text.
    """
    combined = f"{title or ''}\n{description or ''}".lower()
    if not combined.strip():
        return []

    found: list[str] = []
    seen: set[str] = set()

    for rule, patterns in _COMPILED_PATTERNS:
        if rule.canonical_name in seen:
            continue
        if any(pat.search(combined) for pat in patterns):
            seen.add(rule.canonical_name)
            found.append(rule.canonical_name)

    return found


def get_skill_category(skill_name: str) -> str:
    return SKILL_CATEGORY_MAP.get(skill_name, "Other IT Skills")
