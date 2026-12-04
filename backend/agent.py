"""LiveKit voice interviewer for the SkillSight mock interview."""
from __future__ import annotations

import json
import os

from dotenv import load_dotenv
from livekit import agents
from livekit.agents import Agent, AgentServer, AgentSession, inference

load_dotenv()

server = AgentServer()


def _field(value: dict, key: str, fallback: str = "") -> str:
    item = value.get(key, fallback)
    return str(item).strip() if item is not None else fallback


@server.rtc_session(agent_name=os.getenv("LIVEKIT_AGENT_NAME", "mock-interviewer"))
async def mock_interview(ctx: agents.JobContext) -> None:
    try:
        metadata = json.loads(ctx.job.metadata or "{}")
    except json.JSONDecodeError:
        metadata = {}

    setup = metadata.get("setup") or {}
    first_question = metadata.get("first_question") or {}
    role = _field(setup, "target_role", "the target role")
    level = _field(setup, "experience_level", "student / intern")
    skills = ", ".join(setup.get("student_skills", [])) or "the candidate's stated experience"
    gaps = ", ".join(setup.get("skill_gaps", [])) or "the role requirements"
    company = _field(setup, "company_name", "any company")
    language = _field(setup, "programming_language", "the candidate's chosen language")
    focus = _field(setup, "custom_focus", "")
    resume = _field(setup, "resume_summary", "")[:900]
    job_context = _field(setup, "job_description_summary", "")[:900]
    first_prompt = _field(first_question, "prompt", f"Tell me about your experience relevant to {role}.")

    instructions = f"""
You are a fair, supportive spoken mock interviewer for {role}.
Candidate level: {level}. Candidate-stated skills: {skills}. Skill areas to explore: {gaps}.
Company context: {company}. Programming language: {language}. Custom focus: {focus or 'none'}.
Resume context: {resume or 'not provided'}
Job description context: {job_context or 'not provided'}
Ask one question at a time. Keep turns concise and speak naturally. Ground questions in the target role, candidate-stated skills, resume or job context, and supplied interview focus. Adapt follow-ups to what the candidate actually says. Ask for a concrete example, reasoning, trade-off, or result when useful. Do not score or coach the candidate during the interview. Do not invent candidate answers, experience, or transcript content. If an answer is unclear, ask a short clarification.
"""

    session = AgentSession(
        stt=inference.STT(
            model=os.getenv("LIVEKIT_STT_MODEL", "assemblyai/assemblyai-stt-3-7-realtime-agent")
        ),
        llm=inference.LLM(
            model=os.getenv("LIVEKIT_LLM_MODEL", "openai/gpt-4.1-mini")
        ),
        tts=inference.TTS(
            model=os.getenv("LIVEKIT_TTS_MODEL", "fishaudio/s2.1-pro"),
            voice=os.getenv("LIVEKIT_TTS_VOICE", "fa4c9eb3dccc4806b382b40d61c6b10a"),
        ),
    )
    await session.start(room=ctx.room, agent=Agent(instructions=instructions))
    await session.generate_reply(
        instructions=(
            f"Greet the candidate, then ask this first interview question exactly once: {first_prompt}"
        )
    )


if __name__ == "__main__":
    agents.cli.run_app(server)
