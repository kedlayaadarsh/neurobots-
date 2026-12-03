"""Unit and API tests for Adzuna India IT Job Search integration (isolated in-memory DB)."""
from __future__ import annotations

import asyncio
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import Settings, settings as global_settings  # noqa: E402
from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.industry import (  # noqa: E402
    IndustryJobSnapshot,
    IndustrySkillTrend,
    IndustrySourceSyncLog,
)
from app.services import adzuna_service  # noqa: E402
from app.services.industry_skill_extractor import extract_normalized_skills  # noqa: E402
from app.services.industry_trends_service import (  # noqa: E402
    _recompute_skill_trends_for_period,
    sync_adzuna_india_jobs,
)


def _make_test_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(
        bind=engine,
        tables=[
            IndustrySourceSyncLog.__table__,
            IndustryJobSnapshot.__table__,
            IndustrySkillTrend.__table__,
        ],
    )
    return sessionmaker(autocommit=False, autoflush=False, bind=engine), engine


def test_skill_extraction_normalization_and_no_double_counting() -> None:
    title = "Senior Python & JS Engineer (Python / Postgres)"
    desc = (
        "Need Python, python3, JS, JavaScript, Amazon Web Services, AWS, "
        "PostgreSQL, postgres, Gen AI, and ReactJS experience."
    )
    skills = extract_normalized_skills(title, desc)
    assert skills.count("Python") == 1
    assert skills.count("JavaScript") == 1
    assert skills.count("AWS") == 1
    assert skills.count("PostgreSQL") == 1
    assert "Generative AI" in skills
    assert "React" in skills


def test_adzuna_missing_credentials_fails_explicitly_without_fake_data(monkeypatch) -> None:
    monkeypatch.setattr(
        adzuna_service,
        "settings",
        Settings(adzuna_app_id="", adzuna_app_key=""),
    )
    SessionLocal, engine = _make_test_session()
    try:
        with SessionLocal() as db:
            try:
                asyncio.run(sync_adzuna_india_jobs(db, max_pages=1))
                assert False, "Expected AdzunaConfigError when credentials are missing"
            except adzuna_service.AdzunaConfigError:
                pass

            assert db.query(IndustryJobSnapshot).count() == 0
            failed_log = db.query(IndustrySourceSyncLog).first()
            assert failed_log is not None
            assert failed_log.status == "failed"
    finally:
        engine.dispose()


