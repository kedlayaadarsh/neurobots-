
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db

from app.models.profile import Profile
from app.models.role import CareerRole
from app.models.skill import Skill
from app.models.user_skill import UserSkill
from app.models.role_skill import RoleSkill
from app.models.roadmap import Roadmap

from app.services.roadmap_generator import generate_roadmap


router = APIRouter(
    prefix="/api/roadmaps",
    tags=["Personalized Roadmaps"]
)


@router.post("/generate/{profile_id}/{role_id}")
def create_roadmap(
    profile_id: UUID,
    role_id: UUID,
    db: Session = Depends(get_db)
):

    profile = db.query(Profile).filter(
        Profile.id == profile_id
    ).first()

    if not profile:
        raise HTTPException(404, "Student profile not found")

    role = db.query(CareerRole).filter(
        CareerRole.id == role_id
    ).first()

    if not role:
        raise HTTPException(404, "Career role not found")

    requirements = (
        db.query(RoleSkill, Skill)
        .join(Skill, RoleSkill.skill_id == Skill.id)
        .filter(RoleSkill.role_id == role_id)
        .all()
    )

    if not requirements:
        raise HTTPException(
            404,
            "No skill requirements found for this role"
        )

    student_skills = db.query(UserSkill).filter(
        UserSkill.profile_id == profile_id
    ).all()

    proficiency_map = {
        item.skill_id: item.proficiency
        for item in student_skills
    }

    skill_analysis = []

    for requirement, skill in requirements:
        current = proficiency_map.get(skill.id, 0)
        required = requirement.required_level

        skill_analysis.append({
            "skill": skill.name,
            "current_level": current,
            "required_level": required,
            "gap": max(required - current, 0),
            "importance": requirement.importance
        })

    plan = generate_roadmap(skill_analysis)

    roadmap = Roadmap(
        profile_id=profile_id,
        role_id=role_id,
        title=f"{role.name} Career Roadmap",
        plan=plan,
        status="active"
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
        "roadmap": plan
    }


@router.get("/{roadmap_id}")
def get_roadmap(
    roadmap_id: UUID,
    db: Session = Depends(get_db)
):

    roadmap = db.query(Roadmap).filter(
        Roadmap.id == roadmap_id
    ).first()

    if not roadmap:
        raise HTTPException(404, "Roadmap not found")

    return {
        "roadmap_id": str(roadmap.id),
        "title": roadmap.title,
        "plan": roadmap.plan,
        "status": roadmap.status,
        "created_at": roadmap.created_at
    }
