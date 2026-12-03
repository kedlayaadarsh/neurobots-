"""SQLAlchemy persistence layer supporting PostgreSQL/Supabase and local SQLite."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from ..core.config import settings

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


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


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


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
