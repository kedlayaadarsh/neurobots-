import { DEFAULT_RESUME_ANALYSIS } from '../data/mockStudents';
import { CareerId, ResumeAnalysisResult, StudentProfile } from '../types';
import {
  BackendDocumentExtractResponse,
  BackendResumeAnalyzeResponse,
  skillSightApi,
} from './apiClient';

function inferRoleHint(skills: string[], fileName: string, fallback: CareerId): CareerId {
  const lower = `${fileName} ${skills.join(' ')}`.toLowerCase();
  if (lower.includes('machine learning') || lower.includes('pytorch') || lower.includes('deep learning')) {
    return 'ai-ml-engineer';
  }
  if (lower.includes('cloud') || lower.includes('docker') || lower.includes('kubernetes') || lower.includes('aws')) {
    return 'cloud-engineer';
  }
  if (lower.includes('data visualization') || lower.includes('tableau') || lower.includes('power bi')) {
    return 'data-analyst';
  }
  if (lower.includes('react') || lower.includes('fastapi') || lower.includes('typescript') || lower.includes('dsa')) {
    return 'software-developer';
  }
  return fallback;
}

function detectFileTypeLabel(fileName: string): 'PDF' | 'DOCX' | 'TXT' {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.docx')) return 'DOCX';
  if (lower.endsWith('.txt')) return 'TXT';
  return 'PDF';
}

function mapBackendResumeResponse(
  res: BackendResumeAnalyzeResponse,
  fileSizeBytes: number,
  profile: StudentProfile
): ResumeAnalysisResult {
  const ext = detectFileTypeLabel(res.file_name);
  const sizeKb = Math.max(1, Math.round(fileSizeBytes / 1024));
  const techSkills = res.extracted_skills ?? [];
  const softSkills = res.extracted_soft_skills ?? [];

  return {
    id: `res-${Date.now()}`,
    documentId: res.document_id ?? null,
    fileName: res.file_name,
    fileSizeLabel: `${sizeKb} KB`,
    fileType: ext,
    analyzedAt: 'Just now (Backend)',
    extractorUsed: res.extractor_used,
    pageCount: res.page_count ?? 1,
    ocrPages: res.ocr_pages ?? [],
    extractedTextPreview: res.extracted_text_preview,
    isSimulatedFallback: false,
    compatibilityScore: res.compatibility_score,
    completenessScore: res.completeness_score,
    extractedPersonal: {
      name: res.detected_name_guess || 'Name not detected in document',
      email: res.detected_email || 'Email not detected in document',
      location: `Extracted via ${res.extractor_used}`,
      portfolio: res.detected_portfolio || 'Portfolio URL not detected',
    },
    extractedEducation: res.extracted_education ?? [],
    extractedTechnicalSkills: techSkills,
    extractedSoftSkills: softSkills,
    extractedProjects: res.extracted_projects ?? [],
    inferredTargetRole: res.inferred_target_role,
    skillRecommendations: res.skill_recommendations ?? [],
    technologiesToLearnNext: res.technologies_to_learn_next ?? [],
    experienceSummary: `Extracted ${res.character_count} characters across ${res.page_count ?? 1} page(s) via ${res.extractor_used}. Detected ${techSkills.length} technical skill(s) directly from ${res.file_name}.`,
    atsDiagnostics:
      res.ats_diagnostics && res.ats_diagnostics.length > 0
        ? res.ats_diagnostics
        : DEFAULT_RESUME_ANALYSIS.atsDiagnostics,
    strengths:
      res.strengths && res.strengths.length > 0
        ? res.strengths
        : ['Document parsed cleanly by backend extractor.'],
    missingInformation:
      res.missing_information && res.missing_information.length > 0
        ? res.missing_information
        : ['No major structural omissions detected.'],
    suggestedImprovements:
      res.suggested_improvements && res.suggested_improvements.length > 0
        ? res.suggested_improvements
        : [res.note],
    targetRoleHint: inferRoleHint(techSkills, res.file_name, profile.primaryCareerId),
  };
}

/**
 * Step 1: Upload and extract document text (PyMuPDF + selective Tesseract OCR, DOCX, TXT)
 * with real upload progress tracking and zero fabricated fallback text.
 */
export async function extractResumeDocument(
  file: File,
  studentId: string,
  onUploadProgress?: (pct: number) => void
): Promise<BackendDocumentExtractResponse> {
  return skillSightApi.extractDocumentWithProgress(file, studentId, onUploadProgress);
}

/**
 * Step 2: Send student-reviewed extracted text to the existing resume analysis pipeline.
 */
export async function analyzeReviewedTextWithBackend(
  params: {
    documentId: string;
    fileName: string;
    fileSizeBytes: number;
    extractedText: string;
    extractionMethod: string;
    pageCount: number;
    ocrPages: number[];
    targetRole?: string;
  },
  profile: StudentProfile
): Promise<ResumeAnalysisResult> {
  const res = await skillSightApi.analyzeReviewedResumeText({
    document_id: params.documentId,
    file_name: params.fileName,
    extracted_text: params.extractedText,
    extraction_method: params.extractionMethod,
    page_count: params.pageCount,
    ocr_pages: params.ocrPages,
    target_role: params.targetRole,
  });
  return mapBackendResumeResponse(res, params.fileSizeBytes, profile);
}

/**
 * Direct single-call upload & analysis helper (/api/resume/analyze).
 */
export async function analyzeResumeWithBackend(
  file: File,
  profile: StudentProfile
): Promise<ResumeAnalysisResult> {
  const res = await skillSightApi.analyzeResumeFile(file);
  return mapBackendResumeResponse(res, file.size, profile);
}

/**
 * Explicit client-side demo sample helper (used ONLY when user clicks "Load demo sample").
 */
export function simulateResumeAnalysis(
  file: File,
  profile: StudentProfile
): Promise<ResumeAnalysisResult> {
  return new Promise((resolve) => {
    const ext = file.name.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';
    const sizeKb = Math.max(42, Math.round(file.size / 1024));
    const techSkills = profile.skills.filter((s) => s.category === 'technical').map((s) => s.name);
    const softSkills = profile.skills.filter((s) => s.category === 'soft').map((s) => s.name);
    const baseCompat = Math.min(92, Math.max(64, 62 + techSkills.length * 2 + profile.projects.length * 4));

    setTimeout(() => {
      resolve({
        ...DEFAULT_RESUME_ANALYSIS,
        id: `res-${Date.now()}`,
        fileName: file.name,
        fileSizeLabel: `${sizeKb} KB`,
        fileType: ext,
        analyzedAt: 'Demo Sample',
        isSimulatedFallback: true,
        compatibilityScore: baseCompat,
        completenessScore: Math.min(95, baseCompat + 5),
        extractedPersonal: {
          name: profile.fullName,
          email: profile.email,
          location: 'Austin, TX (Demo Sample)',
          portfolio: `github.com/${profile.fullName.toLowerCase().replace(/\s+/g, '')}`,
        },
        extractedTechnicalSkills: techSkills.length > 0 ? techSkills : ['Python', 'SQL', 'JavaScript'],
        extractedSoftSkills: softSkills.length > 0 ? softSkills : ['Communication', 'Problem Solving'],
        experienceSummary: `Demo sample preview for ${profile.fullName}. Upload a real PDF or DOCX file to extract text via FastAPI PyMuPDF / python-docx.`,
        targetRoleHint: profile.primaryCareerId,
      });
    }, 350);
  });
}
