"""Resume-driven skill recommendations and next-technology learning roadmap.

All recommendations are derived deterministically from:
1. Canonical skills actually extracted from the student's uploaded resume.
2. Target or inferred career role skill requirements.
3. Live India IT market demand (from `industry_skill_trends` in DB when synced; omitted if empty).
4. Curated verified learning resources in `resource_service.py`.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.industry import IndustrySkillTrend
from app.services.industry_skill_extractor import get_skill_category
from app.services.resource_service import CURATED_RESOURCES


@dataclass(frozen=True)
class _TechProgressionRule:
    technology: str
    category: str
    stage: str  # "Immediate Next" | "Short-Term Stack" | "Production Scale"
    prerequisites: tuple[str, ...]
    reason: str
    resource_skill_key: str = ""


ROLE_REQUIRED_SKILLS: dict[str, tuple[str, ...]] = {
    "AI/ML Engineer": (
        "Python",
        "Machine Learning",
        "Deep Learning",
        "PyTorch",
        "Generative AI",
        "SQL",
        "FastAPI",
        "Docker",
        "AWS",
    ),
    "Software Development Engineer": (
        "Python",
        "Java",
        "DSA",
        "SQL",
        "React",
        "TypeScript",
        "FastAPI",
        "Git",
        "Docker",
        "Automated Testing",
    ),
    "Full-Stack Developer": (
        "JavaScript",
        "TypeScript",
        "React",
        "Node.js",
        "SQL",
        "PostgreSQL",
        "REST APIs",
        "Docker",
        "Git",
        "CI/CD",
    ),
    "Backend Engineer": (
        "Python",
        "SQL",
        "PostgreSQL",
        "FastAPI",
        "REST APIs",
        "Redis",
        "Docker",
        "Automated Testing",
        "CI/CD",
        "Microservices",
    ),
    "Data Analyst": (
        "SQL",
        "Python",
        "Statistics",
        "Data Visualization",
        "PostgreSQL",
        "Git",
    ),
    "Cloud / DevOps Engineer": (
        "Linux",
        "Docker",
        "Kubernetes",
        "AWS",
        "CI/CD",
        "Terraform",
        "Python",
        "Git",
    ),
}


TECH_PROGRESSION_RULES: tuple[_TechProgressionRule, ...] = (
    _TechProgressionRule(
        technology="TypeScript",
        category="Web Development",
        stage="Immediate Next",
        prerequisites=("JavaScript", "React", "Node.js"),
        reason="Adds static type safety across components, API contracts, and large React/Node codebases.",
        resource_skill_key="React & Frontend",
    ),
    _TechProgressionRule(
        technology="FastAPI",
        category="Web Development",
        stage="Immediate Next",
        prerequisites=("Python",),
        reason="Turns Python scripts or ML notebooks into typed, OpenAPI-documented REST backends.",
        resource_skill_key="Backend REST APIs",
    ),
    _TechProgressionRule(
        technology="PostgreSQL",
        category="Data Engineering",
        stage="Immediate Next",
        prerequisites=("SQL", "FastAPI", "Django", "Node.js", "Spring Boot"),
        reason="Production relational database skills (indexing, JSONB, migrations, and transactions).",
        resource_skill_key="DBMS & SQL",
    ),
    _TechProgressionRule(
        technology="Git",
        category="DevOps",
        stage="Immediate Next",
        prerequisites=("Python", "Java", "JavaScript", "HTML", "CSS"),
        reason="Essential version control, branching, and pull-request workflow expected in every team.",
    ),
    _TechProgressionRule(
        technology="Docker",
        category="DevOps",
        stage="Immediate Next",
        prerequisites=("Python", "FastAPI", "Node.js", "Java", "Spring Boot", "React", "PostgreSQL"),
        reason="Containerizes your app and database dependencies identically across local and cloud environments.",
    ),
    _TechProgressionRule(
        technology="Automated Testing",
        category="Software Engineering",
        stage="Short-Term Stack",
        prerequisites=("Python", "FastAPI", "React", "TypeScript", "Java"),
        reason="Add pytest / Playwright / JUnit coverage to prove code reliability in interviews and CI.",
    ),
    _TechProgressionRule(
        technology="PyTorch",
        category="Artificial Intelligence and Machine Learning",
        stage="Immediate Next",
        prerequisites=("Python", "Machine Learning", "Deep Learning"),
        reason="Industry-standard deep learning framework for training, fine-tuning, and evaluating neural models.",
    ),
    _TechProgressionRule(
        technology="Generative AI",
        category="Generative AI",
        stage="Short-Term Stack",
        prerequisites=("Python", "Machine Learning", "Deep Learning", "FastAPI"),
        reason="Build practical RAG pipelines, structured tool-calling, and LLM evaluation workflows.",
    ),
    _TechProgressionRule(
        technology="Redis",
        category="Data Engineering",
        stage="Short-Term Stack",
        prerequisites=("SQL", "PostgreSQL", "FastAPI", "Node.js", "Microservices"),
        reason="Low-latency caching, rate limiting, and background job queues for scalable backends.",
    ),
    _TechProgressionRule(
        technology="CI/CD",
        category="DevOps",
        stage="Short-Term Stack",
        prerequisites=("Git", "Docker", "Automated Testing", "React", "FastAPI"),
        reason="Automates linting, tests, and container builds via GitHub Actions on every push.",
    ),
    _TechProgressionRule(
        technology="AWS",
        category="Cloud Computing",
        stage="Production Scale",
        prerequisites=("Docker", "Linux", "PostgreSQL", "FastAPI", "Node.js", "Machine Learning"),
        reason="Deploy containers, managed Postgres, S3 storage, and serverless APIs on cloud infrastructure.",
    ),
    _TechProgressionRule(
        technology="Kubernetes",
        category="DevOps",
        stage="Production Scale",
        prerequisites=("Docker", "Linux", "Microservices", "AWS"),
        reason="Orchestrates multi-service containers with rolling deployments, autoscaling, and health checks.",
    ),
    _TechProgressionRule(
        technology="Terraform",
        category="DevOps",
        stage="Production Scale",
        prerequisites=("AWS", "Google Cloud", "Microsoft Azure", "Docker"),
        reason="Defines repeatable cloud networks, databases, and IAM permissions as versioned code.",
    ),
    _TechProgressionRule(
        technology="Apache Kafka",
        category="Data Engineering",
        stage="Production Scale",
        prerequisites=("Microservices", "PostgreSQL", "Python", "Java"),
        reason="Powers event-driven streaming pipelines and asynchronous microservice communication.",
    ),
    _TechProgressionRule(
        technology="React",
        category="Web Development",
        stage="Immediate Next",
        prerequisites=("HTML", "CSS", "JavaScript"),
        reason="Component-based UI framework that pairs directly with modern frontend and REST APIs.",
        resource_skill_key="React & Frontend",
    ),
    _TechProgressionRule(
        technology="SQL",
        category="Data & Databases",
        stage="Immediate Next",
        prerequisites=("Python", "Java", "JavaScript", "HTML"),
        reason="Core relational querying and schema design required across backend, full-stack, and data roles.",
        resource_skill_key="DBMS & SQL",
    ),
)


def _match_resource(skill_name: str, fallback_key: str = "") -> tuple[str | None, str | None]:
    candidates = [skill_name.lower()]
    if fallback_key:
        candidates.append(fallback_key.lower())
    for res in CURATED_RESOURCES:
        res_skill = res.skill.lower()
        if any(c in res_skill or res_skill in c for c in candidates if c):
            return res.title, res.url
    return None, None


def _load_latest_market_demand(db: Session | None) -> dict[str, float]:
    """Read real India IT market demand percentages from Supabase/SQLite when available."""
    if db is None:
        return {}
    try:
        latest_date = (
            db.query(func.max(IndustrySkillTrend.snapshot_date))
            .filter(IndustrySkillTrend.region == "in", IndustrySkillTrend.period_days == 30)
            .scalar()
        )
        if latest_date is None:
            return {}
        rows = (
            db.query(IndustrySkillTrend.skill_name, IndustrySkillTrend.demand_percentage)
            .filter(
                IndustrySkillTrend.region == "in",
                IndustrySkillTrend.period_days == 30,
                IndustrySkillTrend.snapshot_date == latest_date,
            )
            .all()
        )
        return {str(name).lower(): round(float(pct), 2) for name, pct in rows}
    except Exception:
        return {}


def infer_target_role(extracted_skills: Iterable[str], requested_role: str | None = None) -> str:
    """Resolve user's target role or infer the best-fitting track from resume skills."""
    if requested_role and requested_role.strip():
        clean = requested_role.strip()
        for role in ROLE_REQUIRED_SKILLS:
            if role.lower() == clean.lower():
                return role

    skill_set = {s.lower() for s in extracted_skills}
    best_role = "Software Development Engineer"
    best_score = -1
    for role, reqs in ROLE_REQUIRED_SKILLS.items():
        overlap = sum(1 for r in reqs if r.lower() in skill_set)
        if overlap > best_score:
            best_score = overlap
            best_role = role
    return best_role


