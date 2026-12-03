-- SkillPath AI: IT Industry Intelligence (Adzuna India Integration)
-- Complete 3-table migration SQL for Supabase PostgreSQL.
-- Preserves all existing tables and Module 1 functionality.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tracks every Adzuna sync execution for auditability, freshness, and stale-data preservation.
CREATE TABLE IF NOT EXISTS industry_source_sync_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source VARCHAR(50) NOT NULL DEFAULT 'adzuna',
    region VARCHAR(30) NOT NULL DEFAULT 'in',
    status VARCHAR(20) NOT NULL,                          -- 'running' | 'success' | 'failed'
    collection_period_days INTEGER NOT NULL DEFAULT 30,
    records_fetched INTEGER NOT NULL DEFAULT 0,
    records_stored INTEGER NOT NULL DEFAULT 0,
    duplicates_skipped INTEGER NOT NULL DEFAULT 0,
    error_message TEXT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_industry_sync_logs_lookup
    ON industry_source_sync_logs (source, region, status, completed_at DESC);


-- 2. Stores deduplicated India IT job postings fetched from Adzuna API with extracted skills.
CREATE TABLE IF NOT EXISTS industry_job_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sync_log_id UUID NULL REFERENCES industry_source_sync_logs(id) ON DELETE SET NULL,
    source VARCHAR(50) NOT NULL DEFAULT 'adzuna',
    external_job_id VARCHAR(180) NOT NULL,
    region VARCHAR(30) NOT NULL DEFAULT 'in',
    title VARCHAR(300) NOT NULL,
    description TEXT NOT NULL,
    company VARCHAR(200) NULL,
    location VARCHAR(200) NULL,
    job_category VARCHAR(120) NOT NULL DEFAULT 'IT Jobs',
    salary_min NUMERIC(14, 2) NULL,
    salary_max NUMERIC(14, 2) NULL,
    salary_is_predicted BOOLEAN NULL,
    salary_currency VARCHAR(16) NULL DEFAULT 'INR',
    extracted_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    source_url VARCHAR(600) NULL,
    published_at TIMESTAMPTZ NULL,
    collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_industry_job_source_ext UNIQUE (source, external_job_id)
);

CREATE INDEX IF NOT EXISTS idx_industry_jobs_region_published
    ON industry_job_snapshots (region, published_at DESC, collected_at DESC);

CREATE INDEX IF NOT EXISTS idx_industry_jobs_location
    ON industry_job_snapshots (location);

CREATE INDEX IF NOT EXISTS idx_industry_jobs_extracted_skills_gin
    ON industry_job_snapshots USING GIN (extracted_skills);


-- 3. Stores deterministic period-by-period skill demand counts, percentages, and historical trends.
CREATE TABLE IF NOT EXISTS industry_skill_trends (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sync_log_id UUID NULL REFERENCES industry_source_sync_logs(id) ON DELETE SET NULL,
    snapshot_date DATE NOT NULL,
    region VARCHAR(30) NOT NULL DEFAULT 'in',
    period_days INTEGER NOT NULL,                           -- 7 | 30 | 90
    skill_name VARCHAR(120) NOT NULL,
    category VARCHAR(120) NOT NULL,
    posting_count INTEGER NOT NULL DEFAULT 0,
    total_postings INTEGER NOT NULL DEFAULT 0,
    demand_percentage NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    previous_count INTEGER NULL,
    previous_percentage NUMERIC(6, 2) NULL,
    demand_change_pct NUMERIC(6, 2) NULL,
    is_trending BOOLEAN NOT NULL DEFAULT FALSE,
    computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_industry_skill_trend_bucket UNIQUE (snapshot_date, region, period_days, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_industry_trends_lookup
    ON industry_skill_trends (region, period_days, snapshot_date DESC, posting_count DESC);
