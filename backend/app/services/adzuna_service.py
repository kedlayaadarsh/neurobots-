"""Adzuna Job Search API service for India IT job postings.

Reads ADZUNA_APP_ID and ADZUNA_APP_KEY strictly from backend environment variables.
Never hardcodes credentials, never logs credentials, and never fabricates job results on failure.
"""
from __future__ import annotations

import asyncio
import html
import logging
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

ADZUNA_BASE_URL = "https://api.adzuna.com/v1/api/jobs"
DEFAULT_BROAD_IT_WHAT = "software developer python java sql react cloud"


class AdzunaError(Exception):
    """Base exception for Adzuna API errors."""


class AdzunaConfigError(AdzunaError):
    """Raised when ADZUNA_APP_ID or ADZUNA_APP_KEY is missing in backend/.env."""


class AdzunaRateLimitError(AdzunaError):
    """Raised when Adzuna API rate limits persist after retries."""


class AdzunaApiError(AdzunaError):
    """Raised on upstream HTTP or network failures."""


@dataclass(frozen=True)
class NormalizedAdzunaJob:
    external_job_id: str
    title: str
    description: str
    company: str | None
    location: str | None
    job_category: str
    salary_min: float | None
    salary_max: float | None
    salary_is_predicted: bool | None
    salary_currency: str
    source_url: str | None
    published_at: datetime | None


def _clean_text(raw: str | None) -> str:
    if not raw:
        return ""
    unescaped = html.unescape(raw)
    stripped = re.sub(r"<[^>]+>", " ", unescaped)
    return re.sub(r"\s+", " ", stripped).strip()


def _parse_created_at(raw: str | None) -> datetime | None:
    if not raw:
        return None
    try:
        iso = raw.strip()
        if iso.endswith("Z"):
            iso = iso[:-1] + "+00:00"
        dt = datetime.fromisoformat(iso)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        return None


def _to_float(val: Any) -> float | None:
    if val is None or val == "":
        return None
    try:
        return round(float(val), 2)
    except (TypeError, ValueError):
        return None


def _normalize_adzuna_record(raw: dict[str, Any], currency: str) -> NormalizedAdzunaJob | None:
    job_id = str(raw.get("id") or "").strip()
    title = _clean_text(raw.get("title"))
    description = _clean_text(raw.get("description"))
    if not job_id or not title:
        return None

    company_obj = raw.get("company")
    company = (
        _clean_text(company_obj.get("display_name"))
        if isinstance(company_obj, dict)
        else None
    ) or None

    loc_obj = raw.get("location")
    location = (
        _clean_text(loc_obj.get("display_name"))
        if isinstance(loc_obj, dict)
        else None
    ) or None

    cat_obj = raw.get("category")
    job_category = (
        _clean_text(cat_obj.get("label"))
        if isinstance(cat_obj, dict)
        else "IT Jobs"
    ) or "IT Jobs"

    pred_raw = raw.get("salary_is_predicted")
    salary_is_predicted: bool | None = None
    if pred_raw is not None:
        salary_is_predicted = str(pred_raw).strip().lower() in {"1", "true", "yes"}

    return NormalizedAdzunaJob(
        external_job_id=job_id[:180],
        title=title[:300],
        description=description or title,
        company=company[:200] if company else None,
        location=location[:200] if location else None,
        job_category=job_category[:120],
        salary_min=_to_float(raw.get("salary_min")),
        salary_max=_to_float(raw.get("salary_max")),
        salary_is_predicted=salary_is_predicted,
        salary_currency=currency,
        source_url=(str(raw.get("redirect_url"))[:600] if raw.get("redirect_url") else None),
        published_at=_parse_created_at(raw.get("created")),
    )


