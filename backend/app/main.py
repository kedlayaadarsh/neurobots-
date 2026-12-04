"""SkillSight Unified FastAPI Application Entrypoint."""
from __future__ import annotations

import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

# Ensure `app.*` and `mcp_server.*` resolve whether started from repo root or `backend/`.
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.api.documents import router as documents_router  # noqa: E402
from app.api.industry import router as industry_router  # noqa: E402
from app.api.profiles import router as profiles_router  # noqa: E402
from app.api.resumes import router as resumes_router  # noqa: E402
from app.api.roadmaps import router as roadmaps_router  # noqa: E402
from app.api.role_skills import router as role_skills_router  # noqa: E402
from app.api.roles import router as roles_router  # noqa: E402
from app.api.skill_gaps import router as skill_gaps_router  # noqa: E402
from app.api.skills import router as skills_router  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.database import engine, get_db  # noqa: E402
from app.db.database import (  # noqa: E402
    init_db,
    list_interview_sessions,
    list_project_submissions,
    load_student_progress,
    save_interview_session,
    save_project_submission,
    save_student_progress,
)
from app.models.schemas import (  # noqa: E402
    AdaptiveInterviewRequest,
    AdaptiveInterviewResponse,
    InterviewSessionSaveRequest,
    InterviewSetupRequest,
    InterviewStartResponse,
    InterviewTurnEvaluateRequest,
    InterviewTurnEvaluation,
    JobMatchAssessment,
    MentorChatRequest,
    MentorChatResponse,
    ProjectBrief,
    ProjectEvaluationResponse,
    ProjectSubmissionRequest,
    ResourceItem,
    ReversePlanRequest,
    ReversePlanResponse,
)
from app.services.interview_engine import (  # noqa: E402
    build_personalized_first_question,
    evaluate_turn_and_generate_next,
)
from app.services.job_service import assess_job_match, fetch_opportunities  # noqa: E402
from app.services.mentor_service import generate_mentor_reply  # noqa: E402
from app.services.planner_service import generate_reverse_plan_with_optional_llm  # noqa: E402
from app.services.resource_service import (  # noqa: E402
    CURATED_PROJECTS,
    build_adaptive_interview_plan,
    evaluate_project_submission,
    recommend_resources,
)
from app.services.resume_parser import analyze_resume_bytes, analyze_resume_text  # noqa: E402
from app.schemas.document import ResumeTextAnalyzeRequest  # noqa: E402
from app.services.document_extractor import DocumentExtractionError  # noqa: E402
from app.services.document_storage import DocumentValidationError, validate_uploaded_document  # noqa: E402

logger = logging.getLogger(__name__)
MAX_RESUME_SIZE = settings.max_upload_bytes


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SkillSight Career-to-Employment Intelligence API",
    version="1.0.0",
    description="Unified FastAPI backend integrating relational career data, resume intelligence, roadmaps, job matching, AI mentor, and real-time mock interviews.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(profiles_router)
app.include_router(skills_router)
app.include_router(roles_router)
app.include_router(role_skills_router)
app.include_router(skill_gaps_router)
app.include_router(resumes_router)
app.include_router(roadmaps_router)
app.include_router(industry_router)
app.include_router(documents_router)


@app.get("/")
def home() -> dict:
    return {
        "message": "Welcome to SkillSight API",
        "status": "running",
        "version": "1.0.0",
    }


@app.get("/health")
def health() -> dict:
    return {
        "status": "healthy",
        "application": "SkillSight",
    }


@app.get("/health/database")
def database_health() -> dict:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {
            "status": "connected",
            "database": "PostgreSQL / Supabase" if settings.is_postgres else "SQLite",
        }
    except Exception as exc:
        logger.exception("Database connection health check failed: %r", exc)
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check backend logs.",
        )


@app.get("/api/system/status")
def system_status() -> dict:
    db_connected = False
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        db_connected = False

    return {
        "status": "ok",
        "mock_mode": settings.mock_mode,
        "live_llm_enabled": settings.is_live_llm,
        "database_backend": "postgresql" if settings.is_postgres else "sqlite",
        "database_connected": db_connected,
        "public_job_feeds_enabled": settings.enable_public_job_feeds,
        "mcp_server_url": settings.mcp_server_url,
    }


@app.post("/api/planner/reverse-plan", response_model=ReversePlanResponse)
async def create_reverse_plan(req: ReversePlanRequest) -> ReversePlanResponse:
    return await generate_reverse_plan_with_optional_llm(req)


@app.post("/api/resume/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    target_role: str | None = Form(default=None),
    db: Session = Depends(get_db),
) -> dict:
    raw = await file.read(MAX_RESUME_SIZE + 1)
    try:
        validated = validate_uploaded_document(
            file.filename,
            file.content_type,
            raw,
            max_bytes=MAX_RESUME_SIZE,
        )
        return analyze_resume_bytes(
            validated.original_filename,
            raw,
            target_role=target_role,
            db=db,
        )
    except DocumentValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except DocumentExtractionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Unexpected resume extraction failure: %r", exc)
        raise HTTPException(
            status_code=422,
            detail="Could not extract readable text from this resume file.",
        ) from exc


@app.post("/api/resume/analyze-text")
def analyze_extracted_resume_text(
    req: ResumeTextAnalyzeRequest,
    db: Session = Depends(get_db),
) -> dict:
    """Analyze already-extracted (and student-reviewed) resume text without re-running OCR."""
    try:
        return analyze_resume_text(
            req.file_name,
            req.extracted_text,
            extractor_used=req.extraction_method,
            page_count=req.page_count,
            ocr_pages=req.ocr_pages,
            document_id=req.document_id,
            target_role=req.target_role,
            db=db,
        )
    except DocumentExtractionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@app.post("/api/mentor/chat", response_model=MentorChatResponse)
async def mentor_chat(req: MentorChatRequest) -> MentorChatResponse:
    return await generate_mentor_reply(req)


@app.get("/api/resources", response_model=list[ResourceItem])
def get_resources(
    skills: str | None = Query(default=None, description="Comma-separated skills"),
    difficulty: str | None = Query(default=None),
) -> list[ResourceItem]:
    skill_list = [s.strip() for s in skills.split(",") if s.strip()] if skills else None
    return recommend_resources(skill_list, difficulty)


@app.get("/api/projects", response_model=list[ProjectBrief])
def get_projects() -> list[ProjectBrief]:
    return CURATED_PROJECTS


@app.post("/api/projects/evaluate", response_model=ProjectEvaluationResponse)
def evaluate_project(sub: ProjectSubmissionRequest) -> ProjectEvaluationResponse:
    result = evaluate_project_submission(sub)
    init_db()
    save_project_submission(
        sub.student_id,
        sub.project_id,
        sub.github_url,
        result.model_dump(),
    )
    return result


@app.get("/api/projects/submissions/{student_id}")
def get_project_submissions(student_id: str) -> dict:
    init_db()
    return {
        "student_id": student_id,
        "submissions": list_project_submissions(student_id),
    }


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