def test_adzuna_pagination_deduplication_and_trending_endpoints(monkeypatch) -> None:
    monkeypatch.setattr(
        adzuna_service,
        "settings",
        Settings(adzuna_app_id="test-id", adzuna_app_key="test-key", adzuna_country="in"),
    )

    now_iso = datetime.now(timezone.utc).isoformat()
    page_1_payload = {
        "count": 100,
        "results": [
            {
                "id": "adz-101",
                "title": "Backend Python Developer",
                "description": "Python, FastAPI, PostgreSQL, Docker, AWS",
                "company": {"display_name": "FinStack India"},
                "location": {"display_name": "Bengaluru, Karnataka"},
                "category": {"label": "IT Jobs"},
                "salary_min": 1200000,
                "salary_max": 1800000,
                "salary_is_predicted": "0",
                "redirect_url": "https://www.adzuna.in/details/101",
                "created": now_iso,
            },
            {
                "id": "adz-102",
                "title": "Full Stack JS & React Engineer",
                "description": "JS, TypeScript, React, Node.js, PostgreSQL, Docker",
                "company": {"display_name": "CloudWorks"},
                "location": {"display_name": "Hyderabad, Telangana"},
                "category": {"label": "IT Jobs"},
                "salary_min": 1000000,
                "salary_max": 1500000,
                "salary_is_predicted": "1",
                "redirect_url": "https://www.adzuna.in/details/102",
                "created": now_iso,
            },
        ],
    }
    page_2_payload = {
        "count": 100,
        "results": [
            # Duplicate id adz-101 across page boundary + 1 new job adz-103
            page_1_payload["results"][0],
            {
                "id": "adz-103",
                "title": "Gen AI & Python Engineer",
                "description": "Python, Generative AI, Docker, Kubernetes, AWS",
                "company": {"display_name": "AI Labs Bengaluru"},
                "location": {"display_name": "Bengaluru, Karnataka"},
                "category": {"label": "IT Jobs"},
                "redirect_url": "https://www.adzuna.in/details/103",
                "created": now_iso,
            },
        ],
    }

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/search/1"):
            return httpx.Response(200, json=page_1_payload)
        if request.url.path.endswith("/search/2"):
            return httpx.Response(200, json=page_2_payload)
        return httpx.Response(200, json={"count": 3, "results": []})

    transport = httpx.MockTransport(handler)
    SessionLocal, engine = _make_test_session()

    def override_get_db():
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with SessionLocal() as db:
            # Seed a prior snapshot date so trending deltas are tested cleanly
            yesterday = datetime.now(timezone.utc).date() - timedelta(days=1)
            db.add(
                IndustrySkillTrend(
                    snapshot_date=yesterday,
                    region="in",
                    period_days=30,
                    skill_name="Docker",
                    category="DevOps",
                    posting_count=1,
                    total_postings=3,
                    demand_percentage=33.33,
                    is_trending=False,
                )
            )
            db.commit()

            sync_out = asyncio.run(
                sync_adzuna_india_jobs(
                    db, max_pages=2, max_days_old=30, transport=transport
                )
            )
            assert sync_out.status == "success"
            assert sync_out.records_fetched == 3
            assert sync_out.records_stored == 3
            assert db.query(IndustryJobSnapshot).count() == 3

            # Second sync with same results skips all 3 duplicates
            sync_again = asyncio.run(
                sync_adzuna_india_jobs(
                    db, max_pages=2, max_days_old=30, transport=transport
                )
            )
            assert sync_again.records_stored == 0
            assert sync_again.duplicates_skipped == 3

        client = TestClient(app)
        ov = client.get("/api/industry/overview", params={"days": 30})
        assert ov.status_code == 200
        ov_data = ov.json()
        assert ov_data["total_postings_analyzed"] == 3
        assert ov_data["postings_with_salary"] == 2
        assert ov_data["metadata"]["freshness_status"] == "fresh"
        assert ov_data["metadata"]["source"] == "Adzuna Job Search API (India IT)"

        top = client.get("/api/industry/skills/top", params={"days": 30})
        assert top.status_code == 200
        skills = top.json()["skills"]
        docker_row = next(s for s in skills if s["skill_name"] == "Docker")
        assert docker_row["posting_count"] == 3
        assert docker_row["demand_percentage"] == 100.0
        assert docker_row["previous_count"] == 1
        assert docker_row["demand_change_pct"] == 66.67
        assert docker_row["is_trending"] is True

        tr = client.get("/api/industry/skills/trending", params={"days": 30})
        assert tr.status_code == 200
        assert tr.json()["has_historical_baseline"] is True
        assert any(s["skill_name"] == "Docker" for s in tr.json()["skills"])

        jobs_res = client.get("/api/industry/jobs", params={"location": "Bengaluru"})
        assert jobs_res.status_code == 200
        assert jobs_res.json()["total"] == 2
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_adzuna_rate_limit_preserves_existing_data(monkeypatch) -> None:
    monkeypatch.setattr(
        adzuna_service,
        "settings",
        Settings(adzuna_app_id="test-id", adzuna_app_key="test-key"),
    )

    async def fast_sleep(_sec):
        return None

    monkeypatch.setattr(adzuna_service.asyncio, "sleep", fast_sleep)

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, headers={"Retry-After": "1"}, json={"error": "rate limit"})

    transport = httpx.MockTransport(handler)
    SessionLocal, engine = _make_test_session()
    try:
        with SessionLocal() as db:
            try:
                asyncio.run(
                    sync_adzuna_india_jobs(db, max_pages=1, transport=transport)
                )
                assert False, "Expected AdzunaRateLimitError"
            except adzuna_service.AdzunaRateLimitError:
                pass
            log = db.query(IndustrySourceSyncLog).first()
            assert log is not None and log.status == "failed"
            assert "429" in (log.error_message or "")
    finally:
        engine.dispose()
