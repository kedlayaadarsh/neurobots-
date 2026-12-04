"""Dynamic real-time AI interview question, follow-up, and evaluation engine."""
from __future__ import annotations

import json
import uuid
import httpx

from ..core.config import settings
from ..models.schemas import (
    InterviewQuestionPayload,
    InterviewSetupRequest,
    InterviewStartResponse,
    InterviewTurnEvaluateRequest,
    InterviewTurnEvaluation,
)

QUESTION_POOL: dict[str, list[dict]] = {
    "Technical": [
        {
            "id": "tech-ds-1",
            "category": "Technical Knowledge",
            "difficulty": "Beginner",
            "prompt": "Compare arrays and hash maps for lookup and insertion. When would you choose one over the other?",
            "expected_concepts": ["o(1)", "o(n)", "index", "collision", "memory", "lookup"],
        },
        {
            "id": "tech-dbms-1",
            "category": "DBMS",
            "difficulty": "Intermediate",
            "prompt": "Explain ACID properties in relational databases and why indexing speeds up SELECT queries but slows down writes.",
            "expected_concepts": ["atomicity", "consistency", "isolation", "durability", "b-tree", "write"],
        },
        {
            "id": "tech-api-1",
            "category": "Technical Knowledge",
            "difficulty": "Intermediate",
            "prompt": "How do you design idempotent REST APIs and handle validation errors cleanly between frontend and backend?",
            "expected_concepts": ["status", "validation", "pydantic", "idempotent", "retry", "schema"],
        },
        {
            "id": "tech-scale-1",
            "category": "Problem Solving",
            "difficulty": "Advanced",
            "prompt": "Your query endpoint p95 latency spikes from 90ms to 3 seconds under load. Walk through your systematic diagnosis.",
            "expected_concepts": ["index", "n+1", "cache", "profiling", "connection", "explain"],
        },
    ],
    "Coding": [
        {
            "id": "code-twosum-1",
            "category": "DSA",
            "difficulty": "Beginner",
            "prompt": "Walk through how you would find two numbers in an unsorted array that sum to a target, including time and space complexity.",
            "expected_concepts": ["hash", "complement", "o(n)", "space", "loop", "edge"],
        },
        {
            "id": "code-sliding-1",
            "category": "DSA",
            "difficulty": "Intermediate",
            "prompt": "How does the sliding window technique optimize substring or subarray problems from quadratic to linear time?",
            "expected_concepts": ["pointer", "window", "o(n)", "shrink", "expand", "map"],
        },
        {
            "id": "code-graph-1",
            "category": "DSA",
            "difficulty": "Advanced",
            "prompt": "When solving shortest-path or dependency ordering problems, how do you decide between BFS, DFS, and topological sort?",
            "expected_concepts": ["queue", "cycle", "unweighted", "indegree", "stack", "o(v+e)"],
        },
    ],
    "Full-Stack": [
        {
            "id": "fs-state-1",
            "category": "Programming",
            "difficulty": "Intermediate",
            "prompt": "In React and TypeScript, how do you structure server state vs. local UI state to avoid redundant re-renders?",
            "expected_concepts": ["state", "context", "memo", "fetch", "derived", "loading"],
        },
        {
            "id": "fs-auth-1",
            "category": "Role-Specific",
            "difficulty": "Intermediate",
            "prompt": "Walk through how authentication tokens, CORS, and input validation protect a React + FastAPI application.",
            "expected_concepts": ["jwt", "httponly", "cors", "validation", "secret", "middleware"],
        },
        {
            "id": "fs-db-1",
            "category": "DBMS",
            "difficulty": "Advanced",
            "prompt": "How would you design pagination, filtering, and optimistic UI updates for a live job-matching feed?",
            "expected_concepts": ["cursor", "index", "debounce", "rollback", "cache", "query"],
        },
    ],
    "HR": [
        {
            "id": "hr-intro-1",
            "category": "HR",
            "difficulty": "Beginner",
            "prompt": "Tell me about your background, your proudest academic project, and why this role aligns with your next 12 months.",
            "expected_concepts": ["project", "learn", "team", "goal", "impact", "role"],
        },
        {
            "id": "hr-growth-1",
            "category": "HR",
            "difficulty": "Intermediate",
            "prompt": "Tell me about constructive feedback you received on a project or coursework and how you acted on it.",
            "expected_concepts": ["feedback", "action", "changed", "result", "learned", "team"],
        },
        {
            "id": "hr-priority-1",
            "category": "HR",
            "difficulty": "Intermediate",
            "prompt": "How do you balance exam deadlines, project deliverables, and interview preparation when multiple priorities collide?",
            "expected_concepts": ["prioritize", "schedule", "communicate", "deadline", "milestone", "outcome"],
        },
    ],
    "Behavioral": [
        {
            "id": "beh-bug-1",
            "category": "Behavioral",
            "difficulty": "Beginner",
            "prompt": "Describe a time a technical approach failed close to a deadline. What was the situation, your action, and the measurable result?",
            "expected_concepts": ["situation", "action", "result", "debug", "tested", "metric"],
        },
        {
            "id": "beh-conflict-1",
            "category": "Behavioral",
            "difficulty": "Intermediate",
            "prompt": "Tell me about a disagreement within a project team on architecture or scope and how you resolved it professionally.",
            "expected_concepts": ["tradeoff", "listened", "data", "compromise", "outcome", "team"],
        },
        {
            "id": "beh-ownership-1",
            "category": "Behavioral",
            "difficulty": "Advanced",
            "prompt": "Share an example where you took ownership beyond your assigned task to unblock teammates or improve reliability.",
            "expected_concepts": ["initiative", "documented", "unblocked", "impact", "metric", "collaborate"],
        },
    ],
}


