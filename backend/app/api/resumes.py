
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.profile import Profile
from app.models.skill import Skill
from app.services.document_extractor import DocumentExtractionError, extract_document_text
from app.services.document_storage import (
    DocumentStorageError,
    DocumentValidationError,
    store_private_document,
    validate_uploaded_document,
)
from app.services.skill_detector import detect_skills

router = APIRouter(
    prefix="/api/resumes",
    tags=["Resume Analyzer"]
)


@router.post("/upload")
async def upload_resume(file: UploadFile = File(...)):
    limit = max(1, settings.max_upload_bytes)
    file_bytes = await file.read(limit + 1)

    try:
        validated = validate_uploaded_document(
            file.filename,
            file.content_type,
            file_bytes,
            max_bytes=limit,
        )
        extraction = extract_document_text(validated.extension, file_bytes)
    except DocumentValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except DocumentExtractionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail="Could not process this resume. Check the file format.",
        ) from exc

    return {
        "message": "Resume uploaded and processed successfully",
        "filename": validated.original_filename,
        "page_count": extraction.page_count,
        "ocr_pages": extraction.ocr_pages,
        "extraction_method": extraction.extraction_method,
        "processing_status": extraction.processing_status,
        "characters_extracted": len(extraction.extracted_text),
        "extracted_text": extraction.extracted_text,
    }


@router.post("/analyze/{profile_id}")
async def analyze_resume(
    profile_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    profile = db.query(Profile).filter(
        Profile.id == profile_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found"
        )

    limit = max(1, settings.max_upload_bytes)
    file_bytes = await file.read(limit + 1)

    try:
        validated = validate_uploaded_document(
            file.filename,
            file.content_type,
            file_bytes,
            max_bytes=limit,
        )
        stored = await store_private_document(str(profile_id), validated, file_bytes)
        extraction = extract_document_text(validated.extension, file_bytes)
    except DocumentValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except DocumentStorageError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except DocumentExtractionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail="Could not extract text from this resume",
        ) from exc

    available_skills = db.query(Skill).all()

    detected_skills = detect_skills(
        extraction.extracted_text,
        available_skills
    )

    return {
        "message": "Resume analysis completed",
        "student": profile.name,
        "page_count": extraction.page_count,
        "ocr_pages": extraction.ocr_pages,
        "extraction_method": extraction.extraction_method,
        "storage_backend": stored.storage_backend,
        "detected_skills_count": len(detected_skills),
        "detected_skills": detected_skills,
        "note": "Detected skills are suggestions. Confirm proficiency before adding them to the Skill Digital Twin."
    }
