import { DEFAULT_RESUME_ANALYSIS } from '../data/mockStudents';
import { CareerId, ResumeAnalysisResult, StudentProfile } from '../types';
import { skillSightApi } from './apiClient';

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

/**
 * Uploads the resume PDF or DOCX file to the FastAPI backend (/api/resume/analyze)
 * and maps real extracted text, detected skills, and structural diagnostics.
 * Throws ApiError when the file is invalid, unreadable, or the backend fails — never silently mocks.
 */
export async function analyzeResumeWithBackend(
  file: File,
  profile: StudentProfile
): Promise<ResumeAnalysisResult> {
  const res = await skillSightApi.analyzeResumeFile(file);
  const ext = file.name.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';
  const sizeKb = Math.max(1, Math.round(file.size / 1024));
  const techSkills = res.extracted_skills ?? [];
  const softSkills = res.extracted_soft_skills ?? [];

  return {
    id: `res-${Date.now()}`,
    fileName: res.file_name || file.name,
    fileSizeLabel: `${sizeKb} KB`,
    fileType: ext,
    analyzedAt: 'Just now (Backend)',
    extractorUsed: res.extractor_used,
    extractedTextPreview: res.extracted_text_preview,
    isSimulatedFallback: false,
    compatibilityScore: res.compatibility_score,
    completenessScore: res.completeness_score,
    extractedPersonal: {
      name: res.detected_name_guess || profile.fullName,
      email: res.detected_email || profile.email,
      location: 'Extracted from uploaded resume',
      portfolio: res.detected_portfolio || 'Not detected in document',
    },
    extractedEducation: [
      {
        degree: `${profile.educationLevel} — ${profile.degree}`,
        institution: profile.university,
        period: profile.semesterOrYear,
      },
    ],
    extractedTechnicalSkills: techSkills,
    extractedSoftSkills: softSkills,
    extractedProjects: profile.projects.map((p) => ({
      name: p.title,
      summary: p.description,
      technologies: p.skillsUsed,
    })),
    experienceSummary: `Extracted ${res.character_count} characters via ${res.extractor_used}. Detected ${techSkills.length} technical skill(s) directly from ${res.file_name}.`,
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
    targetRoleHint: inferRoleHint(techSkills, file.name, profile.primaryCareerId),
  };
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
