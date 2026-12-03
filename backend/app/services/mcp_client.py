"""SkillSight MCP Client supporting Streamable HTTP transport with local tool fallback."""
from __future__ import annotations

import httpx
from ..core.config import settings


async def call_skillsight_mcp_tool(tool_name: str, arguments: dict) -> dict:
    """Calls the remote Streamable HTTP MCP server or falls back to local registry."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(
                settings.mcp_server_url,
                json={
                    "jsonrpc": "2.0",
                    "id": 1,
                    "method": "tools/call",
                    "params": {"name": tool_name, "arguments": arguments},
                },
                headers={"Accept": "application/json, text/event-stream"},
            )
            if resp.status_code == 200:
                return {"transport": "streamable-http", "data": resp.json()}
    except Exception:
        pass

    from mcp_server.server import TOOL_REGISTRY

    fn = TOOL_REGISTRY.get(tool_name)
    if not fn:
        raise ValueError(f"Unknown SkillSight MCP tool: {tool_name}")
    return {"transport": "in-process-fallback", "data": fn(**arguments)}
