"""Unified persistence helpers and idempotent catalog seeding on top of app.core.database."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Integer, String, Text

from app.core.database import Base, SessionLocal, engine


class StudentProgressRecord(Base):
    __tablename__ = "student_progress"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(120), unique=True, index=True, nullable=False)
    profile_json = Column(Text, nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class ProjectSubmissionRecord(Base):
    __tablename__ = "project_submissions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(120), index=True, nullable=False)
    project_id = Column(String(120), nullable=False)
    github_url = Column(String(500), nullable=False)
    evaluation_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class InterviewSessionRecord(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(120), unique=True, index=True, nullable=False)
    student_id = Column(String(120), index=True, nullable=False)
    report_json = Column(Text, nullable=False)
    focus_events_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


def _import_all_models() -> None:
    # Ensure both core relational tables and SkillSight activity tables register on Base.metadata.
    from app.models import document, industry, profile, roadmap, role, role_skill, skill, user_skill  # noqa: F401


def seed_initial_catalog() -> None:
    """Idempotently seed baseline career roles, skills, requirements, and demo student if empty."""
    from app.models.profile import Profile
    from app.models.role import CareerRole
    from app.models.role_skill import RoleSkill
    from app.models.skill import Skill
    from app.models.user_skill import UserSkill

    with SessionLocal() as db:
        if db.query(CareerRole).count() == 0 and db.query(Skill).count() == 0:
            skill_defs = [
                ("Python", "Programming"),
                ("Java", "Programming"),
                ("JavaScript", "Frontend"),
                ("TypeScript", "Frontend"),
                ("SQL", "Database"),
                ("Data Structures and Algorithms", "CS Core"),
                ("Machine Learning", "AI & ML"),
                ("Deep Learning", "AI & ML"),
                ("Statistics & Linear Algebra", "Math & Data"),
                ("React & Frontend", "Frontend"),
                ("Backend REST APIs", "Backend"),
                ("Docker", "DevOps"),
                ("Git", "Tooling"),
                ("Operating Systems", "CS Core"),
                ("Data Visualization", "Analytics"),
                ("Cloud Computing", "Cloud"),
                ("Cybersecurity Fundamentals", "Security"),
                ("Communication", "Soft Skill"),
                ("Problem Solving", "Soft Skill"),
            ]
            skills_by_name: dict[str, Skill] = {}
            for name, category in skill_defs:
                sk = Skill(id=uuid.uuid4(), name=name, category=category)
                db.add(sk)
                skills_by_name[name] = sk
            db.flush()

            roles_defs = [
                (
                    "AI/ML Engineer",
                    "Designs, trains, evaluates, and deploys machine learning and deep learning models into scalable production systems.",
                    [
                        ("Python", 85, 5),
                        ("Machine Learning", 85, 5),
                        ("Deep Learning", 75, 4),
                        ("SQL", 70, 4),
                        ("Statistics & Linear Algebra", 75, 4),
                        ("Backend REST APIs", 70, 4),
                        ("Docker", 65, 3),
                        ("Problem Solving", 85, 5),
                    ],
                ),
                (
                    "Software Development Engineer",
                    "Builds reliable full-stack systems, algorithms, APIs, and scalable backend services.",
                    [
                        ("Python", 80, 5),
                        ("Java", 75, 4),
                        ("Data Structures and Algorithms", 85, 5),
                        ("SQL", 75, 4),
                        ("React & Frontend", 75, 4),
                        ("Backend REST APIs", 80, 5),
                        ("Operating Systems", 70, 3),
                        ("Git", 75, 4),
                        ("Problem Solving", 85, 5),
                    ],
                ),
                (
                    "Data Scientist",
                    "Turns ambiguous business and product questions into rigorous statistical models, experiments, and predictive insights.",
                    [
                        ("Python", 80, 5),
                        ("SQL", 85, 5),
                        ("Machine Learning", 75, 4),
                        ("Statistics & Linear Algebra", 85, 5),
                        ("Data Visualization", 75, 4),
                        ("Communication", 85, 5),
                    ],
                ),
                (
                    "Data Analyst",
                    "Transforms structured operational datasets into clear KPIs, diagnostic dashboards, and actionable business insights.",
                    [
                        ("SQL", 85, 5),
                        ("Python", 65, 4),
                        ("Data Visualization", 85, 5),
                        ("Statistics & Linear Algebra", 65, 3),
                        ("Communication", 85, 5),
                    ],
                ),
                (
                    "Cloud Engineer",
                    "Architects and automates resilient cloud infrastructure, containers, CI/CD pipelines, and observability.",
                    [
                        ("Cloud Computing", 85, 5),
                        ("Docker", 85, 5),
                        ("Python", 70, 4),
                        ("Operating Systems", 80, 4),
                        ("Git", 75, 4),
                        ("Backend REST APIs", 70, 3),
                    ],
                ),
            ]

            for role_name, desc, reqs in roles_defs:
                role = CareerRole(id=uuid.uuid4(), name=role_name, description=desc)
                db.add(role)
                db.flush()
                for sk_name, req_lvl, imp in reqs:
                    sk_obj = skills_by_name.get(sk_name)
                    if sk_obj:
                        db.add(
                            RoleSkill(
                                id=uuid.uuid4(),
                                role_id=role.id,
                                skill_id=sk_obj.id,
                                required_level=req_lvl,
                                importance=imp,
                            )
                        )

            # Seed default demo profile Alex Johnson if no profiles exist
            if db.query(Profile).count() == 0:
                alex = Profile(
                    id=uuid.uuid4(),
                    name="Alex Johnson",
                    email="alex.johnson@university.edu",
                    degree="B.Tech Computer Science Engineering",
                    branch="Artificial Intelligence & Data Systems",
                    graduation_year=2027,
                    target_role="AI/ML Engineer",
                )
                db.add(alex)
                db.flush()
                initial_skills = {
                    "Python": 84,
                    "SQL": 76,
                    "JavaScript": 72,
                    "Machine Learning": 68,
                    "Statistics & Linear Algebra": 61,
                    "Deep Learning": 42,
                    "TypeScript": 58,
                    "Communication": 78,
                    "Problem Solving": 81,
                }
                for sk_name, prof in initial_skills.items():
                    sk_obj = skills_by_name.get(sk_name)
                    if sk_obj:
                        db.add(
                            UserSkill(
                                id=uuid.uuid4(),
                                profile_id=alex.id,
                                skill_id=sk_obj.id,
                                proficiency=prof,
                            )
                        )

            db.commit()


_db_initialized = False


def init_db(force: bool = False) -> None:
    global _db_initialized
    if _db_initialized and not force:
        return
    _import_all_models()
    Base.metadata.create_all(bind=engine)
    seed_initial_catalog()
    _db_initialized = True


def save_student_progress(student_id: str, payload: dict) -> None:
    with SessionLocal() as db:
        row = db.query(StudentProgressRecord).filter_by(student_id=student_id).first()
        serialized = json.dumps(payload)
        if row:
            row.profile_json = serialized
            row.updated_at = datetime.now(timezone.utc)
        else:
            db.add(StudentProgressRecord(student_id=student_id, profile_json=serialized))
        db.commit()


def load_student_progress(student_id: str) -> dict | None:
    with SessionLocal() as db:
        row = db.query(StudentProgressRecord).filter_by(student_id=student_id).first()
        if not row:
            return None
        return json.loads(row.profile_json)


def save_project_submission(
    student_id: str, project_id: str, github_url: str, evaluation: dict
) -> None:
    with SessionLocal() as db:
        db.add(
            ProjectSubmissionRecord(
                student_id=student_id,
                project_id=project_id,
                github_url=github_url,
                evaluation_json=json.dumps(evaluation),
            )
        )
        db.commit()


def list_project_submissions(student_id: str) -> list[dict]:
    with SessionLocal() as db:
        rows = (
            db.query(ProjectSubmissionRecord)
            .filter_by(student_id=student_id)
            .order_by(ProjectSubmissionRecord.id.desc())
            .limit(20)
            .all()
        )
        return [
            {
                "id": r.id,
                "project_id": r.project_id,
                "github_url": r.github_url,
                "evaluation": json.loads(r.evaluation_json),
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]


def save_interview_session(
    session_id: str, student_id: str, report: dict, focus_events: list[dict]
) -> None:
    with SessionLocal() as db:
        row = db.query(InterviewSessionRecord).filter_by(session_id=session_id).first()
        if row:
            row.report_json = json.dumps(report)
            row.focus_events_json = json.dumps(focus_events)
        else:
            db.add(
                InterviewSessionRecord(
                    session_id=session_id,
                    student_id=student_id,
                    report_json=json.dumps(report),
                    focus_events_json=json.dumps(focus_events),
                )
            )
        db.commit()


def list_interview_sessions(student_id: str) -> list[dict]:
    with SessionLocal() as db:
        rows = (
            db.query(InterviewSessionRecord)
            .filter_by(student_id=student_id)
            .order_by(InterviewSessionRecord.id.desc())
            .limit(10)
            .all()
        )
        return [
            {
                "session_id": r.session_id,
                "report": json.loads(r.report_json),
                "focus_events": json.loads(r.focus_events_json),
            }
            for r in rows
        ]
