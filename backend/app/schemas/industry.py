"""Pydantic schemas for IT Industry Intelligence endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


FreshnessStatus = Literal["fresh", "stale", "empty"]


class IndustryMetadata(BaseModel):
    source: str = "Adzuna Job Search API (India IT)"
    region: str = "in"
    collection_period: str
    record_count: int
    last_synced_at: datetime | None = None
    freshness_status: FreshnessStatus
    last_sync_error: str | None = None


class LocationStat(BaseModel):
    location: str
    posting_count: int


class IndustryOverviewResponse(BaseModel):
    total_postings_analyzed: int
    unique_skills_tracked: int
    trending_skills_count: int
    postings_with_salary: int
    average_salary_min_inr: float | None = None
    average_salary_max_inr: float | None = None
    top_locations: list[LocationStat] = Field(default_factory=list)
    metadata: IndustryMetadata


class SkillDemandItem(BaseModel):
    rank: int
    skill_name: str
    category: str
    posting_count: int
    total_postings: int
    demand_percentage: float
    previous_count: int | None = None
    previous_percentage: float | None = None
    demand_change_pct: float | None = None
    is_trending: bool = False


class TopSkillsResponse(BaseModel):
    skills: list[SkillDemandItem]
    metadata: IndustryMetadata


class TrendingSkillsResponse(BaseModel):
    skills: list[SkillDemandItem]
    has_historical_baseline: bool
    note: str
    metadata: IndustryMetadata


class JobSnapshotItem(BaseModel):
    id: UUID
    external_job_id: str
    title: str
    company: str | None = None
    location: str | None = None
    job_category: str
    salary_min: float | None = None
    salary_max: float | None = None
    salary_is_predicted: bool | None = None
    salary_currency: str | None = None
    extracted_skills: list[str]
    source_url: str | None = None
    published_at: datetime | None = None
    collected_at: datetime


class JobSnapshotsListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    jobs: list[JobSnapshotItem]
    metadata: IndustryMetadata


class AdzunaSyncRequest(BaseModel):
    what: str = Field(
        default="software developer python java sql react cloud",
        min_length=2,
        max_length=200,
    )
    where: str | None = Field(default=None, max_length=100)
    max_pages: int = Field(default=3, ge=1, le=10)
    max_days_old: int = Field(default=30, ge=1, le=90)


class AdzunaSyncResponse(BaseModel):
    sync_log_id: UUID
    source: str
    region: str
    status: Literal["success", "failed"]
    collection_period_days: int
    records_fetched: int
    records_stored: int
    duplicates_skipped: int
    skills_tracked: int
    error_message: str | None = None
    completed_at: datetime | None = None
