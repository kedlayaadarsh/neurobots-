
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.role import CareerRole
from app.models.skill import Skill
from app.models.role_skill import RoleSkill

router = APIRouter(
    prefix="/api/role-skills",
    tags=["Role Skills"]
)


@router.get("/{role_id}")
def get_role_skills(
    role_id: UUID,
    db: Session = Depends(get_db)
):
    role = db.query(CareerRole).filter(
        CareerRole.id == role_id
    ).first()

    if not role:
        raise HTTPException(
            status_code=404,
            detail="Career role not found"
        )

    results = (
        db.query(RoleSkill, Skill)
        .join(Skill, RoleSkill.skill_id == Skill.id)
        .filter(RoleSkill.role_id == role.id)
        .all()
    )

    return {
        "role": role.name,
        "required_skills": [
            {
                "skill_id": str(skill.id),
                "skill_name": skill.name,
                "required_level": role_skill.required_level,
                "importance": role_skill.importance
            }
            for role_skill, skill in results
        ]
    }
