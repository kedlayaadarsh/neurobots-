
from pydantic import BaseModel, Field


class SkillConfirmation(BaseModel):
    proficiency: int = Field(
        ge=0,
        le=100,
        description="Student's self-reported proficiency from 0 to 100"
    )


class SkillConfirmationResponse(BaseModel):
    message: str
    skill_name: str
    proficiency: int
