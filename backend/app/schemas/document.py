"""Pydantic schemas for document upload, OCR extraction, and reviewed text analysis."""
from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class PageExtractionDetail(BaseModel):
    page_number: int
    method: str
    ocr_used: bool
    character_count: int


class DocumentExtractResponse(BaseModel):
    document_id: UUID
    original_filename: str
    mime_type: str
    file_size_bytes: int
    extracted_text: str
    page_count: int
    ocr_pages: list[int] = Field(default_factory=list)
    extraction_method: str
    processing_status: str
    storage_backend: str
    page_details: list[PageExtractionDetail] = Field(default_factory=list)
    created_at: datetime | None = None


class ResumeTextAnalyzeRequest(BaseModel):
    document_id: str | None = None
    file_name: str = Field(default="resume.txt", min_length=1, max_length=255)
    extracted_text: str = Field(min_length=1)
    extraction_method: str = Field(default="reviewed_text", max_length=40)
    page_count: int = Field(default=1, ge=1)
    ocr_pages: list[int] = Field(default_factory=list)
    target_role: str | None = Field(default=None, max_length=120)
