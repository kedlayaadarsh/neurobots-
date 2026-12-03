"""Backend AI Career Mentor (Sheru Bhai) service with live LLM + explicit local fallback."""
from __future__ import annotations

import httpx

from app.core.config import settings
from app.models.schemas import MentorChatRequest, MentorChatResponse


def _build_local_reply(req: MentorChatRequest, fallback_reason: str | None = None) -> MentorChatResponse:
    q = req.message.lower()
    top_missing = req.missing_skills[:3]
    matched = req.matched_skills[:4]
    target = req.target_role or "Software Development Engineer"
    first_name = (req.student_name or "Student").split()[0]

    if any(w in q for w in ("resume", "cv", "ats")):
        summary = req.resume_summary or "Upload your PDF or DOCX resume in Resume Intelligence for real text extraction."
        reply = (
            f"{first_name}, regarding your resume for {target}: {summary} "
            f"Make sure your core skills ({', '.join(matched) or 'Python, SQL'}) are backed by quantified project bullets."
        )
        return MentorChatResponse(
            reply=reply,
            mode="local_context",
            action_label="Open Resume Intelligence",
            action_route="/resume",
            note=fallback_reason,
        )

    if any(w in q for w in ("interview", "mock", "score", "feedback")):
        note = req.recent_interview_summary or "Run a live face-to-face mock interview round to measure technical clarity and pacing."
        reply = (
            f"For {target} interview readiness: {note} "
            f"Focus on articulating complexity tradeoffs and structured STAR examples."
        )
        return MentorChatResponse(
            reply=reply,
            mode="local_context",
            action_label="Open Mock Interview",
            action_route="/interview",
            note=fallback_reason,
        )

    if any(w in q for w in ("learn", "roadmap", "next", "gap", "skill")):
        gap_text = ", ".join(top_missing) if top_missing else "System Design & Production Deployment"
        reply = (
            f"For {target}, your priority gap areas are {gap_text}. "
            f"Close these step-by-step in your Learning Roadmap and confirm progress with hands-on Project Lab builds."
        )
        return MentorChatResponse(
            reply=reply,
            mode="local_context",
            action_label="Open Learning Roadmap",
            action_route="/roadmap",
            note=fallback_reason,
        )

    if any(w in q for w in ("job", "intern", "apply", "company", "hire")):
        reply = (
            f"Based on your current skills ({', '.join(matched) or 'your SkillSight profile'}), "
            f"review internships and graduate roles in Job Intelligence to see explainable match scores and missing prerequisites."
        )
        return MentorChatResponse(
            reply=reply,
            mode="local_context",
            action_label="Explore Job Matches",
            action_route="/jobs",
            note=fallback_reason,
        )

    if any(w in q for w in ("project", "github", "build", "portfolio")):
        reply = (
            f"Turn theory into proof for {target}: pick a curated project brief in Project Lab targeting "
            f"{top_missing[0] if top_missing else 'Backend REST APIs'} and submit your GitHub repository URL for rubric scoring."
        )
        return MentorChatResponse(
            reply=reply,
            mode="local_context",
            action_label="Open Project Lab",
            action_route="/projects",
            note=fallback_reason,
        )

    reply = (
        f"Namaste {first_name}! I am Sheru Bhai, your SkillSight AI Mentor. "
        f"Your current target is {target} with {len(req.current_skills)} tracked skills"
        + (f" and priority gaps in {', '.join(top_missing[:2])}." if top_missing else ".")
        + " Ask me about your resume, next roadmap milestone, projects, mock interviews, or matching jobs."
    )
    return MentorChatResponse(
        reply=reply,
        mode="local_context",
        action_label="Open Career Explorer",
        action_route="/careers",
        note=fallback_reason,
    )


async def generate_mentor_reply(req: MentorChatRequest) -> MentorChatResponse:
    """Use OpenAI-compatible LLM when configured and not in mock mode; otherwise explicit local fallback."""
    if not settings.is_live_llm:
        reason = (
            "Live LLM disabled (MOCK_MODE=true or LLM_API_KEY not configured); "
            "using SkillSight profile-grounded local mentor."
        )
        return _build_local_reply(req, fallback_reason=reason)

    system_prompt = (
        "You are Sheru Bhai, an encouraging, practical, concise AI career mentor inside SkillSight "
        "for college engineering students. Ground every answer in the student's actual target role, "
        "skills, skill gaps, resume summary, and interview summary provided. "
        "Never invent fake live job postings or claim capabilities SkillSight does not have. Keep replies to 2-4 crisp sentences."
    )
    context_summary = (
        f"Student: {req.student_name}\n"
        f"Target Role: {req.target_role}\n"
        f"Current Skills: {', '.join(req.current_skills)}\n"
        f"Matched Skills: {', '.join(req.matched_skills)}\n"
        f"Missing Skills / Gaps: {', '.join(req.missing_skills)}\n"
        f"Resume Summary: {req.resume_summary or 'N/A'}\n"
        f"Recent Interview Summary: {req.recent_interview_summary or 'N/A'}"
    )

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{settings.llm_base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                json={
                    "model": settings.llm_model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "system", "content": f"Student Context:\n{context_summary}"},
                        *[{"role": m.role, "content": m.content} for m in req.history[-6:]],
                        {"role": "user", "content": req.message},
                    ],
                },
            )
            if resp.status_code == 200:
                content = resp.json()["choices"][0]["message"]["content"].strip()
                if content:
                    return MentorChatResponse(
                        reply=content,
                        mode="live_llm",
                        action_label="Open Roadmap",
                        action_route="/roadmap",
                    )
            return _build_local_reply(
                req,
                fallback_reason=f"Live LLM returned HTTP {resp.status_code}; responded with local profile-grounded mentor.",
            )
    except Exception as exc:
        return _build_local_reply(
            req,
            fallback_reason=f"Live LLM request failed ({type(exc).__name__}); responded with local profile-grounded mentor.",
        )
