"""Curated verified learning resource engine & personalized project brief evaluator."""
from __future__ import annotations

from ..models.schemas import (
    AdaptiveInterviewRequest,
    AdaptiveInterviewResponse,
    ProjectBrief,
    ProjectEvaluationResponse,
    ProjectSubmissionRequest,
    ResourceItem,
)

CURATED_RESOURCES: list[ResourceItem] = [
    ResourceItem(
        id="res-dsa-yt",
        title="Data Structures & Algorithms Complete Playlist",
        skill="Data Structures & Algorithms",
        difficulty="Intermediate",
        resource_type="YouTube Playlist",
        url="https://www.youtube.com/playlist?list=PL9gnSGHSqcnr_DxHsP7AW9ftq0AtAyYqJ",
        duration="28 hours",
        why_recommended="Builds step-by-step intuition from recursion and trees to dynamic programming.",
        outcome="Solve medium array, tree, and graph interview problems confidently.",
    ),
    ResourceItem(
        id="res-lc",
        title="LeetCode Top Interview 150",
        skill="Data Structures & Algorithms",
        difficulty="Intermediate",
        resource_type="Coding Practice",
        url="https://leetcode.com/studyplan/top-interview-150/",
        duration="35 hours",
        why_recommended="Targeted coding drills aligned with Google, Microsoft, and Amazon screening rounds.",
        outcome="Consistent pattern recognition under 30-minute time constraints.",
    ),
    ResourceItem(
        id="res-hr-java",
        title="HackerRank Java & Problem Solving Track",
        skill="Java / OOP",
        difficulty="Beginner",
        resource_type="Coding Practice",
        url="https://www.hackerrank.com/domains/java",
        duration="10 hours",
        why_recommended="Bridges Java basics to OOP inheritance, interfaces, and collections.",
        outcome="Fluency writing idiomatic Java OOP classes.",
    ),
    ResourceItem(
        id="res-java-docs",
        title="Official Oracle Java Tutorials & Docs",
        skill="Java / OOP",
        difficulty="Beginner",
        resource_type="Official Documentation",
        url="https://docs.oracle.com/javase/tutorial/",
        duration="8 hours",
        why_recommended="Authoritative reference for collections, generics, and exception handling.",
        outcome="Zero guesswork on core Java standard library behavior.",
    ),
    ResourceItem(
        id="res-sqlbolt",
        title="SQLBolt Interactive Relational Lessons",
        skill="DBMS & SQL",
        difficulty="Beginner",
        resource_type="Article / Tutorial",
        url="https://sqlbolt.com/",
        duration="4 hours",
        why_recommended="Hands-on browser drills for JOINs, aggregations, and schema design.",
        outcome="Write multi-table analytical and transactional SQL queries.",
    ),
    ResourceItem(
        id="res-dbms-pg",
        title="PostgreSQL Official Documentation — Indexing & Transactions",
        skill="DBMS & SQL",
        difficulty="Intermediate",
        resource_type="Official Documentation",
        url="https://www.postgresql.org/docs/current/tutorial.html",
        duration="6 hours",
        why_recommended="Covers ACID transactions, B-tree indexes, and query execution fundamentals.",
        outcome="Explain normalization, isolation levels, and indexing in interviews.",
    ),
    ResourceItem(
        id="res-react-docs",
        title="React Official Learn Guide",
        skill="React & Frontend",
        difficulty="Intermediate",
        resource_type="Official Documentation",
        url="https://react.dev/learn",
        duration="10 hours",
        why_recommended="Modern hooks, state modeling, and component composition straight from React maintainers.",
        outcome="Build maintainable interactive TypeScript + React web interfaces.",
    ),
    ResourceItem(
        id="res-fastapi-docs",
        title="FastAPI Official User Guide",
        skill="Backend REST APIs",
        difficulty="Intermediate",
        resource_type="Official Documentation",
        url="https://fastapi.tiangolo.com/tutorial/",
        duration="8 hours",
        why_recommended="Teaches Pydantic validation, dependency injection, and OpenAPI schema design.",
        outcome="Ship typed Python REST services backed by PostgreSQL.",
    ),
    ResourceItem(
        id="res-cs50-web",
        title="Harvard CS50 Web Programming Course",
        skill="Backend REST APIs",
        difficulty="Intermediate",
        resource_type="Online Course",
        url="https://cs50.harvard.edu/web/",
        duration="24 hours",
        why_recommended="Connects HTML/CSS/JS fundamentals with backend APIs and SQL persistence.",
        outcome="Full-stack web application fluency.",
    ),
    ResourceItem(
        id="res-algo-book",
        title="Grokking Algorithms (Manning Reference)",
        skill="Data Structures & Algorithms",
        difficulty="Beginner",
        resource_type="Book",
        url="https://www.manning.com/books/grokking-algorithms",
        duration="12 hours",
        why_recommended="Visual, approachable walkthrough of recursion, BFS/DFS, and Dijkstra.",
        outcome="Strong mental models before diving into timed coding challenges.",
    ),
    ResourceItem(
        id="res-py-docs",
        title="Python 3 Official Tutorial & Standard Library",
        skill="Python",
        difficulty="Beginner",
        resource_type="Official Documentation",
        url="https://docs.python.org/3/tutorial/",
        duration="6 hours",
        why_recommended="Solidifies data structures, modules, and clean typing habits.",
        outcome="Production-ready Python scripting and backend fundamentals.",
    ),
]

