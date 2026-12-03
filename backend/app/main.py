
"""SkillSight FastAPI Application Entrypoint."""
from __future__ import annotations
import logging

from fastapi import HTTPException
from sqlalchemy import text

from app.api.profiles import router as profiles_router
from app.api.skills import router as skills_router
from app.api.roles import router as roles_router
from app.api.role_skills import router as role_skills_router
from app.api.skill_gaps import router as skill_gaps_router
from app.api.resumes import router as resumes_router
from app.api.roadmaps import router as roadmaps_router

from app.core.database import engine

logger = logging.getLogger(__name__)

from contextlib import asynccontextmanager
from fastapi import FastAPI, File, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .core.config import settings
from .db.database import (
    init_db,
    list_interview_sessions,
    load_student_progress,
    save_interview_session,
    save_student_progress,
)
from .models.schemas import (
    AdaptiveInterviewRequest,
    AdaptiveInterviewResponse,
    InterviewSessionSaveRequest,
    InterviewSetupRequest,
    InterviewStartResponse,
    InterviewTurnEvaluateRequest,
    InterviewTurnEvaluation,
    JobMatchAssessment,
    ProjectBrief,
    ProjectEvaluationResponse,
    ProjectSubmissionRequest,
    ResourceItem,
    ReversePlanRequest,
    ReversePlanResponse,
)
from .services.interview_engine import (
    build_personalized_first_question,
    evaluate_turn_and_generate_next,
)
from .services.job_service import assess_job_match, fetch_opportunities
from .services.planner_service import generate_reverse_plan_with_optional_llm
from .services.resource_service import (
    CURATED_PROJECTS,
    build_adaptive_interview_plan,
    evaluate_project_submission,
    recommend_resources,
)
from .services.resume_parser import analyze_resume_bytes


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SkillSight Career-to-Employment Intelligence API",
    version="1.0.0",
    description="Modular FastAPI backend for SkillSight with mock/live mode separation.",
    lifespan=lifespan,
)
app.include_router(profiles_router)
app.include_router(skills_router)
app.include_router(roles_router)
app.include_router(role_skills_router)
app.include_router(skill_gaps_router)
app.include_router(resumes_router)
app.include_router(roadmaps_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/system/status")
def system_status() -> dict:
    return {
        "status": "ok",
        "mock_mode": settings.mock_mode,
        "live_llm_enabled": settings.is_live_llm,
        "database_backend": "postgresql" if settings.is_postgres else "sqlite",
        "public_job_feeds_enabled": settings.enable_public_job_feeds,
        "mcp_server_url": settings.mcp_server_url,
    }


@app.post("/api/planner/reverse-plan", response_model=ReversePlanResponse)
async def create_reverse_plan(req: ReversePlanRequest) -> ReversePlanResponse:
    return await generate_reverse_plan_with_optional_llm(req)


@app.post("/api/resume/analyze")
async def analyze_resume(file: UploadFile = File(...)) -> dict:
    raw = await file.read()
    return analyze_resume_bytes(file.filename or "resume.pdf", raw)


@app.get("/api/resources", response_model=list[ResourceItem])
def get_resources(
    skills: str | None = Query(default=None, description="Comma-separated skills"),
    difficulty: str | None = Query(default=None),
) -> list[ResourceItem]:
    skill_list = [s.strip() for s in skills.split(",")] if skills else None
    return recommend_resources(skill_list, difficulty)


@app.get("/api/projects", response_model=list[ProjectBrief])
def get_projects() -> list[ProjectBrief]:
    return CURATED_PROJECTS


@app.post("/api/projects/evaluate", response_model=ProjectEvaluationResponse)
def evaluate_project(sub: ProjectSubmissionRequest) -> ProjectEvaluationResponse:
    return evaluate_project_submission(sub)


@app.get("/api/jobs/matches", response_model=list[JobMatchAssessment])
async def get_job_matches(
    skills: str = Query(default="Python,Java basics,HTML,CSS,SQL"),
    graduation_year: str = Query(default="2027"),
    preferred_location: str = Query(default="Hybrid"),
) -> list[JobMatchAssessment]:
    student_skills = [s.strip() for s in skills.split(",") if s.strip()]
    opps = await fetch_opportunities()
    assessments = [
        assess_job_match(opp, student_skills, graduation_year, preferred_location)
        for opp in opps
    ]
    assessments.sort(key=lambda a: a.overall_match_score, reverse=True)
    return assessments


@app.post("/api/interview/adaptive-plan", response_model=AdaptiveInterviewResponse)
def adaptive_interview_plan(req: AdaptiveInterviewRequest) -> AdaptiveInterviewResponse:
    return build_adaptive_interview_plan(req)


@app.post("/api/interview/start", response_model=InterviewStartResponse)
def start_realtime_interview(setup: InterviewSetupRequest) -> InterviewStartResponse:
    return build_personalized_first_question(setup)


@app.post("/api/interview/turn", response_model=InterviewTurnEvaluation)
async def evaluate_realtime_interview_turn(
    req: InterviewTurnEvaluateRequest,
) -> InterviewTurnEvaluation:
    return await evaluate_turn_and_generate_next(req)


@app.post("/api/interview/sessions")
def persist_interview_session(req: InterviewSessionSaveRequest) -> dict:
    init_db()
    save_interview_session(
        req.session_id,
        req.student_id,
        req.report,
        [e.model_dump() for e in req.focus_events],
    )
    return {"saved": True, "session_id": req.session_id}


@app.get("/api/interview/sessions/{student_id}")
def get_interview_sessions(student_id: str) -> dict:
    init_db()
    return {"student_id": student_id, "sessions": list_interview_sessions(student_id)}


@app.put("/api/students/{student_id}/progress")
def upsert_progress(student_id: str, payload: dict) -> dict:
    init_db()
    save_student_progress(student_id, payload)
    return {"saved": True, "student_id": student_id}


@app.get("/api/students/{student_id}/progress")
def fetch_progress(student_id: str) -> dict:
    init_db()
    data = load_student_progress(student_id)
    return {"student_id": student_id, "data": data}
=======

import logging

from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from app.api.profiles import router as profiles_router
from app.api.skills import router as skills_router
from app.core.database import engine
from app.api.roles import router as roles_router
from app.api.role_skills import router as role_skills_router
from app.api.skill_gaps import router as skill_gaps_router
from app.api.resumes import router as resumes_router
from app.api.roadmaps import router as roadmaps_router

logger = logging.getLogger(__name__)


app = FastAPI(
    title="SkillPath AI API",
    description="AI Career Mentor for Engineering Students",
    version="1.0.0"
)
app.include_router(profiles_router)
app.include_router(skills_router)
app.include_router(roles_router)
app.include_router(role_skills_router)
app.include_router(skill_gaps_router)
app.include_router(resumes_router)
app.include_router(roadmaps_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to SkillPath AI",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "SkillPath AI"
    }


@app.get("/health/database")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "connected",
            "database": "Supabase PostgreSQL"
        }

    except Exception as e:
        logger.exception("Database connection health check failed: %r", e)
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check backend logs."
        )
        @app.get("/")
def home():
    return {
        "message": "Welcome to SkillPath AI",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "SkillPath AI"
    }


@app.get("/health/database")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "connected",
            "database": "Supabase PostgreSQL"
        }

    except Exception as e:
        logger.exception("Database connection health check failed: %r", e)
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check backend logs."
        )
