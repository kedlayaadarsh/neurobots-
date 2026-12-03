"""Canonical SQLAlchemy database engine, session factory, and dialect compatibility."""
from __future__ import annotations

import importlib.util

from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings


def _normalize_postgres_driver(url: str) -> str:
    """Use psycopg v3 driver when DATABASE_URL uses plain postgresql:// and psycopg2 is absent."""
    if url.startswith("postgresql://") and importlib.util.find_spec("psycopg") and not importlib.util.find_spec("psycopg2"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    if url.startswith("postgres://"):
        base = "postgresql+psycopg://" if (importlib.util.find_spec("psycopg") and not importlib.util.find_spec("psycopg2")) else "postgresql://"
        return url.replace("postgres://", base, 1)
    return url


@compiles(PG_UUID, "sqlite")
def _compile_pg_uuid_sqlite(_type, _compiler, **_kw) -> str:
    return "CHAR(36)"


@compiles(JSONB, "sqlite")
def _compile_pg_jsonb_sqlite(_type, _compiler, **_kw) -> str:
    return "TEXT"


DATABASE_URL = _normalize_postgres_driver(settings.database_url)
is_sqlite = DATABASE_URL.startswith("sqlite")

connect_args: dict = {"check_same_thread": False} if is_sqlite else {"connect_timeout": 10}

engine_kwargs: dict = {
    "connect_args": connect_args,
    "future": True,
}
if not is_sqlite:
    engine_kwargs["pool_pre_ping"] = True

engine = create_engine(DATABASE_URL, **engine_kwargs)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    future=True,
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
