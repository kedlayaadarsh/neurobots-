"""Custom SkillSight MCP Server using official Python MCP SDK with Streamable HTTP transport."""
from __future__ import annotations

import os
from typing import Any

from app.models.schemas import (
    AdaptiveInterviewRequest,
    ProjectSubmissionRequest,
    ReversePlanRequest,
)
from app.services.job_service import CURATED_OPPORTUNITIES, assess_job_match
from app.services.planner_service import generate_reverse_plan
from app.services.resource_service import (
    build_adaptive_interview_plan,
    evaluate_project_submission,
    recommend_resources,
)


def mcp_analyze_career_goal(
    target_role: str = "Software Development Engineer",
    current_skills: list[str] | None = None,
    deadline_months: int = 12,
    daily_study_hours: float = 2.0,
) -> dict[str, Any]:
    """Generate a reverse-engineered career preparation plan from the employment deadline."""
    req = ReversePlanRequest(
        target_role=target_role,
        current_skills=current_skills or ["Python", "Java basics", "HTML", "CSS", "SQL"],
        deadline_months=deadline_months,
        daily_study_hours=daily_study_hours,
    )
    return generate_reverse_plan(req).model_dump()


def mcp_recommend_resources(
    skills: list[str] | None = None,
    difficulty: str = "All",
) -> list[dict[str, Any]]:
    """Recommend curated learning resources matched to missing student skills."""
    return [r.model_dump() for r in recommend_resources(skills, difficulty)]


def mcp_match_opportunities(
    student_skills: list[str] | None = None,
    graduation_year: str = "2027",
) -> list[dict[str, Any]]:
    """Match student profile against internships and graduate/full-time opportunities."""
    skills = student_skills or ["Python", "Java basics", "HTML", "CSS", "SQL"]
    matches = [assess_job_match(opp, skills, graduation_year) for opp in CURATED_OPPORTUNITIES]
    matches.sort(key=lambda m: m.overall_match_score, reverse=True)
    return [m.model_dump() for m in matches]


def mcp_evaluate_project(
    project_id: str,
    project_title: str,
    github_url: str,
    description: str,
    documentation_summary: str = "",
) -> dict[str, Any]:
    """Evaluate a student project submission without claiming access to private repositories."""
    sub = ProjectSubmissionRequest(
        project_id=project_id,
        project_title=project_title,
        github_url=github_url,
        description=description,
        documentation_summary=documentation_summary,
    )
    return evaluate_project_submission(sub).model_dump()


def mcp_adaptive_interview_plan(
    career_role: str = "Software Development Engineer",
    weak_topics: list[str] | None = None,
    overall_score: int = 72,
) -> dict[str, Any]:
    """Generate adaptive resources and roadmap updates from weak interview topics."""
    req = AdaptiveInterviewRequest(
        career_role=career_role,
        weak_topics=weak_topics or ["DBMS & SQL"],
        overall_score=overall_score,
    )
    return build_adaptive_interview_plan(req).model_dump()


TOOL_REGISTRY = {
    "analyze_career_goal": mcp_analyze_career_goal,
    "recommend_resources": mcp_recommend_resources,
    "match_opportunities": mcp_match_opportunities,
    "evaluate_project_submission": mcp_evaluate_project,
    "adaptive_interview_plan": mcp_adaptive_interview_plan,
}


def build_mcp_server():
    """Instantiate official MCP SDK server if native crypto dependencies are permitted."""
    try:
        from mcp.server.mcpserver import MCPServer

        server = MCPServer("SkillSight-MCP")
        for name, fn in TOOL_REGISTRY.items():
            server.tool(name=name)(fn)
        return server
    except Exception:
        return None


if __name__ == "__main__":
    port = int(os.getenv("MCP_SERVER_PORT", "8001"))
    mcp_server = build_mcp_server()
    if mcp_server is not None:
        mcp_server.run(transport="streamable-http")
    else:
        # Pure-Python FastAPI JSON-RPC Streamable HTTP fallback when host blocks native DLLs
        import uvicorn
        from fastapi import FastAPI

        fallback = FastAPI(title="SkillSight MCP Streamable HTTP Fallback")

        @fallback.post("/mcp")
        def handle_rpc(payload: dict) -> dict:
            method = payload.get("method")
            params = payload.get("params", {})
            if method == "tools/list":
                return {
                    "jsonrpc": "2.0",
                    "id": payload.get("id", 1),
                    "result": {"tools": [{"name": k} for k in TOOL_REGISTRY]},
                }
            if method == "tools/call":
                tool_name = params.get("name", "")
                args = params.get("arguments", {})
                fn = TOOL_REGISTRY.get(tool_name)
                if not fn:
                    return {"jsonrpc": "2.0", "id": payload.get("id", 1), "error": {"message": "Unknown tool"}}
                return {
                    "jsonrpc": "2.0",
                    "id": payload.get("id", 1),
                    "result": {"content": fn(**args)},
                }
            return {"jsonrpc": "2.0", "id": payload.get("id", 1), "result": {"status": "ready"}}

        uvicorn.run(fallback, host="127.0.0.1", port=port)
