from uuid import UUID

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.profile import Profile
from app.models.roadmap import Roadmap
from app.models.role import CareerRole
from app.models.role_skill import RoleSkill
from app.models.skill import Skill
from app.models.user_skill import UserSkill
from app.schemas.roadmap import (
    RoadmapDetailResponse,
    RoadmapProgressSummary,
    RoadmapTaskCompleteRequest,
    RoadmapTaskDetailResponse,
    RoadmapTaskListResponse,
    RoadmapTaskMutationResponse,
    RoadmapTaskUpdate,
    StudentRoadmapProgressOverview,
    StudentRoadmapsListResponse,
    TaskStatus,
)
from app.services.roadmap_generator import generate_roadmap
from app.services.roadmap_progress import (
    build_roadmap_summary_item,
    calculate_roadmap_progress,
    calculate_student_progress_overview,
    extract_tasks,
    get_task_by_id,
    normalize_plan,
    update_roadmap_task_status,
)

router = APIRouter(
    prefix="/api/roadmaps",
    tags=["Personalized Roadmaps"],
)


def _get_profile_or_404(db: Session, profile_id: UUID) -> Profile:
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return profile


def _get_roadmap_or_404(db: Session, roadmap_id: UUID) -> Roadmap:
    roadmap = db.query(Roadmap).filter(Roadmap.id == roadmap_id).first()
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    return roadmap


