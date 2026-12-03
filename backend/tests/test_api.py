"""Pytest suite for SkillSight FastAPI backend, resume extraction, planner, jobs, and MCP tools."""
from __future__ import annotations

import io
import sys
from pathlib import Path

from docx import Document
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from mcp_server.server import TOOL_REGISTRY  # noqa: E402

client = TestClient(app)


def test_system_status_explicit_mock_mode() -> None:
    res = client.get("/api/system/status")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "mock_mode" in body
    assert body["live_llm_enabled"] is False


def test_reverse_career_planner() -> None:
    res = client.post(
        "/api/planner/reverse-plan",
        json={
            "student_name": "Alex Johnson",
            "target_role": "Software Development Engineer",
            "current_skills": ["Python", "Java basics", "HTML", "CSS", "SQL"],
            "deadline_months": 12,
            "daily_study_hours": 2.0,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "mock"
    assert len(data["schedule"]) == 6
    assert "Months 1–2" in data["schedule"][0]["period"]
    assert "Data Structures & Algorithms" in data["missing_skills"]


def test_docx_resume_extraction() -> None:
    doc = Document()
    doc.add_paragraph("Alex Johnson | alex.johnson@university.edu")
    doc.add_paragraph("Skills: Python, SQL, React, FastAPI, Git")
    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)

    res = client.post(
        "/api/resume/analyze",
        files={"file": ("alex.docx", buf.read(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["extractor_used"] == "python_docx"
    assert "Python" in data["extracted_skills"]
    assert "SQL" in data["extracted_skills"]


def test_resources_projects_and_jobs_matching() -> None:
    r_res = client.get("/api/resources", params={"skills": "DBMS & SQL"})
    assert r_res.status_code == 200
    assert len(r_res.json()) >= 1

    p_res = client.post(
        "/api/projects/evaluate",
        json={
            "project_id": "proj-job-rec",
            "project_title": "AI-Powered Job Recommendation System",
            "github_url": "https://github.com/alexjohnson/job-rec",
            "description": "Built a FastAPI and scikit-learn job matching service using PostgreSQL and React UI.",
            "documentation_summary": "Includes architecture overview, database setup, and local API runbook.",
        },
    )
    assert p_res.status_code == 200
    assert p_res.json()["overall_score"] >= 70

    j_res = client.get("/api/jobs/matches", params={"skills": "Python,HTML,CSS,SQL"})
    assert j_res.status_code == 200
    jobs = j_res.json()
    assert len(jobs) >= 4
    assert "explainable_reasons" in jobs[0]


def test_student_progress_persistence_and_mcp_registry() -> None:
    put_res = client.put("/api/students/alex-johnson/progress", json={"completed_milestones": 4})
    assert put_res.status_code == 200

    get_res = client.get("/api/students/alex-johnson/progress")
    assert get_res.status_code == 200
    assert get_res.json()["data"]["completed_milestones"] == 4

    assert "analyze_career_goal" in TOOL_REGISTRY
    mcp_out = TOOL_REGISTRY["analyze_career_goal"](deadline_months=12)
    assert len(mcp_out["schedule"]) == 6


def test_realtime_interview_dynamic_turn_and_session_persistence() -> None:
    start_res = client.post(
        "/api/interview/start",
        json={
            "student_id": "alex-johnson",
            "student_name": "Alex Johnson",
            "interview_type": "Coding",
            "target_role": "Software Development Engineer",
            "experience_level": "Student / Intern",
            "duration_minutes": 30,
            "difficulty": "Beginner",
            "programming_language": "Python",
            "company_name": "Google",
            "student_skills": ["Python", "SQL"],
            "skill_gaps": ["Data Structures & Algorithms"],
        },
    )
    assert start_res.status_code == 200
    started = start_res.json()
    q1 = started["first_question"]
    assert started["session_id"].startswith("int-")

    turn_res = client.post(
        "/api/interview/turn",
        json={
            "session_id": started["session_id"],
            "setup": {
                "student_id": "alex-johnson",
                "student_name": "Alex Johnson",
                "interview_type": "Coding",
                "target_role": "Software Development Engineer",
                "difficulty": "Beginner",
                "programming_language": "Python",
            },
            "current_question": q1,
            "answer_text": "I would use a hash map to look up complements in one loop.",
            "duration_seconds": 28,
            "asked_question_ids": [q1["id"]],
            "previous_scores": [],
        },
    )
    assert turn_res.status_code == 200
    ev = turn_res.json()
    assert ev["next_question"]["id"] != q1["id"]
    assert ev["next_question"]["is_follow_up"] is True
    assert len(ev["feedback_bullets"]) >= 2

    save_res = client.post(
        "/api/interview/sessions",
        json={
            "session_id": started["session_id"],
            "student_id": "alex-johnson",
            "report": {"overallScore": ev["overall_turn_score"]},
            "focus_events": [
                {
                    "timestamp": "2026-12-03T23:15:00Z",
                    "event_type": "hidden",
                    "detail": "Interview tab became hidden",
                }
            ],
        },
    )
    assert save_res.status_code == 200

    list_res = client.get("/api/interview/sessions/alex-johnson")
    assert list_res.status_code == 200
    assert len(list_res.json()["sessions"]) >= 1

