"""Evidence-bound scoring and verification for completed mock interviews."""
from __future__ import annotations

import json
from typing import Any

import httpx

from ..core.config import settings


def _valid_report(value: Any) -> bool:
    if not isinstance(value, dict) or not isinstance(value.get("scores"), dict):
        return False
    score_keys = (
        "overall", "technical_knowledge", "answer_relevance",
        "communication_clarity", "answer_structure",
    )
    if any(not isinstance(value["scores"].get(key), int) or not 0 <= value["scores"][key] <= 100 for key in score_keys):
        return False
    for group, required in (("strengths", ("question", "evidence", "reason", "score")),
                            ("weaknesses", ("question", "evidence", "issue", "action", "score"))):
        if not isinstance(value.get(group), list):
            return False
        for item in value[group]:
            if not isinstance(item, dict) or any(not isinstance(item.get(key), str) for key in required[:-1]):
                return False
            if not isinstance(item.get("score"), int) or not 0 <= item["score"] <= 100:
                return False
    return isinstance(value.get("improvements"), list) and all(isinstance(item, str) for item in value["improvements"])


async def _complete(messages: list[dict[str, str]], temperature: float) -> dict[str, Any]:
    url = f"{settings.llm_base_url.rstrip('/')}/chat/completions"
    async with httpx.AsyncClient(timeout=httpx.Timeout(35.0, connect=8.0)) as client:
        response = await client.post(
            url,
            headers={"Authorization": f"Bearer {settings.llm_api_key}"},
            json={
                "model": settings.llm_model,
                "messages": messages,
                "response_format": {"type": "json_object"},
                "temperature": temperature,
            },
        )
        response.raise_for_status()
    content = response.json()["choices"][0]["message"]["content"]
    result = json.loads(content or "{}")
    if not isinstance(result, dict):
        raise ValueError("Model returned invalid JSON")
    return result


async def analyze_interview_report(setup: dict[str, Any], report: dict[str, Any]) -> dict[str, Any]:
    turns = report.get("turns") if isinstance(report, dict) else None
    if not isinstance(turns, list) or not turns:
        return {
            "available": False,
            "notice": "Complete at least one answer before requesting report analysis.",
        }
    if not settings.is_live_llm:
        return {
            "available": False,
            "notice": "AI report analysis is disabled. Add LLM_API_KEY or OPENAI_API_KEY and set MOCK_MODE=false to enable it.",
        }

    evidence_text = "\n".join(
        f"Question: {turn.get('questionPrompt', '')}\nAnswer: {turn.get('answerText', '')}"
        for turn in turns if isinstance(turn, dict)
    )
    context = json.dumps({
        "candidate_setup": setup,
        "transcript_turns": turns,
        "existing_report": {
            "scores": {
                "overall": report.get("overallScore"),
                "technical_knowledge": report.get("technicalKnowledgeScore"),
                "answer_relevance": report.get("answerRelevanceScore"),
                "communication_clarity": report.get("communicationClarityScore"),
                "answer_structure": report.get("answerStructureScore"),
            },
            "suggested_improvements": report.get("suggestedImprovements", []),
        },
    }, ensure_ascii=False)
    scoring_prompt = (
        "Score this mock interview using only the supplied questions and candidate answers. "
        "Return JSON with scores (overall, technical_knowledge, answer_relevance, "
        "communication_clarity, answer_structure; each integer 0–100), strengths (at most 2 "
        "objects with question, exact evidence quote, reason, score), weaknesses (at most 3 "
        "objects with question, exact evidence quote, issue, action, score), and improvements "
        "(at most 3 short strings). Do not infer vocal confidence or pace from text. Every "
        "strength or weakness must cite an exact, short quote from a candidate answer. Be fair "
        "to the stated experience level."
    )
    try:
        draft = await _complete([
            {"role": "system", "content": scoring_prompt},
            {"role": "user", "content": context},
        ], temperature=0.2)
        if not _valid_report(draft):
            raise ValueError("Scoring model returned an invalid report shape")
        audit = await _complete([
            {"role": "system", "content": (
                "You are an independent report auditor. Check the draft only against the supplied "
                "interview transcript. Return JSON with approved (boolean), issues_found (array of "
                "strings), and corrected_report (same shape as the draft). Reject invented or "
                "inaccurate quotes, unsupported criticism, and claims about speech delivery when "
                "only text is available. If changes are needed, correct them and keep all evidence "
                "quotes exact."
            )},
            {"role": "user", "content": json.dumps({"draft": draft, "transcript": turns}, ensure_ascii=False)},
        ], temperature=0.0)
        if not isinstance(audit.get("issues_found"), list) or not isinstance(audit.get("approved"), bool):
            raise ValueError("Auditor returned an invalid review shape")
        approved = audit["approved"]
        corrected = audit.get("corrected_report")
        final_report = draft if approved else corrected
        if not _valid_report(final_report):
            raise ValueError("Auditor returned an invalid corrected report")

        # A second, deterministic check catches quotes the model auditor may miss.
        transcript_lower = evidence_text.casefold()
        quote_issues = []
        for item in final_report.get("strengths", []) + final_report.get("weaknesses", []):
            quote = item.get("evidence", "").strip()
            if not quote or quote.casefold() not in transcript_lower:
                quote_issues.append("A report evidence quote is missing or could not be found exactly in the transcript.")
        if quote_issues:
            approved = False
            final_report = draft
        issues = [str(issue)[:400] for issue in audit["issues_found"] if isinstance(issue, str)]
        issues.extend(quote_issues)
        if not approved and not issues:
            issues.append("The AI auditor did not approve the report.")
        return {
            "available": True,
            "approved": approved and not issues,
            "issues_found": issues[:5],
            "report": final_report,
        }
    except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError, json.JSONDecodeError):
        return {
            "available": False,
            "notice": "The AI report could not be scored and verified. The transcript-based fallback report is still available.",
        }
