"""Reverse Career Goal Planner service working backwards from employment deadline."""
from __future__ import annotations

import json
import httpx
from ..core.config import settings
from ..models.schemas import PlanBlock, ReversePlanRequest, ReversePlanResponse

ROLE_SKILL_BLUEPRINTS: dict[str, list[str]] = {
    "software development engineer": [
        "Python",
        "Java / OOP",
        "Data Structures & Algorithms",
        "DBMS & SQL",
        "Operating Systems & Networks",
        "React & Frontend",
        "Backend REST APIs",
        "System Design Basics",
    ],
    "software developer": [
        "Python",
        "JavaScript / TypeScript",
        "Data Structures & Algorithms",
        "DBMS & SQL",
        "React & Frontend",
        "Backend REST APIs",
        "Testing & Git",
    ],
    "ai/ml engineer": [
        "Python",
        "Linear Algebra & Statistics",
        "Machine Learning",
        "Deep Learning (PyTorch)",
        "SQL & Data Pipelines",
        "MLOps & FastAPI Deployment",
    ],
    "data analyst": [
        "SQL",
        "Python (Pandas)",
        "Data Visualization",
        "Descriptive Statistics",
        "Experimentation & KPIs",
    ],
}


def generate_reverse_plan(req: ReversePlanRequest) -> ReversePlanResponse:
    role_key = req.target_role.strip().lower()
    required_skills = ROLE_SKILL_BLUEPRINTS.get(
        role_key,
        ROLE_SKILL_BLUEPRINTS["software development engineer"],
    )

    owned_lower = {s.strip().lower() for s in req.current_skills}
    matched = [
        sk for sk in required_skills
        if any(o in sk.lower() or sk.lower() in o for o in owned_lower)
    ]
    missing = [sk for sk in required_skills if sk not in matched]

    months = req.deadline_months
    step = max(1, months // 6)
    total_hours = int(months * 30 * req.daily_study_hours * 0.85)

    def span(idx: int) -> str:
        start = idx * step + 1
        end = months if idx == 5 else min(months, (idx + 1) * step)
        return f"Months {start}–{end}" if start < end else f"Month {start}"

    schedule = [
        PlanBlock(
            period=span(0),
            title="Programming Fundamentals & OOP",
            focus_skills=[s for s in required_skills[:2]],
            deliverables=["Clean OOP problem set repository", "Language fluency baseline quiz"],
            assessment_checkpoint="Diagnostic OOP & syntax checkpoint (Week 6)",
            interview_prep="15-minute code walkthrough practice",
            status="completed" if len(matched) >= 2 else "in_progress",
        ),
        PlanBlock(
            period=span(1),
            title="DSA, DBMS, OS & Computer Networks",
            focus_skills=missing[:3] if len(missing) >= 3 else ["Data Structures & Algorithms", "DBMS & SQL", "Operating Systems & Networks"],
            deliverables=["100 structured DSA problems", "Normalized relational schema lab"],
            assessment_checkpoint="Timed DSA + SQL + Core CS assessment",
            interview_prep="Explain time/space complexity & SQL joins aloud",
            status="in_progress",
        ),
        PlanBlock(
            period=span(2),
            title="Frontend & Backend Engineering",
            focus_skills=["React & Frontend", "Backend REST APIs"],
            deliverables=["Full-stack REST API + React UI prototype", "Automated API tests"],
            assessment_checkpoint="API contract & state management review",
            interview_prep="Project architecture explanation round",
            status="upcoming",
        ),
        PlanBlock(
            period=span(3),
            title="Practical Projects & GitHub Portfolio",
            focus_skills=missing[-2:] if missing else ["System Design Basics", "Backend REST APIs"],
            deliverables=["2 deployed portfolio projects with READMEs", "Skill Evidence Graph sync"],
            assessment_checkpoint="Project rubric & documentation audit",
            interview_prep="Deep-dive behavioral + project tradeoff mock",
            status="upcoming",
        ),
        PlanBlock(
            period=span(4),
            title="Advanced DSA & Technical Mock Interviews",
            focus_skills=["Data Structures & Algorithms", "System Design Basics"],
            deliverables=["3 full SkillSight AI Mock Interviews", "Weak-topic adaptive sprint"],
            assessment_checkpoint="Mock interview readiness >= 80%",
            interview_prep="Company-style coding + system design rounds",
            status="upcoming",
        ),
        PlanBlock(
            period=span(5),
            title="Company-Specific Prep & Live Applications",
            focus_skills=["Interview Communication", "Company Prep"],
            deliverables=[f"Tailored applications for {', '.join(req.preferred_companies[:3])}", "Resume verification"],
            assessment_checkpoint="Final pre-application readiness check",
            interview_prep="Final HR + Hiring Manager mock rounds",
            status="upcoming",
        ),
    ]

    return ReversePlanResponse(
        mode="live_llm" if settings.is_live_llm else "mock",
        target_role=req.target_role,
        preferred_companies=req.preferred_companies,
        deadline_months=req.deadline_months,
        daily_study_hours=req.daily_study_hours,
        total_estimated_hours=total_hours,
        required_skills=required_skills,
        current_matched_skills=matched,
        missing_skills=missing,
        priority_areas=missing[:4] if missing else required_skills[:3],
        schedule=schedule,
        assessment_schedule=[
            f"{span(0)}: Core Syntax & OOP Benchmark",
            f"{span(1)}: DSA + DBMS Timed Assessment",
            f"{span(3)}: Portfolio & Code Quality Audit",
            f"{span(4)}: Final Readiness Gate",
        ],
        interview_schedule=[
            f"{span(2)}: Technical Fundamentals Round",
            f"{span(3)}: Project Architecture Deep-Dive",
            f"{span(4)}: DSA + System Design Simulation",
            f"{span(5)}: Company-Specific Behavioral & HR",
        ],
        application_prep_timeline=[
            f"{span(3)}: Lock GitHub portfolio & quantified resume bullets",
            f"{span(4)}: Shortlist matching internships in Job Intelligence",
            f"{span(5)}: Submit tailored applications & track referrals",
        ],
    )


async def generate_reverse_plan_with_optional_llm(req: ReversePlanRequest) -> ReversePlanResponse:
    """Uses OpenAI-compatible tool/structured output when LLM_API_KEY is configured; otherwise mock."""
    baseline = generate_reverse_plan(req)
    if not settings.is_live_llm:
        return baseline

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                f"{settings.llm_base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                json={
                    "model": settings.llm_model,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {
                            "role": "system",
                            "content": "Return a JSON object with key 'priority_areas' (list of 4 strings) tailored to the student.",
                        },
                        {"role": "user", "content": req.model_dump_json()},
                    ],
                },
            )
            if resp.status_code == 200:
                content = resp.json()["choices"][0]["message"]["content"]
                parsed = json.loads(content)
                if isinstance(parsed.get("priority_areas"), list) and parsed["priority_areas"]:
                    baseline.priority_areas = [str(x) for x in parsed["priority_areas"][:4]]
                    baseline.mode = "live_llm"
    except Exception:
        # Cleanly degrade to deterministic plan without inventing live output
        baseline.mode = "mock"
    return baseline