def _unique_concepts(concepts: list[str]) -> list[str]:
    unique: list[str] = []
    seen: set[str] = set()
    for concept in concepts:
        label = concept.strip()
        key = label.casefold()
        if key and key not in seen:
            seen.add(key)
            unique.append(label)
    return unique


def build_personalized_first_question(setup: InterviewSetupRequest) -> InterviewStartResponse:
    session_id = f"int-{uuid.uuid4().hex[:10]}"
    company_note = f" focused on {setup.company_name}" if setup.company_name.strip() else ""
    greeting = (
        f"Hello {setup.student_name.split()[0]}, welcome to your {setup.duration_minutes}-minute "
        f"{setup.interview_type} interview for {setup.target_role}{company_note}. "
        "Please speak clearly at your natural pace; I will ask one question at a time and follow up based on your response."
    )

    if setup.interview_type == "Custom" and setup.custom_focus.strip():
        q = InterviewQuestionPayload(
            id="custom-open-1",
            prompt=f"Let's begin with your custom focus ({setup.custom_focus.strip()}). Walk through a concrete architecture or problem you solved in {setup.target_role} using {setup.programming_language}.",
            category="Role-Specific",
            difficulty=setup.difficulty,
            expected_concepts=["architecture", "tradeoff", "complexity", "testing", "example"],
        )
    elif setup.skill_gaps and setup.interview_type in ("Technical", "Full-Stack", "Coding"):
        gap = setup.skill_gaps[0]
        q = InterviewQuestionPayload(
            id=f"gap-open-{gap.lower().replace(' ', '-')[:12]}",
            prompt=(
                f"I see from your SkillSight profile that you are targeting {setup.target_role} "
                f"and currently building depth in {gap}. Using {setup.programming_language} or system design principles, "
                f"how do you approach {gap} in a real application?"
            ),
            category="Role-Specific",
            difficulty=setup.difficulty,
            expected_concepts=["example", "tradeoff", "performance", "validation", "structure"],
        )
    else:
        pool = QUESTION_POOL.get(setup.interview_type, QUESTION_POOL["Technical"])
        picked = next((item for item in pool if item["difficulty"] == setup.difficulty), pool[0])
        prompt = picked["prompt"]
        if setup.interview_type == "Coding":
            prompt = f"Using {setup.programming_language}, {prompt[0].lower()}{prompt[1:]}"
        q = InterviewQuestionPayload(
            id=picked["id"],
            prompt=prompt,
            category=picked["category"],
            difficulty=picked["difficulty"],
            expected_concepts=picked["expected_concepts"],
        )

    return InterviewStartResponse(
        session_id=session_id,
        mode="live_llm" if settings.is_live_llm else "mock_adaptive",
        opening_greeting=greeting,
        first_question=q,
    )


