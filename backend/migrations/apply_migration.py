"""Safe idempotent runner for backend/migrations/001_industry_intelligence.sql on Supabase PostgreSQL."""
from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import settings  # noqa: E402


def apply_industry_migration() -> None:
    env_file = BACKEND_DIR / ".env"
    if not env_file.exists():
        raise RuntimeError(
            "backend/.env not found. Create backend/.env with DATABASE_URL, ADZUNA_APP_ID, and ADZUNA_APP_KEY."
        )

    if not settings.is_postgres:
        raise RuntimeError(
            "DATABASE_URL is not configured as PostgreSQL/Supabase in backend/.env. "
            "Refusing to apply migration to SQLite."
        )

    sql_path = Path(__file__).resolve().with_name("001_industry_intelligence.sql")
    sql_text = sql_path.read_text(encoding="utf-8")

    try:
        import psycopg
    except ImportError as exc:
        raise RuntimeError(
            "psycopg is not installed in the active Python environment. Install psycopg[binary] first."
        ) from exc

    conn_str = (
        settings.database_url.replace("postgresql+psycopg://", "postgresql://", 1)
        .replace("postgresql+psycopg2://", "postgresql://", 1)
        .replace("postgres://", "postgresql://", 1)
    )
    with psycopg.connect(conn_str) as conn:
        with conn.cursor() as cur:
            cur.execute(sql_text)
        conn.commit()

    print("Successfully applied 001_industry_intelligence.sql to Supabase PostgreSQL.")


if __name__ == "__main__":
    apply_industry_migration()
