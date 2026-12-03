import { DEFAULT_RESUME_ANALYSIS } from '../data/mockStudents';
import { CareerId, ResumeAnalysisResult, StudentProfile } from '../types';

/**
 * Simulates client-side resume parsing and heuristic completeness checks.
 * Does not claim certified ATS approval or external recruiter integration.
 */
export function simulateResumeAnalysis(
  file: File,
  profile: StudentProfile
): Promise<ResumeAnalysisResult> {
  return new Promise((resolve) => {
    const ext = file.name.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';
    const sizeKb = Math.max(42, Math.round(file.size / 1024));
    const lowerName = file.name.toLowerCase();

    let targetRoleHint: CareerId = profile.primaryCareerId;
    if (lowerName.includes('cloud') || lowerName.includes('devops')) {
      targetRoleHint = 'cloud-engineer';
    } else if (lowerName.includes('data') && lowerName.includes('analyst')) {
      targetRoleHint = 'data-analyst';
    } else if (lowerName.includes('software') || lowerName.includes('swe') || lowerName.includes('dev')) {
      targetRoleHint = 'software-developer';
    } else if (lowerName.includes('security') || lowerName.includes('cyber')) {
      targetRoleHint = 'cybersecurity-analyst';
    }

    const techSkills = profile.skills
      .filter((s) => s.category === 'technical')
      .map((s) => s.name);
    const softSkills = profile.skills
      .filter((s) => s.category === 'soft')
      .map((s) => s.name);

    const hasDeploySkill = techSkills.some(
      (s) => s.toLowerCase().includes('docker') || s.toLowerCase().includes('mlops')
    );

    const baseCompat = Math.min(
      92,
      Math.max(64, 62 + techSkills.length * 2 + profile.projects.length * 4 + (hasDeploySkill ? 6 : 0))
    );

    setTimeout(() => {
      resolve({
        ...DEFAULT_RESUME_ANALYSIS,
        id: `res-${Date.now()}`,
        fileName: file.name,
        fileSizeLabel: `${sizeKb} KB`,
        fileType: ext,
        analyzedAt: 'Just now',
        compatibilityScore: baseCompat,
        completenessScore: Math.min(95, baseCompat + 5),
        extractedPersonal: {
          name: profile.fullName,
          email: profile.email,
          location: 'Austin, TX (Hybrid / Remote)',
          portfolio: `github.com/${profile.fullName.toLowerCase().replace(/\s+/g, '')}`,
        },
        extractedEducation: [
          {
            degree: `${profile.educationLevel} — ${profile.degree}`,
            institution: profile.university,
            period: profile.semesterOrYear,
            gpa: '3.78 / 4.00',
          },
        ],
        extractedTechnicalSkills: techSkills.length > 0 ? techSkills : ['Python', 'SQL', 'JavaScript'],
        extractedSoftSkills: softSkills.length > 0 ? softSkills : ['Communication', 'Problem Solving'],
        extractedProjects: profile.projects.map((p) => ({
          name: p.title,
          summary: p.description,
          technologies: p.skillsUsed,
        })),
        experienceSummary: `Parsed ${file.name} (${ext}). Detected ${techSkills.length} technical skills and ${profile.projects.length} project artifacts aligned with ${profile.specialization}.`,
        targetRoleHint,
      });
    }, 950);
  });
}