@router.post("/generate/{profile_id}/{role_id}")
def create_roadmap(
    profile_id: UUID,
    role_id: UUID,
    db: Session = Depends(get_db),
):
    profile = _get_profile_or_404(db, profile_id)

    role = db.query(CareerRole).filter(CareerRole.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Career role not found")

    requirements = (
        db.query(RoleSkill, Skill)
        .join(Skill, RoleSkill.skill_id == Skill.id)
        .filter(RoleSkill.role_id == role_id)
        .all()
    )
    if not requirements:
        raise HTTPException(
            status_code=404,
            detail="No skill requirements found for this role",
        )

    student_skills = (
        db.query(UserSkill).filter(UserSkill.profile_id == profile_id).all()
    )
    proficiency_map = {item.skill_id: item.proficiency for item in student_skills}

    skill_analysis = []
    for requirement, skill in requirements:
        current = proficiency_map.get(skill.id, 0)
        required = requirement.required_level
        skill_analysis.append(
            {
                "skill": skill.name,
                "current_level": current,
                "required_level": required,
                "gap": max(required - current, 0),
                "importance": requirement.importance,
            }
        )

    plan = generate_roadmap(skill_analysis)
    total_tasks = sum(len(step.get("tasks", [])) for step in plan)

    roadmap = Roadmap(
        profile_id=profile_id,
        role_id=role_id,
        title=f"{role.name} Career Roadmap",
        plan=plan,
        status="active",
    )

    db.add(roadmap)
    db.commit()
    db.refresh(roadmap)

    return {
        "message": "Personalized roadmap generated successfully",
        "roadmap_id": str(roadmap.id),
        "student": profile.name,
        "target_role": role.name,
        "total_steps": len(plan),
        "total_tasks": total_tasks,
        "roadmap": plan,
    }


@router.get("/profile/{profile_id}", response_model=StudentRoadmapsListResponse)
def list_student_roadmaps(
    profile_id: UUID,
    status: str | None = Query(default=None, description="Filter by roadmap status"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    profile = _get_profile_or_404(db, profile_id)

    query = db.query(Roadmap).filter(Roadmap.profile_id == profile_id)
    if status is not None:
        query = query.filter(Roadmap.status == status)

    total = query.count()
    roadmaps = (
        query.order_by(Roadmap.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return {
        "profile_id": profile.id,
        "student": profile.name,
        "total": total,
        "limit": limit,
        "offset": offset,
        "roadmaps": [build_roadmap_summary_item(r) for r in roadmaps],
    }


@router.get(
    "/profile/{profile_id}/progress",
    response_model=StudentRoadmapProgressOverview,
)
def get_student_roadmap_progress(
    profile_id: UUID,
    db: Session = Depends(get_db),
):
    profile = _get_profile_or_404(db, profile_id)
    roadmaps = (
        db.query(Roadmap)
        .filter(Roadmap.profile_id == profile_id)
        .order_by(Roadmap.created_at.desc())
        .all()
    )
    return calculate_student_progress_overview(profile, roadmaps)


@router.get("/{roadmap_id}", response_model=RoadmapDetailResponse)
def get_roadmap(
    roadmap_id: UUID,
    db: Session = Depends(get_db),
):
    roadmap = _get_roadmap_or_404(db, roadmap_id)
    normalized_plan, _ = normalize_plan(roadmap.plan, roadmap_id=roadmap.id)
    progress = calculate_roadmap_progress(roadmap)

    return {
        "roadmap_id": roadmap.id,
        "profile_id": roadmap.profile_id,
        "role_id": roadmap.role_id,
        "title": roadmap.title,
        "plan": normalized_plan,
        "status": roadmap.status or "active",
        "created_at": roadmap.created_at,
        "progress_summary": progress,
    }


@router.get("/{roadmap_id}/progress", response_model=RoadmapProgressSummary)
def get_roadmap_progress(
    roadmap_id: UUID,
    db: Session = Depends(get_db),
):
    roadmap = _get_roadmap_or_404(db, roadmap_id)
    return calculate_roadmap_progress(roadmap)


@router.get("/{roadmap_id}/tasks", response_model=RoadmapTaskListResponse)
def list_roadmap_tasks(
    roadmap_id: UUID,
    status: TaskStatus | None = Query(default=None, description="Filter tasks by status"),
    skill: str | None = Query(default=None, description="Filter tasks by skill name"),
    step: int | None = Query(default=None, ge=1, description="Filter tasks by step number"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    roadmap = _get_roadmap_or_404(db, roadmap_id)
    tasks = extract_tasks(roadmap.plan, roadmap_id=roadmap.id)

    if status is not None:
        tasks = [t for t in tasks if t["status"] == status]
    if skill is not None:
        skill_lower = skill.strip().lower()
        tasks = [t for t in tasks if t["skill"].lower() == skill_lower]
    if step is not None:
        tasks = [t for t in tasks if t["step"] == step]

    total = len(tasks)
    paginated = tasks[offset : offset + limit]

    return {
        "roadmap_id": roadmap.id,
        "total": total,
        "limit": limit,
        "offset": offset,
        "tasks": paginated,
    }


@router.get("/{roadmap_id}/tasks/{task_id}", response_model=RoadmapTaskDetailResponse)
def get_roadmap_task(
    roadmap_id: UUID,
    task_id: UUID,
    db: Session = Depends(get_db),
):
    roadmap = _get_roadmap_or_404(db, roadmap_id)
    task = get_task_by_id(roadmap.plan, task_id=task_id, roadmap_id=roadmap.id)
    if not task:
        raise HTTPException(status_code=404, detail="Roadmap task not found")

    return {
        "roadmap_id": roadmap.id,
        "task": task,
    }


@router.patch("/{roadmap_id}/tasks/{task_id}", response_model=RoadmapTaskMutationResponse)
def update_roadmap_task(
    roadmap_id: UUID,
    task_id: UUID,
    payload: RoadmapTaskUpdate,
    db: Session = Depends(get_db),
):
    roadmap = _get_roadmap_or_404(db, roadmap_id)

    try:
        updated_task, progress = update_roadmap_task_status(
            db=db,
            roadmap=roadmap,
            task_id=task_id,
            new_status=payload.status,
            notes=payload.notes,
        )
    except LookupError:
        raise HTTPException(status_code=404, detail="Roadmap task not found")

    return {
        "message": f"Task status updated to {payload.status}",
        "roadmap_id": roadmap.id,
        "roadmap_status": roadmap.status or "active",
        "completion_percentage": progress["completion_percentage"],
        "task": updated_task,
    }


@router.post(
    "/{roadmap_id}/tasks/{task_id}/complete",
    response_model=RoadmapTaskMutationResponse,
)
def complete_roadmap_task(
    roadmap_id: UUID,
    task_id: UUID,
    payload: RoadmapTaskCompleteRequest | None = Body(default=None),
    db: Session = Depends(get_db),
):
    roadmap = _get_roadmap_or_404(db, roadmap_id)
    notes = payload.notes if payload is not None else None

    try:
        updated_task, progress = update_roadmap_task_status(
            db=db,
            roadmap=roadmap,
            task_id=task_id,
            new_status="completed",
            notes=notes,
        )
    except LookupError:
        raise HTTPException(status_code=404, detail="Roadmap task not found")

    return {
        "message": "Task marked as completed",
        "roadmap_id": roadmap.id,
        "roadmap_status": roadmap.status or "active",
        "completion_percentage": progress["completion_percentage"],
        "task": updated_task,
    }