def build_resume_recommendations(
    extracted_skills: list[str],
    *,
    target_role: str | None = None,
    db: Session | None = None,
) -> dict:
    """Generate skill recommendations and ordered next-technology suggestions from resume skills."""
    inferred_role = infer_target_role(extracted_skills, requested_role=target_role)
    owned_lower = {s.lower() for s in extracted_skills}
    market_demand = _load_latest_market_demand(db)

    role_reqs = ROLE_REQUIRED_SKILLS.get(
        inferred_role, ROLE_REQUIRED_SKILLS["Software Development Engineer"]
    )
    missing_role_skills = [s for s in role_reqs if s.lower() not in owned_lower]

    skill_recommendations: list[dict] = []
    for idx, skill_name in enumerate(missing_role_skills[:6]):
        demand_pct = market_demand.get(skill_name.lower())
        priority = "High" if idx < 2 or (demand_pct is not None and demand_pct >= 5.0) else "Medium"
        anchor_skills = extracted_skills[:3]
        if anchor_skills:
            reason = (
                f"Bridges your resume skills ({', '.join(anchor_skills)}) toward "
                f"{inferred_role} readiness."
            )
        else:
            reason = f"Core requirement for {inferred_role} roles missing from your uploaded resume."
        if demand_pct is not None:
            reason += f" Appears in {demand_pct:.1f}% of tracked India IT postings."

        res_title, res_url = _match_resource(skill_name)
        skill_recommendations.append(
            {
                "skill": skill_name,
                "category": get_skill_category(skill_name),
                "priority": priority,
                "reason": reason,
                "market_demand_pct": demand_pct,
                "resource_title": res_title,
                "resource_url": res_url,
            }
        )

    # Next technologies paired with extracted resume stack
    matched_rules: list[tuple[int, int, dict]] = []
    seen_tech: set[str] = set()
    for rule in TECH_PROGRESSION_RULES:
        if rule.technology.lower() in owned_lower or rule.technology.lower() in seen_tech:
            continue
        paired = [p for p in rule.prerequisites if p.lower() in owned_lower]
        if not paired:
            continue
        seen_tech.add(rule.technology.lower())
        demand_pct = market_demand.get(rule.technology.lower())
        stage_rank = {"Immediate Next": 0, "Short-Term Stack": 1, "Production Scale": 2}.get(
            rule.stage, 3
        )
        res_title, res_url = _match_resource(rule.technology, rule.resource_skill_key)
        matched_rules.append(
            (
                stage_rank,
                -len(paired),
                {
                    "technology": rule.technology,
                    "category": rule.category,
                    "stage": rule.stage,
                    "paired_with": paired[:3],
                    "reason": rule.reason,
                    "market_demand_pct": demand_pct,
                    "resource_title": res_title,
                    "resource_url": res_url,
                },
            )
        )

    # Ensure sensible baseline suggestions even when very few skills were found in the resume
    if len(matched_rules) < 4:
        baseline = [
            (
                "Git",
                "DevOps",
                "Immediate Next",
                "Version control and GitHub workflows are foundational across every engineering role.",
                "",
            ),
            (
                "SQL",
                "Data & Databases",
                "Immediate Next",
                "Essential for querying and modeling application data.",
                "DBMS & SQL",
            ),
            (
                "Python",
                "Programming Languages",
                "Short-Term Stack",
                "Versatile language for backend APIs, automation, and AI/ML.",
                "Python",
            ),
            (
                "Docker",
                "DevOps",
                "Production Scale",
                "Standard container packaging across modern engineering teams.",
                "",
            ),
        ]
        for tech, cat, stage, reason, rkey in baseline:
            if tech.lower() in owned_lower or tech.lower() in seen_tech:
                continue
            seen_tech.add(tech.lower())
            res_title, res_url = _match_resource(tech, rkey)
            matched_rules.append(
                (
                    {"Immediate Next": 0, "Short-Term Stack": 1, "Production Scale": 2}[stage],
                    0,
                    {
                        "technology": tech,
                        "category": cat,
                        "stage": stage,
                        "paired_with": extracted_skills[:2],
                        "reason": reason,
                        "market_demand_pct": market_demand.get(tech.lower()),
                        "resource_title": res_title,
                        "resource_url": res_url,
                    },
                )
            )

    matched_rules.sort(key=lambda item: (item[0], item[1], -(item[2]["market_demand_pct"] or 0.0)))
    technologies_next = [item[2] for item in matched_rules[:6]]

    return {
        "inferred_target_role": inferred_role,
        "skill_recommendations": skill_recommendations,
        "technologies_to_learn_next": technologies_next,
    }
