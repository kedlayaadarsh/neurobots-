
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
