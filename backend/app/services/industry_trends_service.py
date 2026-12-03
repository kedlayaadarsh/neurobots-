"""Service layer for storing Adzuna job snapshots, deduplication, and computing skill trends."""
from __future__ import annotations

from collections import Counter
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.models.industry import (
    IndustryJobSnapshot,
    IndustrySkillTrend,
    IndustrySourceSyncLog,
)
from app.schemas.industry import (
    AdzunaSyncResponse,
    IndustryMetadata,
    IndustryOverviewResponse,
    JobSnapshotItem,
    JobSnapshotsListResponse,
    LocationStat,
    SkillDemandItem,
    TopSkillsResponse,
    TrendingSkillsResponse,
)
from app.services.adzuna_service import AdzunaError, fetch_india_it_jobs
from app.services.industry_skill_extractor import (
    extract_normalized_skills,
    get_skill_category,
)

SOURCE_KEY = "adzuna"
REGION_KEY = "in"
SOURCE_DISPLAY = "Adzuna Job Search API (India IT)"
SUPPORTED_PERIODS = (7, 30, 90)


def _to_float(val: Decimal | float | None) -> float | None:
    if val is None:
        return None
    return round(float(val), 2)


def _recompute_skill_trends_for_period(
    db: Session,
    *,
    sync_log_id,
    snapshot_date: date,
    period_days: int,
    region: str = REGION_KEY,
) -> int:
    """Compute deterministic skill counts, percentages, and prior-snapshot deltas."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=period_days)
    jobs = (
        db.query(IndustryJobSnapshot)
        .filter(
            IndustryJobSnapshot.source == SOURCE_KEY,
            IndustryJobSnapshot.region == region,
            func.coalesce(IndustryJobSnapshot.published_at, IndustryJobSnapshot.collected_at)
            >= cutoff,
        )
        .all()
    )

    total_postings = len(jobs)
    skill_counts: Counter[str] = Counter()
    for job in jobs:
        # Per-job deduplication safeguard before counting
        unique_skills = set(job.extracted_skills or [])
        for sk in unique_skills:
            skill_counts[sk] += 1

    # Look up the most recent prior snapshot_date bucket for genuine historical trend comparison
    prev_date = (
        db.query(func.max(IndustrySkillTrend.snapshot_date))
        .filter(
            IndustrySkillTrend.region == region,
            IndustrySkillTrend.period_days == period_days,
            IndustrySkillTrend.snapshot_date < snapshot_date,
        )
        .scalar()
    )

    prev_map: dict[str, IndustrySkillTrend] = {}
    if prev_date is not None:
        prev_rows = (
            db.query(IndustrySkillTrend)
            .filter(
                IndustrySkillTrend.region == region,
                IndustrySkillTrend.period_days == period_days,
                IndustrySkillTrend.snapshot_date == prev_date,
            )
            .all()
        )
        prev_map = {r.skill_name: r for r in prev_rows}

    # Replace same-day snapshot rows cleanly
    db.query(IndustrySkillTrend).filter(
        IndustrySkillTrend.region == region,
        IndustrySkillTrend.period_days == period_days,
        IndustrySkillTrend.snapshot_date == snapshot_date,
    ).delete(synchronize_session=False)

    stored_count = 0
    for skill_name, count in skill_counts.most_common():
        demand_pct = round((count / total_postings) * 100.0, 2) if total_postings > 0 else 0.0
        prev = prev_map.get(skill_name)
        prev_count = prev.posting_count if prev else None
        prev_pct = _to_float(prev.demand_percentage) if prev else None
        change_pct = round(demand_pct - prev_pct, 2) if prev_pct is not None else None
        is_trending = bool(change_pct is not None and change_pct > 0.0 and count >= 2)

        db.add(
            IndustrySkillTrend(
                sync_log_id=sync_log_id,
                snapshot_date=snapshot_date,
                region=region,
                period_days=period_days,
                skill_name=skill_name,
                category=get_skill_category(skill_name),
                posting_count=count,
                total_postings=total_postings,
                demand_percentage=demand_pct,
                previous_count=prev_count,
                previous_percentage=prev_pct,
                demand_change_pct=change_pct,
                is_trending=is_trending,
            )
        )
        stored_count += 1

    return stored_count


async def sync_adzuna_india_jobs(
    db: Session,
    *,
    what: str = "software developer python java sql react cloud",
    where: str | None = None,
    max_pages: int = 3,
    max_days_old: int = 30,
    transport=None,
) -> AdzunaSyncResponse:
    """Fetch India IT postings from Adzuna, prevent duplicates, persist snapshots & trends."""
    sync_log = IndustrySourceSyncLog(
        source=SOURCE_KEY,
        region=REGION_KEY,
        status="running",
        collection_period_days=max_days_old,
        started_at=datetime.now(timezone.utc),
    )
    db.add(sync_log)
    db.commit()
    db.refresh(sync_log)

    try:
        jobs = await fetch_india_it_jobs(
            what=what,
            where=where,
            max_pages=max_pages,
            max_days_old=max_days_old,
            transport=transport,
        )
    except AdzunaError as exc:
        sync_log.status = "failed"
        sync_log.error_message = str(exc)
        sync_log.completed_at = datetime.now(timezone.utc)
        db.commit()
        raise

    fetched_count = len(jobs)
    ext_ids = [j.external_job_id for j in jobs]
    existing_ids: set[str] = set()
    if ext_ids:
        rows = (
            db.query(IndustryJobSnapshot.external_job_id)
            .filter(
                IndustryJobSnapshot.source == SOURCE_KEY,
                IndustryJobSnapshot.external_job_id.in_(ext_ids),
            )
            .all()
        )
        existing_ids = {r[0] for r in rows}

    stored_count = 0
    duplicates_skipped = 0
    for item in jobs:
        if item.external_job_id in existing_ids:
            duplicates_skipped += 1
            continue

        extracted = extract_normalized_skills(item.title, item.description)
        db.add(
            IndustryJobSnapshot(
                sync_log_id=sync_log.id,
                source=SOURCE_KEY,
                external_job_id=item.external_job_id,
                region=REGION_KEY,
                title=item.title,
                description=item.description,
                company=item.company,
                location=item.location,
                job_category=item.job_category,
                salary_min=item.salary_min,
                salary_max=item.salary_max,
                salary_is_predicted=item.salary_is_predicted,
                salary_currency=item.salary_currency,
                extracted_skills=extracted,
                source_url=item.source_url,
                published_at=item.published_at,
            )
        )
        existing_ids.add(item.external_job_id)
        stored_count += 1

    db.flush()

    today = datetime.now(timezone.utc).date()
    skills_tracked = 0
    for period in SUPPORTED_PERIODS:
        count = _recompute_skill_trends_for_period(
            db,
            sync_log_id=sync_log.id,
            snapshot_date=today,
            period_days=period,
            region=REGION_KEY,
        )
        if period == 30:
            skills_tracked = count

    sync_log.status = "success"
    sync_log.records_fetched = fetched_count
    sync_log.records_stored = stored_count
    sync_log.duplicates_skipped = duplicates_skipped
    sync_log.completed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(sync_log)

    return AdzunaSyncResponse(
        sync_log_id=sync_log.id,
        source=SOURCE_DISPLAY,
        region=REGION_KEY,
        status="success",
        collection_period_days=max_days_old,
        records_fetched=fetched_count,
        records_stored=stored_count,
        duplicates_skipped=duplicates_skipped,
        skills_tracked=skills_tracked,
        completed_at=sync_log.completed_at,
    )


def _build_metadata(db: Session, period_days: int, record_count: int) -> IndustryMetadata:
    latest_success = (
        db.query(IndustrySourceSyncLog)
        .filter(
            IndustrySourceSyncLog.source == SOURCE_KEY,
            IndustrySourceSyncLog.region == REGION_KEY,
            IndustrySourceSyncLog.status == "success",
        )
        .order_by(desc(IndustrySourceSyncLog.completed_at))
        .first()
    )

    latest_any = (
        db.query(IndustrySourceSyncLog)
        .filter(
            IndustrySourceSyncLog.source == SOURCE_KEY,
            IndustrySourceSyncLog.region == REGION_KEY,
        )
        .order_by(desc(IndustrySourceSyncLog.started_at))
        .first()
    )

    last_synced_at = latest_success.completed_at if latest_success else None
    last_error = (
        latest_any.error_message
        if latest_any and latest_any.status == "failed"
        else None
    )

    if record_count == 0 and last_synced_at is None:
        freshness = "empty"
    elif last_error:
        freshness = "stale"
    elif last_synced_at is not None:
        synced_utc = (
            last_synced_at.replace(tzinfo=timezone.utc)
            if last_synced_at.tzinfo is None
            else last_synced_at
        )
        age = datetime.now(timezone.utc) - synced_utc
        freshness = "stale" if age > timedelta(hours=24) else "fresh"
    else:
        freshness = "stale"

    return IndustryMetadata(
        source=SOURCE_DISPLAY,
        region=REGION_KEY,
        collection_period=f"Last {period_days} days",
        record_count=record_count,
        last_synced_at=last_synced_at,
        freshness_status=freshness,
        last_sync_error=last_error,
    )


def _query_filtered_jobs(
    db: Session,
    *,
    days: int,
    location: str | None = None,
) -> list[IndustryJobSnapshot]:
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    query = db.query(IndustryJobSnapshot).filter(
        IndustryJobSnapshot.source == SOURCE_KEY,
        IndustryJobSnapshot.region == REGION_KEY,
        func.coalesce(IndustryJobSnapshot.published_at, IndustryJobSnapshot.collected_at)
        >= cutoff,
    )
    if location and location.strip():
        query = query.filter(IndustryJobSnapshot.location.ilike(f"%{location.strip()}%"))
    return query.order_by(
        desc(func.coalesce(IndustryJobSnapshot.published_at, IndustryJobSnapshot.collected_at))
    ).all()


def get_industry_overview(
    db: Session,
    *,
    days: int = 30,
    location: str | None = None,
) -> IndustryOverviewResponse:
    jobs = _query_filtered_jobs(db, days=days, location=location)
    total_postings = len(jobs)

    unique_skills: set[str] = set()
    loc_counter: Counter[str] = Counter()
    sal_mins: list[float] = []
    sal_maxs: list[float] = []
    with_salary = 0

    for j in jobs:
        for sk in j.extracted_skills or []:
            unique_skills.add(sk)
        if j.location:
            loc_counter[j.location] += 1
        s_min = _to_float(j.salary_min)
        s_max = _to_float(j.salary_max)
        if s_min is not None or s_max is not None:
            with_salary += 1
        if s_min is not None:
            sal_mins.append(s_min)
        if s_max is not None:
            sal_maxs.append(s_max)

    trending_count = 0
    latest_date = (
        db.query(func.max(IndustrySkillTrend.snapshot_date))
        .filter(
            IndustrySkillTrend.region == REGION_KEY,
            IndustrySkillTrend.period_days == days,
        )
        .scalar()
    )
    if latest_date is not None:
        trending_count = (
            db.query(IndustrySkillTrend)
            .filter(
                IndustrySkillTrend.region == REGION_KEY,
                IndustrySkillTrend.period_days == days,
                IndustrySkillTrend.snapshot_date == latest_date,
                IndustrySkillTrend.is_trending.is_(True),
            )
            .count()
        )

    return IndustryOverviewResponse(
        total_postings_analyzed=total_postings,
        unique_skills_tracked=len(unique_skills),
        trending_skills_count=trending_count,
        postings_with_salary=with_salary,
        average_salary_min_inr=round(sum(sal_mins) / len(sal_mins), 2) if sal_mins else None,
        average_salary_max_inr=round(sum(sal_maxs) / len(sal_maxs), 2) if sal_maxs else None,
        top_locations=[
            LocationStat(location=loc, posting_count=cnt)
            for loc, cnt in loc_counter.most_common(6)
        ],
        metadata=_build_metadata(db, period_days=days, record_count=total_postings),
    )


def get_top_skills(
    db: Session,
    *,
    days: int = 30,
    location: str | None = None,
    category: str | None = None,
    limit: int = 20,
) -> TopSkillsResponse:
    # When location is unrestricted and stored snapshot exists, serve precomputed historical trends directly
    if not location:
        latest_date = (
            db.query(func.max(IndustrySkillTrend.snapshot_date))
            .filter(
                IndustrySkillTrend.region == REGION_KEY,
                IndustrySkillTrend.period_days == days,
            )
            .scalar()
        )
        if latest_date is not None:
            q = db.query(IndustrySkillTrend).filter(
                IndustrySkillTrend.region == REGION_KEY,
                IndustrySkillTrend.period_days == days,
                IndustrySkillTrend.snapshot_date == latest_date,
            )
            if category and category.strip():
                q = q.filter(IndustrySkillTrend.category.ilike(f"%{category.strip()}%"))
            rows = q.order_by(desc(IndustrySkillTrend.posting_count)).limit(limit).all()
            total_postings = rows[0].total_postings if rows else 0
            items = [
                SkillDemandItem(
                    rank=idx + 1,
                    skill_name=r.skill_name,
                    category=r.category,
                    posting_count=r.posting_count,
                    total_postings=r.total_postings,
                    demand_percentage=float(r.demand_percentage),
                    previous_count=r.previous_count,
                    previous_percentage=_to_float(r.previous_percentage),
                    demand_change_pct=_to_float(r.demand_change_pct),
                    is_trending=bool(r.is_trending),
                )
                for idx, r in enumerate(rows)
            ]
            return TopSkillsResponse(
                skills=items,
                metadata=_build_metadata(db, period_days=days, record_count=total_postings),
            )

    # Dynamic calculation from filtered job snapshots (e.g., Bengaluru, Pune, etc.)
    jobs = _query_filtered_jobs(db, days=days, location=location)
    total_postings = len(jobs)
    counts: Counter[str] = Counter()
    for j in jobs:
        for sk in set(j.extracted_skills or []):
            cat = get_skill_category(sk)
            if category and category.strip() and category.strip().lower() not in cat.lower():
                continue
            counts[sk] += 1

    items = [
        SkillDemandItem(
            rank=idx + 1,
            skill_name=sk,
            category=get_skill_category(sk),
            posting_count=cnt,
            total_postings=total_postings,
            demand_percentage=round((cnt / total_postings) * 100.0, 2) if total_postings else 0.0,
            is_trending=False,
        )
        for idx, (sk, cnt) in enumerate(counts.most_common(limit))
    ]
    return TopSkillsResponse(
        skills=items,
        metadata=_build_metadata(db, period_days=days, record_count=total_postings),
    )


def get_trending_skills(
    db: Session,
    *,
    days: int = 30,
    limit: int = 15,
) -> TrendingSkillsResponse:
    latest_date = (
        db.query(func.max(IndustrySkillTrend.snapshot_date))
        .filter(
            IndustrySkillTrend.region == REGION_KEY,
            IndustrySkillTrend.period_days == days,
        )
        .scalar()
    )

    if latest_date is None:
        return TrendingSkillsResponse(
            skills=[],
            has_historical_baseline=False,
            note="No Adzuna job snapshots collected yet. Run sync after migration approval.",
            metadata=_build_metadata(db, period_days=days, record_count=0),
        )

    prior_exists = (
        db.query(IndustrySkillTrend.id)
        .filter(
            IndustrySkillTrend.region == REGION_KEY,
            IndustrySkillTrend.period_days == days,
            IndustrySkillTrend.snapshot_date < latest_date,
        )
        .first()
        is not None
    )

    if not prior_exists:
        total_row = (
            db.query(IndustrySkillTrend.total_postings)
            .filter(
                IndustrySkillTrend.region == REGION_KEY,
                IndustrySkillTrend.period_days == days,
                IndustrySkillTrend.snapshot_date == latest_date,
            )
            .first()
        )
        total_postings = total_row[0] if total_row else 0
        return TrendingSkillsResponse(
            skills=[],
            has_historical_baseline=False,
            note="Baseline snapshot captured. At least two historical snapshot dates are required to verify trending growth.",
            metadata=_build_metadata(db, period_days=days, record_count=total_postings),
        )

    rows = (
        db.query(IndustrySkillTrend)
        .filter(
            IndustrySkillTrend.region == REGION_KEY,
            IndustrySkillTrend.period_days == days,
            IndustrySkillTrend.snapshot_date == latest_date,
            IndustrySkillTrend.is_trending.is_(True),
        )
        .order_by(desc(IndustrySkillTrend.demand_change_pct))
        .limit(limit)
        .all()
    )
    total_postings = rows[0].total_postings if rows else 0
    items = [
        SkillDemandItem(
            rank=idx + 1,
            skill_name=r.skill_name,
            category=r.category,
            posting_count=r.posting_count,
            total_postings=r.total_postings,
            demand_percentage=float(r.demand_percentage),
            previous_count=r.previous_count,
            previous_percentage=_to_float(r.previous_percentage),
            demand_change_pct=_to_float(r.demand_change_pct),
            is_trending=True,
        )
        for idx, r in enumerate(rows)
    ]

    return TrendingSkillsResponse(
        skills=items,
        has_historical_baseline=True,
        note="Computed strictly from period-over-period snapshot deltas.",
        metadata=_build_metadata(db, period_days=days, record_count=total_postings),
    )


def get_job_snapshots(
    db: Session,
    *,
    days: int = 30,
    location: str | None = None,
    skill: str | None = None,
    limit: int = 20,
    offset: int = 0,
) -> JobSnapshotsListResponse:
    jobs = _query_filtered_jobs(db, days=days, location=location)
    if skill and skill.strip():
        target = skill.strip().lower()
        jobs = [
            j
            for j in jobs
            if any(target == s.lower() for s in (j.extracted_skills or []))
        ]

    total = len(jobs)
    sliced = jobs[offset : offset + limit]

    return JobSnapshotsListResponse(
        total=total,
        limit=limit,
        offset=offset,
        jobs=[
            JobSnapshotItem(
                id=j.id,
                external_job_id=j.external_job_id,
                title=j.title,
                company=j.company,
                location=j.location,
                job_category=j.job_category,
                salary_min=_to_float(j.salary_min),
                salary_max=_to_float(j.salary_max),
                salary_is_predicted=j.salary_is_predicted,
                salary_currency=j.salary_currency,
                extracted_skills=list(j.extracted_skills or []),
                source_url=j.source_url,
                published_at=j.published_at,
                collected_at=j.collected_at,
            )
            for j in sliced
        ],
        metadata=_build_metadata(db, period_days=days, record_count=total),
    )
