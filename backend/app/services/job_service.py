"""Live Job & Internship Intelligence service using permitted public feeds or curated mock data."""
from __future__ import annotations

import httpx
from ..core.config import settings
from ..models.schemas import JobMatchAssessment, JobOpportunity

CURATED_OPPORTUNITIES: list[JobOpportunity] = [
    JobOpportunity(
        id="job-google-step",
        company="Google",
        title="Software Engineering Intern (STEP / Summer)",
        location="Bengaluru / Hyderabad (Hybrid)",
        employment_type="Internship",
        experience_requirement="0–1 years (Enrolled B.Tech/B.S.)",
        education_requirement="B.Tech / B.S. in Computer Science or related field",
        target_graduation_years=["2027", "2028"],
        required_skills=["Python", "Java / OOP", "Data Structures & Algorithms", "Problem Solving"],
        deadline="2026-12-20",
        application_url="https://www.google.com/about/careers/applications/",
        source="Curated Official Career Catalog (Mock Demo)",
        last_verified_date="2026-12-03",
        is_live_feed=False,
    ),
    JobOpportunity(
        id="job-ms-explore",
        company="Microsoft",
        title="Software Engineer Intern — Cloud & AI Systems",
        location="Hyderabad / Remote-Friendly",
        employment_type="Internship",
        experience_requirement="0–1 years (Pre-final / 2nd–3rd Year)",
        education_requirement="B.Tech / B.E. Computer Science",
        target_graduation_years=["2027", "2028"],
        required_skills=["Python", "Data Structures & Algorithms", "DBMS & SQL", "React & Frontend"],
        deadline="2026-12-28",
        application_url="https://careers.microsoft.com/",
        source="Curated Official Career Catalog (Mock Demo)",
        last_verified_date="2026-12-03",
        is_live_feed=False,
    ),
    JobOpportunity(
        id="job-amazon-sde-intern",
        company="Amazon",
        title="SDE Intern — Core Services",
        location="Bengaluru / Chennai",
        employment_type="Internship",
        experience_requirement="0–1 years",
        education_requirement="Bachelor's in CS / IT",
        target_graduation_years=["2027", "2028"],
        required_skills=["Java / OOP", "Data Structures & Algorithms", "DBMS & SQL", "Operating Systems & Networks"],
        deadline="2027-01-10",
        application_url="https://www.amazon.jobs/",
        source="Curated Official Career Catalog (Mock Demo)",
        last_verified_date="2026-12-03",
        is_live_feed=False,
    ),
    JobOpportunity(
        id="job-startup-fullstack",
        company="VerveStack AI (Seed Startup)",
        title="Junior Full-Stack & AI Product Intern",
        location="Remote (India / Global)",
        employment_type="Internship",
        experience_requirement="Portfolio projects required",
        education_requirement="Any CS / Engineering student",
        target_graduation_years=["2026", "2027", "2028"],
        required_skills=["Python", "HTML", "CSS", "SQL", "React & Frontend", "Backend REST APIs"],
        deadline="2026-12-18",
        application_url="https://remotive.com/",
        source="Curated Startup Board (Mock Demo)",
        last_verified_date="2026-12-03",
        is_live_feed=False,
    ),
    JobOpportunity(
        id="job-fresher-sde1",
        company="Atlassian",
        title="Associate Software Engineer (Graduate 2027)",
        location="Bengaluru (Hybrid)",
        employment_type="Graduate / Fresher",
        experience_requirement="0–1 years (Final Year / New Grad)",
        education_requirement="B.Tech / B.E. CS",
        target_graduation_years=["2026", "2027"],
        required_skills=["Java / OOP", "Data Structures & Algorithms", "React & Frontend", "Backend REST APIs", "DBMS & SQL"],
        deadline="2027-02-01",
        application_url="https://www.atlassian.com/company/careers",
        source="Curated Graduate Hiring Catalog (Mock Demo)",
        last_verified_date="2026-12-03",
        is_live_feed=False,
    ),
    JobOpportunity(
        id="job-fulltime-ml",
        company="ScaleFlow Labs",
        title="Entry-Level Backend & ML Engineer",
        location="Bengaluru / Hybrid",
        employment_type="Full-Time",
        experience_requirement="0–2 years",
        education_requirement="B.Tech / M.S. in CS or AI",
        target_graduation_years=["2025", "2026"],
        required_skills=["Python", "Machine Learning", "Backend REST APIs", "DBMS & SQL"],
        deadline=None,
        application_url="https://boards.greenhouse.io/",
        source="Curated Full-Time Catalog (Mock Demo)",
        last_verified_date="2026-12-03",
        is_live_feed=False,
    ),
]


