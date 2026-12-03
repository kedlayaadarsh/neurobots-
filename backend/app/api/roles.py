
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.role import CareerRole

router = APIRouter(prefix="/api/roles", tags=["Career Roles"])


@router.get("/")
def get_roles(db: Session = Depends(get_db)):
    roles = db.query(CareerRole).order_by(CareerRole.name).all()

    return [
        {
            "id": str(role.id),
            "name": role.name,
            "description": role.description
        }
        for role in roles
    ]


@router.get("/{role_id}")
def get_role(role_id: UUID, db: Session = Depends(get_db)):
    role = db.query(CareerRole).filter(
        CareerRole.id == role_id
    ).first()

    if not role:
        raise HTTPException(
            status_code=404,
            detail="Career role not found"
        )

    return {
        "id": str(role.id),
        "name": role.name,
        "description": role.description
    }