async def _get_page_with_retry(
    client: httpx.AsyncClient,
    url: str,
    params: dict[str, Any],
    max_retries: int = 3,
) -> dict[str, Any]:
    """Perform GET with explicit HTTP 429 rate-limit and 5xx backoff without exposing secrets."""
    delay = 1.0
    for attempt in range(max_retries + 1):
        try:
            response = await client.get(url, params=params)
        except httpx.TimeoutException as exc:
            if attempt >= max_retries:
                raise AdzunaApiError("Adzuna API request timed out.") from exc
            await asyncio.sleep(delay)
            delay *= 2
            continue
        except httpx.RequestError as exc:
            if attempt >= max_retries:
                raise AdzunaApiError(f"Adzuna API network error: {type(exc).__name__}") from exc
            await asyncio.sleep(delay)
            delay *= 2
            continue

        if response.status_code == 200:
            try:
                payload = response.json()
            except ValueError as exc:
                raise AdzunaApiError("Adzuna API returned malformed JSON.") from exc
            if not isinstance(payload, dict) or "results" not in payload:
                raise AdzunaApiError("Adzuna API response missing expected 'results' field.")
            return payload

        if response.status_code == 429:
            retry_after = response.headers.get("Retry-After")
            wait_seconds = delay
            if retry_after and retry_after.isdigit():
                wait_seconds = min(30.0, max(1.0, float(retry_after)))
            if attempt >= max_retries:
                raise AdzunaRateLimitError(
                    "Adzuna API rate limit exceeded (HTTP 429). Retry later."
                )
            logger.warning("Adzuna rate limit hit; backing off %.1fs", wait_seconds)
            await asyncio.sleep(wait_seconds)
            delay *= 2
            continue

        if response.status_code in {401, 403}:
            raise AdzunaConfigError(
                "Adzuna API rejected credentials (HTTP 401/403). Verify ADZUNA_APP_ID and ADZUNA_APP_KEY in backend/.env."
            )

        if response.status_code >= 500 and attempt < max_retries:
            await asyncio.sleep(delay)
            delay *= 2
            continue

        raise AdzunaApiError(f"Adzuna API returned unexpected HTTP {response.status_code}.")

    raise AdzunaApiError("Adzuna API request exhausted retries.")


async def fetch_india_it_jobs(
    *,
    what: str = DEFAULT_BROAD_IT_WHAT,
    where: str | None = None,
    max_pages: int | None = None,
    results_per_page: int | None = None,
    max_days_old: int = 30,
    transport: httpx.AsyncBaseTransport | None = None,
) -> list[NormalizedAdzunaJob]:
    """Fetch paginated IT job postings in India from Adzuna Job Search API."""
    app_id = settings.adzuna_app_id.strip()
    app_key = settings.adzuna_app_key.strip()
    if not app_id or not app_key:
        raise AdzunaConfigError(
            "ADZUNA_APP_ID and ADZUNA_APP_KEY must be set in backend/.env."
        )

    country = (settings.adzuna_country or "in").strip().lower()
    currency = "INR" if country == "in" else "USD"
    pages = max(1, min(10, max_pages or settings.adzuna_max_pages))
    per_page = max(1, min(50, results_per_page or settings.adzuna_results_per_page))

    collected: list[NormalizedAdzunaJob] = []
    seen_ids: set[str] = set()

    client_kwargs: dict[str, Any] = {"timeout": 15.0}
    if transport is not None:
        client_kwargs["transport"] = transport

    clean_what = (what or DEFAULT_BROAD_IT_WHAT).strip()
    use_or_query = clean_what == DEFAULT_BROAD_IT_WHAT or len(clean_what.split()) > 3

    async with httpx.AsyncClient(**client_kwargs) as client:
        for page in range(1, pages + 1):
            url = f"{ADZUNA_BASE_URL}/{country}/search/{page}"
            params: dict[str, Any] = {
                "app_id": app_id,
                "app_key": app_key,
                "results_per_page": per_page,
                "category": "it-jobs",
                ("what_or" if use_or_query else "what"): clean_what,
                "max_days_old": max_days_old,
                "sort_by": "date",
                "content-type": "application/json",
            }
            if where and where.strip():
                params["where"] = where.strip()

            payload = await _get_page_with_retry(client, url, params)
            results = payload.get("results") or []
            if not isinstance(results, list) or len(results) == 0:
                break

            for raw in results:
                if not isinstance(raw, dict):
                    continue
                normalized = _normalize_adzuna_record(raw, currency=currency)
                if normalized and normalized.external_job_id not in seen_ids:
                    seen_ids.add(normalized.external_job_id)
                    collected.append(normalized)

            total_count = payload.get("count")
            if isinstance(total_count, int) and page * per_page >= total_count:
                break

            # Small polite pause between pages to respect Adzuna rate limits.
            if page < pages:
                await asyncio.sleep(0.2)

    return collected
