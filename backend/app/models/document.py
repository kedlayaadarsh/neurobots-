"""SQLAlchemy ORM model for uploaded documents and OCR extraction results."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID

from app.core.database import Base


class UploadedDocument(Base):
    __tablename__ = "uploaded_documents"

    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id = Column(String(120), index=True, nullable=False)
    original_filename = Column(String(255), nullable=False)
    safe_filename = Column(String(255), nullable=False)
    mime_type = Column(String(120), nullable=False)
    file_extension = Column(String(16), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    sha256 = Column(String(64), nullable=False)
    storage_backend = Column(String(32), nullable=False)
    storage_key = Column(String(500), nullable=False)
    page_count = Column(Integer, nullable=False, default=0)
    ocr_pages = Column(JSONB, nullable=False, default=list)
    extraction_method = Column(String(40), nullable=False)
    processing_status = Column(String(32), nullable=False)
    error_message = Column(Text, nullable=True)
    extracted_text = Column(Text, nullable=True)
    page_details = Column(JSONB, nullable=False, default=list)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
