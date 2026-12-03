from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ProfileCreate(BaseModel):
    name: str
    email: str | None = None
    degree: str | None = None
    branch: str | None = None
    graduation_year: int | None = None
    target_role: str | None = None


class ProfileUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    degree: str | None = None
    branch: str | None = None
    graduation_year: int | None = None
    target_role: str | None = None


class ProfileResponse(ProfileCreate):
    id: UUID
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
