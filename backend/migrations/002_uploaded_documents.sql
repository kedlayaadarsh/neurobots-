-- Uploaded document metadata and OCR extraction tracking table.
-- Preserves original files in private Supabase Storage (or private server storage).

CREATE TABLE IF NOT EXISTS uploaded_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(120) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    safe_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    file_extension VARCHAR(16) NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    sha256 VARCHAR(64) NOT NULL,
    storage_backend VARCHAR(32) NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    page_count INTEGER NOT NULL DEFAULT 0,
    ocr_pages JSONB NOT NULL DEFAULT '[]'::jsonb,
    extraction_method VARCHAR(40) NOT NULL,
    processing_status VARCHAR(32) NOT NULL,
    error_message TEXT NULL,
    extracted_text TEXT NULL,
    page_details JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uploaded_documents_student_created
    ON uploaded_documents (student_id, created_at DESC);
