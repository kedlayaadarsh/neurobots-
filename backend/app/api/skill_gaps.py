import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.profile import Profile
from app.models.role import CareerRole
from app.models.role_skill import RoleSkill
from app.models.skill import Skill
from app.models.user_skill import UserSkill
from app.schemas.user_skill import SkillConfirmation, SkillConfirmationResponse

router = APIRouter(prefix="/api", tags=["Skill Gap Analysis"])


class SkillAssessment(BaseModel):
    proficiency: int = Field(ge=0, le=100)


class SkillSyncItem(BaseModel):
    name: str
    category: str = "technical"
    proficiency: int = Field(ge=0, le=100)


class SkillSyncRequest(BaseModel):
    skills: list[SkillSyncItem]


@router.get("/profiles/{profile_id}/skills")
def get_student_skills(
    profile_id: UUID,
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(404, "Student profile not found")

    rows = (
        db.query(UserSkill, Skill)
        .join(Skill, UserSkill.skill_id == Skill.id)
        .filter(UserSkill.profile_id == profile_id)
        .order_by(UserSkill.proficiency.desc())
        .all()
    )

    return {
        "profile_id": str(profile.id),
        "student": profile.name,
        "skills": [
            {
                "skill_id": str(skill.id),
                "name": skill.name,
                "category": skill.category,
                "proficiency": user_skill.proficiency,
                "updated_at": user_skill.updated_at.isoformat() if user_skill.updated_at else None,
            }
            for user_skill, skill in rows
        ],
    }


@router.post("/profiles/{profile_id}/skills/sync")
def sync_student_skills(
    profile_id: UUID,
    payload: SkillSyncRequest,
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(404, "Student profile not found")

    all_skills = db.query(Skill).all()
    skills_by_lower = {s.name.lower(): s for s in all_skills}

    synced = []
    for item in payload.skills:
        clean_name = item.name.strip()
        if not clean_name:
            continue

        skill_obj = skills_by_lower.get(clean_name.lower())
        if not skill_obj:
            skill_obj = Skill(
                id=uuid.uuid4(),
                name=clean_name,
                category=item.category,
            )
            db.add(skill_obj)
            db.flush()
            skills_by_lower[clean_name.lower()] = skill_obj

        user_skill = (
            db.query(UserSkill)
            .filter(UserSkill.profile_id == profile_id, UserSkill.skill_id == skill_obj.id)
            .first()
        )
        if user_skill:
            user_skill.proficiency = item.proficiency
        else:
            user_skill = UserSkill(
                id=uuid.uuid4(),
                profile_id=profile_id,
                skill_id=skill_obj.id,
                proficiency=item.proficiency,
            )
            db.add(user_skill)

        synced.append(
            {
                "skill_id": str(skill_obj.id),
                "name": skill_obj.name,
                "proficiency": item.proficiency,
            }
        )

    db.commit()
    return {"message": "Skills synchronized", "profile_id": str(profile_id), "skills": synced}


@router.put("/profiles/{profile_id}/skills/{skill_id}")
def update_student_skill(
    profile_id: UUID,
    skill_id: UUID,
    assessment: SkillAssessment,
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(404, "Student profile not found")

    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(404, "Skill not found")

    user_skill = (
        db.query(UserSkill)
        .filter(UserSkill.profile_id == profile_id, UserSkill.skill_id == skill_id)
        .first()
    )

    if user_skill:
        user_skill.proficiency = assessment.proficiency
    else:
        user_skill = UserSkill(
            profile_id=profile_id,
            skill_id=skill_id,
            proficiency=assessment.proficiency,
        )
        db.add(user_skill)

    db.commit()
    db.refresh(user_skill)

    return {
        "message": "Student skill updated",
        "skill": skill.name,
        "proficiency": user_skill.proficiency,
    }


@router.get("/profiles/{profile_id}/skill-gaps/{role_id}")
def calculate_skill_gaps(
    profile_id: UUID,
    role_id: UUID,
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(404, "Student profile not found")

    role = db.query(CareerRole).filter(CareerRole.id == role_id).first()
    if not role:
        raise HTTPException(404, "Career role not found")

    requirements = (
        db.query(RoleSkill, Skill)
        .join(Skill, RoleSkill.skill_id == Skill.id)
        .filter(RoleSkill.role_id == role_id)
        .all()
    )

    if not requirements:
        raise HTTPException(404, "No skill requirements found for this career role")

    student_skills = (
        db.query(UserSkill).filter(UserSkill.profile_id == profile_id).all()
    )
    proficiency_map = {item.skill_id: item.proficiency for item in student_skills}

    results = []
    for requirement, skill in requirements:
        current = proficiency_map.get(skill.id, 0)
        required = requirement.required_level
        gap = max(required - current, 0)

        results.append(
            {
                "skill_id": str(skill.id),
                "skill": skill.name,
                "current_level": current,
                "required_level": required,
                "gap": gap,
                "importance": requirement.importance,
                "status": "Achieved" if gap == 0 else "Needs improvement",
            }
        )

    return {
        "student": profile.name,
        "target_role": role.name,
        "role_id": str(role.id),
        "total_skills_required": len(results),
        "skills_achieved": sum(1 for item in results if item["gap"] == 0),
        "skills_to_improve": sum(1 for item in results if item["gap"] > 0),
        "skill_analysis": results,
    }


@router.post(
    "/profiles/{profile_id}/confirm-skills/{skill_id}",
    response_model=SkillConfirmationResponse,
)
def confirm_student_skill(
    profile_id: UUID,
    skill_id: UUID,
    confirmation: SkillConfirmation,
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(404, "Student profile not found")

    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(404, "Skill not found")

    user_skill = (
        db.query(UserSkill)
        .filter(UserSkill.profile_id == profile_id, UserSkill.skill_id == skill_id)
        .first()
    )

    if user_skill:
        user_skill.proficiency = confirmation.proficiency
    else:
        user_skill = UserSkill(
            profile_id=profile_id,
            skill_id=skill_id,
            proficiency=confirmation.proficiency,
        )
        db.add(user_skill)

    db.commit()
    db.refresh(user_skill)

    return {
        "message": "Skill confirmed and Skill Digital Twin updated",
        "skill_name": skill.name,
        "proficiency": user_skill.proficiency,
    }
