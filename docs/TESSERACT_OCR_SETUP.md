# Windows Tesseract OCR & Private Document Storage Setup

SkillSight supports extracting text from:
- Normal digital PDFs (`PyMuPDF` / `fitz`)
- Scanned / image-based PDFs (`PyMuPDF` rasterization + `Pillow` preprocessing + `Tesseract OCR` via `pytesseract`)
- Mixed PDFs (selective page-level OCR only on pages with little or no embedded text)
- DOCX files (`python-docx`)
- TXT files (UTF-8 / CP1252 / Latin-1)

## 1. Install Tesseract OCR on Windows

1. Download the official Windows installer from the UB-Mannheim Tesseract builds repository:
   `https://github.com/UB-Mannheim/tesseract/wiki`
2. Run the 64-bit installer (default destination: `C:\Program Files\Tesseract-OCR`).
3. Ensure **English language data (`eng`)** is included during setup (additional languages can be selected if needed).
4. Add `C:\Program Files\Tesseract-OCR` to your Windows **System PATH**, **or** configure `TESSERACT_CMD` explicitly in `backend/.env`:
   ```env
   TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
   OCR_LANG=eng
   OCR_RENDER_DPI=250
   OCR_MIN_TEXT_CHARS_PER_PAGE=30
   ```
5. Verify Tesseract runs cleanly from PowerShell:
   ```powershell
   & "C:\Program Files\Tesseract-OCR\tesseract.exe" --version
   ```
   *(If Windows reports `Access is denied` or an Application Control block on `tesseract.exe`, reinstall with administrator permissions or allow the signed UB-Mannheim installer binary in Windows Security / App Control, then re-test `--version`.)*

## 2. Python Dependencies

From `backend/`:
```powershell
pip install -r requirements.txt
```
Key extraction dependencies:
- `PyMuPDF` (`fitz`)
- `pytesseract`
- `Pillow`
- `python-docx`

## 3. Private Document Storage (Supabase Storage or Local Private Fallback)

Uploaded original files are validated (extension, MIME type, magic signature, 5 MB size cap) and stored **without exposing internal paths or service-role secrets to the frontend**:

- **Private Supabase Storage (Recommended in Production):**
  1. In your Supabase Dashboard, create a **Private** storage bucket named `student-documents` (do **not** make it public).
  2. Add server-only credentials to `backend/.env` (never prefix with `VITE_` or expose to the frontend):
     ```env
     SUPABASE_URL=https://your-project-ref.supabase.co
     SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
     SUPABASE_STORAGE_BUCKET=student-documents
     ```
  3. Apply the metadata table migration on Supabase (`002_uploaded_documents.sql`) if not already created:
     `backend/migrations/002_uploaded_documents.sql`
- **Local Private Fallback:**
  When `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are omitted, SkillSight writes original files to `backend/storage/uploads/` (gitignored, outside web roots).

## 4. API Endpoints

- `POST /api/documents/extract` (requires `X-Student-Id` or `Authorization: Bearer ...`): Validates, stores original file privately, extracts text (with selective page OCR), and returns `document_id`, `extracted_text`, `page_count`, `ocr_pages`, `extraction_method`, `processing_status`, and `page_details`.
- `GET /api/documents/{document_id}` (requires matching `X-Student-Id` or `Authorization: Bearer ...`): Retrieves stored metadata and extracted text.
- `POST /api/resume/analyze-text`: Runs SkillSight resume skill & ATS diagnostics on reviewed extracted text.
- `POST /api/resume/analyze` and `POST /api/resumes/analyze/{profile_id}`: Also support normal PDF, scanned/mixed PDF, DOCX, and TXT uploads directly.
