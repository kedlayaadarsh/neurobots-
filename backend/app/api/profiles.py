
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.models.profile import Profile
from app.schemas.profile import ProfileCreate, ProfileResponse


router = APIRouter(prefix="/api/profiles", tags=["Profiles"])


@router.post("/", response_model=ProfileResponse, status_code=201)
def create_profile(
    profile_data: ProfileCreate,
    db: Session = Depends(get_db)
):
    new_profile = Profile(**profile_data.model_dump())

    try:
        db.add(new_profile)
        db.commit()
        db.refresh(new_profile)
        return new_profile

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A profile with this email already exists."
        )


@router.get("/{profile_id}", response_model=ProfileResponse)
def get_profile(
    profile_id: UUID,
    db: Session = Depends(get_db)
):
    profile = db.query(Profile).filter(
        Profile.id == profile_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Profile not found"
        )

    return profile
