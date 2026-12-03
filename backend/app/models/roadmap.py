
import uuid

from sqlalchemy import Column, String, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func

from app.core.database import Base


class Roadmap(Base):
    __tablename__ = "roadmaps"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    profile_id = Column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=True
    )

    role_id = Column(
        UUID(as_uuid=True),
        ForeignKey("career_roles.id"),
        nullable=True
    )

    title = Column(String, nullable=False)

    plan = Column(
        JSONB,
        default=list,
        nullable=False
    )

    status = Column(String, default="active")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