def _step_difficulty(current: str, score: int) -> str:
    order = ["Beginner", "Intermediate", "Advanced"]
    idx = order.index(current) if current in order else 1
    if score >= 82 and idx < 2:
        return order[idx + 1]
    if score < 60 and idx > 0:
        return order[idx - 1]
    return order[idx]


def _pick_dynamic_followup_or_next(
    setup: InterviewSetupRequest,
    current_q: InterviewQuestionPayload,
    answer_text: str,
    missing_concepts: list[str],
    score: int,
    asked_ids: list[str],
    next_diff: str,
) -> InterviewQuestionPayload:
    # 1. Contextual follow-up when answer is brief, missed key mechanisms, or hasn't already followed up
    if not current_q.is_follow_up and (score < 76 or missing_concepts):
        focus_concept = missing_concepts[0] if missing_concepts else "edge cases"
        snippet = " ".join(answer_text.strip().split()[:10])
        if setup.interview_type in ("HR", "Behavioral"):
            prompt = (
                f"Follow-up on what you shared (\"{snippet}...\"): "
                f"could you walk me through the specific action you personally took and the measurable outcome or {focus_concept}?"
            )
            concepts = ["action", "outcome", "metric", "learned", focus_concept]
        else:
            prompt = (
                f"Follow-up on your explanation (\"{snippet}...\"): "
                f"how does {focus_concept} impact correctness or time/space complexity here, and can you give a concrete example?"
            )
            concepts = [focus_concept, "complexity", "example", "edge", "tradeoff"]

        # A missing first concept can also appear in the fixed follow-up rubric.
        # Keep evidence concepts unique so feedback and coverage scores are fair.
        concepts = _unique_concepts(concepts)

        return InterviewQuestionPayload(
            id=f"followup-{current_q.id}-{len(asked_ids)}",
            prompt=prompt,
            category=current_q.category,
            difficulty=next_diff,  # type: ignore[arg-type]
            expected_concepts=concepts,
            is_follow_up=True,
        )

    # 2. Next unasked question across matching pool or broader pools
    pool = QUESTION_POOL.get(setup.interview_type, QUESTION_POOL["Technical"])
    combined = pool + QUESTION_POOL["Technical"] + QUESTION_POOL["Behavioral"]
    unasked = [q for q in combined if q["id"] not in asked_ids]
    if unasked:
        diff_match = next((q for q in unasked if q["difficulty"] == next_diff), unasked[0])
        prompt = diff_match["prompt"]
        if setup.interview_type == "Coding":
            prompt = f"In {setup.programming_language}, {prompt[0].lower()}{prompt[1:]}"
        return InterviewQuestionPayload(
            id=diff_match["id"],
            prompt=prompt,
            category=diff_match["category"],
            difficulty=next_diff,  # type: ignore[arg-type]
            expected_concepts=diff_match["expected_concepts"],
            is_follow_up=False,
        )

    # 3. Personalized project deep-dive if pool exhausted
    return InterviewQuestionPayload(
        id=f"proj-deep-{len(asked_ids)}",
        prompt=f"For {setup.target_role}, tell me about the toughest architectural tradeoff you made in one of your college or portfolio projects.",
        category="Project Explanation",
        difficulty=next_diff,  # type: ignore[arg-type]
        expected_concepts=["tradeoff", "database", "api", "testing", "outcome"],
        is_follow_up=False,
    )