CURATED_PROJECTS: list[ProjectBrief] = [
    ProjectBrief(
        id="proj-job-rec",
        title="AI-Powered Job Recommendation System",
        problem_statement="Students struggle to filter hundreds of internships by actual skill overlap and graduation eligibility.",
        difficulty="Intermediate",
        skills_required=["Python", "Machine Learning", "Backend REST APIs", "DBMS & SQL"],
        technologies=["Python", "FastAPI", "scikit-learn", "PostgreSQL", "React"],
        estimated_duration="3 weeks",
        objectives=[
            "Ingest structured student profiles and job listings.",
            "Compute explainable cosine/weighted skill matching scores.",
            "Expose ranked recommendations via FastAPI and a clean React UI.",
        ],
        milestones=[
            "Understand the problem and define matching rubric",
            "Collect or curate a structured job & skill dataset",
            "Preprocess skills and normalize aliases",
            "Build the explainable recommendation engine",
            "Create FastAPI REST endpoints with Pydantic",
            "Develop React + TypeScript comparison UI",
            "Write pytest + UI verification tests",
            "Deploy backend and frontend previews",
            "Publish clean GitHub documentation and architecture diagram",
        ],
        deliverables=["Public GitHub repository", "Architecture README", "API demo screenshot"],
        evaluation_criteria=[
            "Skill relevance & matching explainability",
            "Clean API contracts & error handling",
            "Documentation clarity",
        ],
    ),
    ProjectBrief(
        id="proj-interview-coach",
        title="Real-Time DSA & DBMS Mock Interview Tracker",
        problem_statement="Second-year students lack structured tracking of weak CS topics across practice rounds.",
        difficulty="Intermediate",
        skills_required=["React & Frontend", "DBMS & SQL", "Data Structures & Algorithms"],
        technologies=["React", "TypeScript", "FastAPI", "SQLite / PostgreSQL"],
        estimated_duration="2 weeks",
        objectives=[
            "Track timed coding and DBMS theory responses.",
            "Surface weak topic trends and trigger targeted revision sprints.",
        ],
        milestones=[
            "Model question bank and attempt schema",
            "Build timed question interface",
            "Store session analytics in SQL database",
            "Plot topic mastery trends",
            "Publish GitHub README with setup steps",
        ],
        deliverables=["Working web app", "SQL schema file", "GitHub walkthrough"],
        evaluation_criteria=["Database normalization", "Frontend state clarity", "Completeness"],
    ),
]


def recommend_resources(skills: list[str] | None = None, difficulty: str | None = None) -> list[ResourceItem]:
    items = CURATED_RESOURCES
    if skills:
        lower = [s.lower() for s in skills]
        filtered = [
            r for r in items
            if any(k in r.skill.lower() or r.skill.lower() in k for k in lower)
        ]
        if filtered:
            items = filtered
    if difficulty and difficulty != "All":
        diff_filtered = [r for r in items if r.difficulty.lower() == difficulty.lower()]
        if diff_filtered:
            items = diff_filtered
    return items


def evaluate_project_submission(sub: ProjectSubmissionRequest) -> ProjectEvaluationResponse:
    desc_words = len(sub.description.split())
    doc_words = len(sub.documentation_summary.split())
    has_valid_github = sub.github_url.strip().lower().startswith("https://github.com/")

    skill_rel = 84 if desc_words >= 15 else 68
    completeness = min(94, 65 + (12 if has_valid_github else 0) + min(15, len(sub.screenshot_urls) * 6))
    doc_score = min(95, 62 + min(28, doc_words * 2))
    overall = round(skill_rel * 0.4 + completeness * 0.35 + doc_score * 0.25)

    return ProjectEvaluationResponse(
        project_id=sub.project_id,
        project_title=sub.project_title,
        github_url=sub.github_url,
        evaluation_scope_note=(
            "Evaluated from your submitted repository URL, description, screenshots, and documentation summary. "
            "SkillSight does not claim to inspect private repository code without authorized OAuth access."
        ),
        skill_relevance_score=skill_rel,
        completeness_score=completeness,
        documentation_score=doc_score,
        overall_score=overall,
        verified_skills_unlocked=["Python", "Backend REST APIs", "DBMS & SQL"],
        feedback=[
            "Valid public GitHub URL format detected." if has_valid_github else "Use a full https://github.com/owner/repo URL.",
            "Clear technical scope in project summary." if desc_words >= 15 else "Expand your technical problem & tradeoff description.",
            "Documentation summary covers architecture decisions well." if doc_words >= 8 else "Add setup instructions and architecture notes.",
        ],
    )


def build_adaptive_interview_plan(req: AdaptiveInterviewRequest) -> AdaptiveInterviewResponse:
    weak = req.weak_topics or ["DBMS & SQL"]
    recs = recommend_resources(weak)
    return AdaptiveInterviewResponse(
        identified_weak_topics=weak,
        recommended_resources=recs[:4],
        recommended_exercises=[
            f"Complete 10 targeted practice drills on {weak[0]}",
            "Write concise 3-part explanations (Concept -> Tradeoff -> Example)",
        ],
        roadmap_updates=[
            f"Injected 7-day adaptive sprint for {weak[0]} into your Learning Roadmap",
            "Scheduled follow-up knowledge verification check in 5 days",
        ],
        next_assessment_window="In 5 days (adaptive re-check)",
    )
