"""Environment-driven settings for SkillSight backend and MCP integrations."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[2]
ROOT_DIR = BACKEND_DIR.parent

# Load backend/.env first, then root .env as fallback without overriding process env vars.
load_dotenv(BACKEND_DIR / ".env")
load_dotenv(ROOT_DIR / ".env")

DEFAULT_SQLITE_URL = f"sqlite:///{(BACKEND_DIR / 'skillsight.db').as_posix()}"


def _parse_cors_origins(raw: str) -> tuple[str, ...]:
    items = [item.strip() for item in raw.split(",") if item.strip()]
    return tuple(items) if items else ("http://localhost:5173", "http://127.0.0.1:5173")


@dataclass(frozen=True)
class Settings:
    mock_mode: bool = os.getenv("MOCK_MODE", "true").lower() == "true"
    environment: str = os.getenv("ENVIRONMENT", "development")
    database_url: str = os.getenv("DATABASE_URL") or DEFAULT_SQLITE_URL
    supabase_url: str = os.getenv("SUPABASE_URL", "")
    supabase_service_role_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    supabase_storage_bucket: str = os.getenv("SUPABASE_STORAGE_BUCKET", "student-documents")
    document_storage_dir: str = os.getenv(
        "DOCUMENT_STORAGE_DIR", str((BACKEND_DIR / "storage" / "uploads").as_posix())
    )
    max_upload_bytes: int = int(os.getenv("MAX_UPLOAD_BYTES", str(5 * 1024 * 1024)))
    tesseract_cmd: str = os.getenv("TESSERACT_CMD", "")
    ocr_min_text_chars_per_page: int = int(os.getenv("OCR_MIN_TEXT_CHARS_PER_PAGE", "30"))
    ocr_render_dpi: int = int(os.getenv("OCR_RENDER_DPI", "250"))
    ocr_lang: str = os.getenv("OCR_LANG", "eng")
    llm_api_key: str = os.getenv("LLM_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "gpt-4o-mini")
    llm_base_url: str = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1")
    enable_public_job_feeds: bool = (
        os.getenv("ENABLE_PUBLIC_JOB_FEEDS", "false").lower() == "true"
    )
    adzuna_app_id: str = os.getenv("ADZUNA_APP_ID", "")
    adzuna_app_key: str = os.getenv("ADZUNA_APP_KEY", "")
    adzuna_country: str = os.getenv("ADZUNA_COUNTRY", "in")
    adzuna_results_per_page: int = int(os.getenv("ADZUNA_RESULTS_PER_PAGE", "50"))
    adzuna_max_pages: int = int(os.getenv("ADZUNA_MAX_PAGES", "3"))
    mcp_server_host: str = os.getenv("MCP_SERVER_HOST", "127.0.0.1")
    mcp_server_port: int = int(os.getenv("MCP_SERVER_PORT", "8001"))
    mcp_server_url: str = os.getenv("MCP_SERVER_URL", "http://127.0.0.1:8001/mcp")
    cors_origins: tuple[str, ...] = _parse_cors_origins(
        os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        )
    )

    @property
    def is_live_llm(self) -> bool:
        return bool(self.llm_api_key) and not self.mock_mode

    @property
    def is_postgres(self) -> bool:
        return self.database_url.startswith(("postgresql", "postgres://"))


settings = Settings()