async def evaluate_turn_and_generate_next(
    req: InterviewTurnEvaluateRequest,
) -> InterviewTurnEvaluation:
    lower = req.answer_text.lower()
    words = [w for w in req.answer_text.strip().split() if w]
    word_count = len(words)

    expected_concepts = _unique_concepts(req.current_question.expected_concepts)
    matched = [c for c in expected_concepts if c.lower() in lower]
    missing = [c for c in expected_concepts if c.lower() not in lower]

    coverage = len(matched) / max(1, min(4, len(expected_concepts)))
    length_factor = 1.0 if word_count >= 30 else 0.85 if word_count >= 16 else 0.55

    relevance = min(96, round(56 + coverage * 36 * length_factor))
    correctness = min(96, round(54 + coverage * 38 * length_factor))
    clarity = min(95, round(60 + (24 if word_count >= 22 else 12) + (6 if "." in req.answer_text else 0)))
    structure = min(94, round(55 + (22 if word_count >= 25 else 10) + (12 if len(matched) >= 2 else 4)))
    problem_solving = min(95, round(56 + coverage * 34 + (6 if "example" in lower or "because" in lower else 0)))
    has_complexity = any(tok in lower for tok in ("o(", "time", "space", "latency", "scale", "index"))
    complexity_score = 84 if has_complexity else 58

    overall = round(relevance * 0.28 + correctness * 0.28 + clarity * 0.22 + structure * 0.22)
    next_diff = _step_difficulty(req.current_question.difficulty, overall)

    feedback: list[str] = []
    if matched:
        feedback.append(f"Covered key concept(s): {', '.join(matched[:3])}.")
    else:
        feedback.append("Answer remained high-level; include specific mechanisms or concrete steps.")

    if req.setup.interview_type in ("HR", "Behavioral"):
        feedback.append(
            "Good structured narrative with clear context."
            if word_count >= 25
            else "Expand with concrete Situation, Action, and measurable Result."
        )
    else:
        feedback.append(
            "Explicitly addressed complexity/performance tradeoffs."
            if has_complexity
            else "Mention time/space complexity or runtime tradeoffs to strengthen technical depth."
        )

    if missing:
        feedback.append(f"Missing concept(s): {', '.join(missing[:2])}.")

    suggestion = (
        f"Strengthen your answer by explicitly addressing {', '.join(missing[:2])} with a brief practical example."
        if missing
        else "Strong explanation — keep anchoring claims with concrete metrics or complexity bounds."
    )

    asked = list(set(req.asked_question_ids + [req.current_question.id]))
    next_q = _pick_dynamic_followup_or_next(
        req.setup,
        req.current_question,
        req.answer_text,
        missing,
        overall,
        asked,
        next_diff,
    )
    mode: str = "mock_adaptive"

    # Optional Live LLM structured refinement when LLM_API_KEY is configured
    if settings.is_live_llm:
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    f"{settings.llm_base_url.rstrip('/')}/chat/completions",
                    headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                    json={
                        "model": settings.llm_model,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {
                                "role": "system",
                                "content": (
                                    "You are a professional technical/HR interviewer. Return JSON with keys: "
                                    "feedback_bullets (list of 3 short strings), suggested_improvement (string), "
                                    "followup_question (string)."
                                ),
                            },
                            {
                                "role": "user",
                                "content": json.dumps(
                                    {
                                        "role": req.setup.target_role,
                                        "type": req.setup.interview_type,
                                        "question": req.current_question.prompt,
                                        "answer": req.answer_text,
                                    }
                                ),
                            },
                        ],
                    },
                )
                if resp.status_code == 200:
                    parsed = json.loads(resp.json()["choices"][0]["message"]["content"])
                    if isinstance(parsed.get("feedback_bullets"), list) and parsed["feedback_bullets"]:
                        feedback = [str(b) for b in parsed["feedback_bullets"][:3]]
                    if isinstance(parsed.get("suggested_improvement"), str) and parsed["suggested_improvement"]:
                        suggestion = parsed["suggested_improvement"]
                    if isinstance(parsed.get("followup_question"), str) and parsed["followup_question"]:
                        next_q = InterviewQuestionPayload(
                            id=f"llm-next-{len(asked)}",
                            prompt=parsed["followup_question"],
                            category=req.current_question.category,
                            difficulty=next_diff,  # type: ignore[arg-type]
                            expected_concepts=missing or ["example", "tradeoff", "clarity"],
                            is_follow_up=True,
                        )
                    mode = "live_llm"
        except Exception:
            mode = "mock_adaptive"

    return InterviewTurnEvaluation(
        overall_turn_score=overall,
        relevance_score=relevance,
        correctness_score=correctness,
        clarity_score=clarity,
        structure_score=structure,
        problem_solving_score=problem_solving,
        complexity_score=complexity_score,
        missing_concepts=missing[:3],
        feedback_bullets=feedback,
        suggested_improvement=suggestion,
        next_difficulty=next_diff,  # type: ignore[arg-type]
        next_question=next_q,
        mode=mode,  # type: ignore[arg-type]
    )
