"""Canonical SQLAlchemy database engine, session factory, and dialect compatibility."""
from __future__ import annotations

import importlib
import ssl
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings


def _can_import(module_name: str) -> bool:
    """Return True only when a DBAPI module imports cleanly without OS/DLL load blocks."""
    try:
        importlib.import_module(module_name)
        return True
    except Exception:
        return False


def _build_pg8000_ssl_context(sslmode: str, host: str | None) -> ssl.SSLContext | None:
    mode = sslmode.lower()
    if mode == "disable":
        return None
    if mode in {"verify-ca", "verify-full"}:
        ctx = ssl.create_default_context()
        ctx.check_hostname = mode == "verify-full"
        return ctx
    if mode in {"require", "allow", "prefer"} or (host and host not in {"localhost", "127.0.0.1", "::1"}):
        # Match libpq default sslmode=require for hosted PostgreSQL (e.g. Supabase): encrypted TLS channel.
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        return ctx
    return None


def _normalize_postgres_config(url: str) -> tuple[str, dict]:
    """Select an importable PostgreSQL driver (psycopg -> psycopg2 -> pg8000) and connect_args."""
    if not url.startswith(("postgresql", "postgres://")):
        return url, {"check_same_thread": False}

    normalized = url.replace("postgres://", "postgresql://", 1)
    for prefix in ("postgresql+psycopg://", "postgresql+psycopg2://", "postgresql+pg8000://"):
        if normalized.startswith(prefix):
            normalized = "postgresql://" + normalized[len(prefix) :]
            break

    if _can_import("psycopg"):
        return normalized.replace("postgresql://", "postgresql+psycopg://", 1), {"connect_timeout": 10}
    if _can_import("psycopg2"):
        return normalized.replace("postgresql://", "postgresql+psycopg2://", 1), {"connect_timeout": 10}
    if _can_import("pg8000"):
        parsed = urlparse(normalized)
        qs = dict(parse_qsl(parsed.query, keep_blank_values=True))
        sslmode = qs.pop("sslmode", "")
        for unsupported in ("sslrootcert", "sslcert", "sslkey", "channel_binding", "pgbouncer"):
            qs.pop(unsupported, None)
        clean_url = urlunparse(
            parsed._replace(
                scheme="postgresql+pg8000",
                query=urlencode(qs),
            )
        )
        pg_args: dict = {"timeout": 10}
        ssl_ctx = _build_pg8000_ssl_context(sslmode, parsed.hostname)
        if ssl_ctx is not None:
            pg_args["ssl_context"] = ssl_ctx
        return clean_url, pg_args

    return normalized, {"connect_timeout": 10}


@compiles(PG_UUID, "sqlite")
def _compile_pg_uuid_sqlite(_type, _compiler, **_kw) -> str:
    return "CHAR(36)"


@compiles(JSONB, "sqlite")
def _compile_pg_jsonb_sqlite(_type, _compiler, **_kw) -> str:
    return "TEXT"


DATABASE_URL, connect_args = _normalize_postgres_config(settings.database_url)
is_sqlite = DATABASE_URL.startswith("sqlite")

engine_kwargs: dict = {
    "connect_args": connect_args,
    "future": True,
}
if not is_sqlite:
    engine_kwargs["pool_pre_ping"] = True
    engine_kwargs["pool_recycle"] = 300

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