async def fetch_opportunities() -> list[JobOpportunity]:
    opportunities = list(CURATED_OPPORTUNITIES)
    if not settings.enable_public_job_feeds:
        return opportunities

    # Optional permitted Remotive public JSON feed (software-dev)
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                "https://remotive.com/api/remote-jobs",
                params={"category": "software-dev", "limit": 4},
            )
            if resp.status_code == 200:
                jobs = resp.json().get("jobs", [])
                for j in jobs[:4]:
                    opportunities.append(
                        JobOpportunity(
                            id=f"remotive-{j.get('id')}",
                            company=j.get("company_name", "Remote Company"),
                            title=j.get("title", "Software Engineer"),
                            location=j.get("candidate_required_location", "Remote"),
                            employment_type="Full-Time",
                            experience_requirement="See listing",
                            education_requirement="CS / Equivalent practical portfolio",
                            target_graduation_years=["2026", "2027"],
                            required_skills=j.get("tags", ["Python", "SQL"])[:5] or ["Python"],
                            deadline=None,
                            application_url=j.get("url", "https://remotive.com"),
                            source="Remotive Public API",
                            last_verified_date="2026-12-03",
                            is_live_feed=True,
                        )
                    )
    except Exception:
        pass
    return opportunities


def assess_job_match(
    opp: JobOpportunity,
    student_skills: list[str],
    graduation_year: str = "2027",
    preferred_location: str = "Hybrid",
) -> JobMatchAssessment:
    owned_lower = [s.strip().lower() for s in student_skills]
    matched: list[str] = []
    missing: list[str] = []

    for req in opp.required_skills:
        rl = req.lower()
        if any(o in rl or rl in o for o in owned_lower):
            matched.append(req)
        else:
            missing.append(req)

    skill_score = round((len(matched) / max(1, len(opp.required_skills))) * 100)
    grad_fit = graduation_year in opp.target_graduation_years or opp.employment_type == "Internship"
    exp_fit = opp.employment_type == "Internship" or "0" in opp.experience_requirement
    loc_fit = "Strong fit" if preferred_location.lower() in opp.location.lower() or "remote" in opp.location.lower() else "Relocation / Hybrid"

    overall = min(96, max(28, round(skill_score * 0.72 + (15 if grad_fit else 4) + (10 if exp_fit else 2))))

    reasons = [
        f"Matched {len(matched)} of {len(opp.required_skills)} required skills ({', '.join(matched) or 'none yet'}).",
        f"Graduation target ({graduation_year}) {'aligns' if grad_fit else 'may fall outside listed cohort'} with {', '.join(opp.target_graduation_years)}.",
        f"Location check: {loc_fit} ({opp.location}).",
    ]

    next_step = (
        f"Close {', '.join(missing[:2])} in Learning Resources before applying."
        if missing
        else "All core skill checkpoints met — tailor your project bullets and apply."
    )

    return JobMatchAssessment(
        opportunity=opp,
        overall_match_score=overall,
        skill_match_score=skill_score,
        matched_skills=matched,
        missing_skills=missing,
        education_eligible=True,
        graduation_fit=grad_fit,
        experience_fit=exp_fit,
        location_fit=loc_fit,
        explainable_reasons=reasons,
        recommended_next_step=next_step,
    )
