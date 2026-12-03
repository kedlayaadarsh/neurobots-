"""FastAPI router for IT Industry Intelligence (Adzuna India job stats & skill trends)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import OperationalError, ProgrammingError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.industry import (
    AdzunaSyncRequest,
    AdzunaSyncResponse,
    IndustryOverviewResponse,
    JobSnapshotsListResponse,
    TopSkillsResponse,
    TrendingSkillsResponse,
)
from app.services.adzuna_service import (
    AdzunaApiError,
    AdzunaConfigError,
    AdzunaRateLimitError,
)
from app.services.industry_trends_service import (
    get_industry_overview,
    get_job_snapshots,
    get_top_skills,
    get_trending_skills,
    sync_adzuna_india_jobs,
)

router = APIRouter(prefix="/api/industry", tags=["IT Industry Intelligence"])


def _handle_missing_tables_error(exc: Exception) -> HTTPException:
    return HTTPException(
        status_code=503,
        detail=(
            "Industry intelligence database tables are not created yet. "
            "Apply backend/migrations/001_industry_intelligence.sql first."
        ),
    )


@router.get("/overview", response_model=IndustryOverviewResponse)
def industry_overview(
    days: int = Query(default=30, ge=1, le=90),
    location: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> IndustryOverviewResponse:
    try:
        return get_industry_overview(db, days=days, location=location)
    except (ProgrammingError, OperationalError) as exc:
        raise _handle_missing_tables_error(exc) from exc


@router.get("/skills/top", response_model=TopSkillsResponse)
def industry_top_skills(
    days: int = Query(default=30, ge=1, le=90),
    location: str | None = Query(default=None),
    category: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> TopSkillsResponse:
    try:
        return get_top_skills(
            db, days=days, location=location, category=category, limit=limit
        )
    except (ProgrammingError, OperationalError) as exc:
        raise _handle_missing_tables_error(exc) from exc


@router.get("/skills/trending", response_model=TrendingSkillsResponse)
def industry_trending_skills(
    days: int = Query(default=30, ge=1, le=90),
    limit: int = Query(default=15, ge=1, le=50),
    db: Session = Depends(get_db),
) -> TrendingSkillsResponse:
    try:
        return get_trending_skills(db, days=days, limit=limit)
    except (ProgrammingError, OperationalError) as exc:
        raise _handle_missing_tables_error(exc) from exc


@router.get("/jobs", response_model=JobSnapshotsListResponse)
def industry_job_snapshots(
    days: int = Query(default=30, ge=1, le=90),
    location: str | None = Query(default=None),
    skill: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> JobSnapshotsListResponse:
    try:
        return get_job_snapshots(
            db, days=days, location=location, skill=skill, limit=limit, offset=offset
        )
    except (ProgrammingError, OperationalError) as exc:
        raise _handle_missing_tables_error(exc) from exc


@router.post("/sync/adzuna", response_model=AdzunaSyncResponse)
async def trigger_adzuna_sync(
    req: AdzunaSyncRequest | None = None,
    db: Session = Depends(get_db),
) -> AdzunaSyncResponse:
    params = req or AdzunaSyncRequest()
    try:
        return await sync_adzuna_india_jobs(
            db,
            what=params.what,
            where=params.where,
            max_pages=params.max_pages,
            max_days_old=params.max_days_old,
        )
    except AdzunaConfigError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AdzunaRateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AdzunaApiError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except (ProgrammingError, OperationalError) as exc:
        raise _handle_missing_tables_error(exc) from exc
