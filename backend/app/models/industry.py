"""SQLAlchemy ORM models for IT Industry Intelligence (Adzuna India snapshots & trends)."""
from __future__ import annotations

import uuid

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.sql import func

from app.core.database import Base


class IndustrySourceSyncLog(Base):
    __tablename__ = "industry_source_sync_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source = Column(String(50), nullable=False, default="adzuna")
    region = Column(String(30), nullable=False, default="in")
    status = Column(String(20), nullable=False)  # running | success | failed
    collection_period_days = Column(Integer, nullable=False, default=30)
    records_fetched = Column(Integer, nullable=False, default=0)
    records_stored = Column(Integer, nullable=False, default=0)
    duplicates_skipped = Column(Integer, nullable=False, default=0)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        Index(
            "idx_industry_sync_logs_lookup",
            "source",
            "region",
            "status",
            "completed_at",
        ),
    )


class IndustryJobSnapshot(Base):
    __tablename__ = "industry_job_snapshots"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sync_log_id = Column(
        UUID(as_uuid=True),
        ForeignKey("industry_source_sync_logs.id", ondelete="SET NULL"),
        nullable=True,
    )
    source = Column(String(50), nullable=False, default="adzuna")
    external_job_id = Column(String(180), nullable=False)
    region = Column(String(30), nullable=False, default="in")
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)
    company = Column(String(200), nullable=True)
    location = Column(String(200), nullable=True)
    job_category = Column(String(120), nullable=False, default="IT Jobs")
    salary_min = Column(Numeric(14, 2), nullable=True)
    salary_max = Column(Numeric(14, 2), nullable=True)
    salary_is_predicted = Column(Boolean, nullable=True)
    salary_currency = Column(String(16), nullable=True, default="INR")
    extracted_skills = Column(JSONB, nullable=False, default=list)
    source_url = Column(String(600), nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
    collected_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("source", "external_job_id", name="uq_industry_job_source_ext"),
        Index(
            "idx_industry_jobs_region_published",
            "region",
            "published_at",
            "collected_at",
        ),
        Index("idx_industry_jobs_location", "location"),
    )


class IndustrySkillTrend(Base):
    __tablename__ = "industry_skill_trends"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sync_log_id = Column(
        UUID(as_uuid=True),
        ForeignKey("industry_source_sync_logs.id", ondelete="SET NULL"),
        nullable=True,
    )
    snapshot_date = Column(Date, nullable=False)
    region = Column(String(30), nullable=False, default="in")
    period_days = Column(Integer, nullable=False)
    skill_name = Column(String(120), nullable=False)
    category = Column(String(120), nullable=False)
    posting_count = Column(Integer, nullable=False, default=0)
    total_postings = Column(Integer, nullable=False, default=0)
    demand_percentage = Column(Numeric(6, 2), nullable=False, default=0.0)
    previous_count = Column(Integer, nullable=True)
    previous_percentage = Column(Numeric(6, 2), nullable=True)
    demand_change_pct = Column(Numeric(6, 2), nullable=True)
    is_trending = Column(Boolean, nullable=False, default=False)
    computed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint(
            "snapshot_date",
            "region",
            "period_days",
            "skill_name",
            name="uq_industry_skill_trend_bucket",
        ),
        Index(
            "idx_industry_trends_lookup",
            "region",
            "period_days",
            "snapshot_date",
            "posting_count",
        ),
    )
