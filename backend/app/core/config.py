"""Environment-driven settings for SkillSight backend and MCP integrations."""
from __future__ import annotations

import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    mock_mode: bool = os.getenv("MOCK_MODE", "true").lower() == "true"
    environment: str = os.getenv("ENVIRONMENT", "development")
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./skillsight.db")
    supabase_url: str = os.getenv("SUPABASE_URL", "")
    # OPENAI_API_KEY is accepted as a convenience for local mock-interview setup;
    # LLM_API_KEY remains the project-wide setting and takes precedence.
    llm_api_key: str = os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "gpt-4o-mini")
    llm_base_url: str = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1")
    livekit_url: str = os.getenv("LIVEKIT_URL", "")
    livekit_api_key: str = os.getenv("LIVEKIT_API_KEY", "")
    livekit_api_secret: str = os.getenv("LIVEKIT_API_SECRET", "")
    livekit_agent_name: str = os.getenv("LIVEKIT_AGENT_NAME", "mock-interviewer")
    livekit_agent_deployment: str = os.getenv("LIVEKIT_AGENT_DEPLOYMENT", "")
    enable_public_job_feeds: bool = os.getenv("ENABLE_PUBLIC_JOB_FEEDS", "false").lower() == "true"
    adzuna_app_id: str = os.getenv("ADZUNA_APP_ID", "")
    adzuna_app_key: str = os.getenv("ADZUNA_APP_KEY", "")
    mcp_server_host: str = os.getenv("MCP_SERVER_HOST", "127.0.0.1")
    mcp_server_port: int = int(os.getenv("MCP_SERVER_PORT", "8001"))
    mcp_server_url: str = os.getenv("MCP_SERVER_URL", "http://127.0.0.1:8001/mcp")

    @property
    def is_live_llm(self) -> bool:
        return bool(self.llm_api_key) and not self.mock_mode

    @property
    def is_postgres(self) -> bool:
        return self.database_url.startswith("postgresql")

    @property
    def is_livekit_configured(self) -> bool:
        return bool(self.livekit_url and self.livekit_api_key and self.livekit_api_secret)


settings = Settings()
