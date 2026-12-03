
from fastapi import APIRouter, UploadFile, File, HTTPException
from uuid import UUID

from fastapi import Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.profile import Profile
from app.models.skill import Skill
from app.services.skill_detector import detect_skills

from app.services.resume_parser import extract_resume_text

router = APIRouter(
    prefix="/api/resumes",
    tags=["Resume Analyzer"]
)

MAX_FILE_SIZE = 5 * 1024 * 1024


@router.post("/upload")
async def upload_resume(file: UploadFile = File(...)):

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is missing"
        )

    extension = file.filename.lower().rsplit(".", 1)[-1]

    if extension not in ["pdf", "docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported"
        )

    file_bytes = await file.read(MAX_FILE_SIZE + 1)

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size must be less than 5 MB"
        )

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    try:
        extracted_text = extract_resume_text(
            file.filename,
            file_bytes
        )

        if not extracted_text:
            raise HTTPException(
                status_code=422,
                detail="No readable text found in the resume"
            )

        return {
            "message": "Resume uploaded and processed successfully",
            "filename": file.filename,
            "characters_extracted": len(extracted_text),
            "extracted_text": extracted_text
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Could not process this resume. Check the file format."
        )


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

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is missing"
        )

    extension = file.filename.lower().rsplit(".", 1)[-1]

    if extension not in ["pdf", "docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported"
        )

    file_bytes = await file.read(5 * 1024 * 1024 + 1)

    if len(file_bytes) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size must be less than 5 MB"
        )

    try:
        resume_text = extract_resume_text(
            file.filename,
            file_bytes
        )
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Could not extract text from this resume"
        )

    if not resume_text:
        raise HTTPException(
            status_code=422,
            detail="No readable text found in the resume"
        )

    available_skills = db.query(Skill).all()

    detected_skills = detect_skills(
        resume_text,
        available_skills
    )

    return {
        "message": "Resume analysis completed",
        "student": profile.name,
        "detected_skills_count": len(detected_skills),
        "detected_skills": detected_skills,
        "note": "Detected skills are suggestions. Confirm proficiency before adding them to the Skill Digital Twin."
    }
