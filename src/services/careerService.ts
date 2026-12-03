import { CAREERS, CAREER_BY_ID } from '../data/mockCareers';
import { CareerId, CareerMatchEvaluation, CareerRole, StudentProfile } from '../types';

/**
 * Evaluates a student's illustrative suitability against a target career.
 * Note: Suitability scores are illustrative profile-alignment metrics,
 * not scientifically validated employment probabilities.
 */
export function evaluateCareerMatch(
  profile: StudentProfile,
  career: CareerRole,
  overrideSkills?: Record<string, number>,
  extraPlannedProjectsCount = 0
): CareerMatchEvaluation {
  const skillMap = new Map<string, number>();
  profile.skills.forEach((s) => {
    skillMap.set(s.name.toLowerCase(), s.proficiency);
  });

  if (overrideSkills) {
    Object.entries(overrideSkills).forEach(([name, level]) => {
      const key = name.toLowerCase();
      skillMap.set(key, Math.max(skillMap.get(key) ?? 0, level));
    });
  }

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const partialSkills: { name: string; current: number; target: number }[] = [];

  let techWeightedSum = 0;
  let techTotalWeight = 0;

  for (const req of career.requiredTechnicalSkills) {
    const current = skillMap.get(req.name.toLowerCase()) ?? 0;
    const ratio = Math.min(1, current / req.targetLevel);
    techWeightedSum += ratio * req.weight;
    techTotalWeight += req.weight;

    if (current >= req.targetLevel * 0.8) {
      matchedSkills.push(req.name);
    } else if (current >= 35) {
      partialSkills.push({ name: req.name, current, target: req.targetLevel });
    } else {
      missingSkills.push(req.name);
    }
  }

  let softWeightedSum = 0;
  let softTotalWeight = 0;
  for (const req of career.requiredSoftSkills) {
    const current = skillMap.get(req.name.toLowerCase()) ?? 45;
    const ratio = Math.min(1, current / req.targetLevel);
    softWeightedSum += ratio * req.weight;
    softTotalWeight += req.weight;
    if (current >= req.targetLevel * 0.8) {
      matchedSkills.push(req.name);
    }
  }

  const technicalMatch = Math.round((techWeightedSum / Math.max(1, techTotalWeight)) * 100);
  const softMatch = Math.round((softWeightedSum / Math.max(1, softTotalWeight)) * 100);

  // Domain & interest bonus (keeps recommendations personalized per student)
  const domainBoost = profile.preferredDomains.some((d) =>
    career.domain.toLowerCase().includes(d.toLowerCase().split(' ')[0])
  )
    ? 5
    : 0;
  const projectBoost = Math.min(6, profile.projects.length * 2 + extraPlannedProjectsCount * 2);

  const rawScore = Math.round(technicalMatch * 0.68 + softMatch * 0.22 + domainBoost + projectBoost);
  const suitabilityScore = Math.max(24, Math.min(96, rawScore));

  const weeklyHours = Math.max(4, profile.weeklyLearningHours || 10);
  const gapEffortHours = missingSkills.length * 22 + partialSkills.length * 10;
  const estimatedWeeksToReady = Math.max(3, Math.ceil(gapEffortHours / weeklyHours));

  const matchRationale: string[] = [];
  if (matchedSkills.length > 0) {
    matchRationale.push(
      `Strong existing foundation in ${matchedSkills.slice(0, 3).join(', ')} backed by ${profile.projects.length} completed project(s).`
    );
  }
  if (domainBoost > 0) {
    matchRationale.push(`Aligns directly with your stated domain preference in ${career.domain}.`);
  }
  if (missingSkills.length > 0) {
    matchRationale.push(
      `Primary growth opportunity: building hands-on evidence in ${missingSkills.slice(0, 2).join(' and ')}.`
    );
  } else {
    matchRationale.push('Core skill thresholds are met; focus on portfolio depth and mock interviews.');
  }

  return {
    career,
    suitabilityScore,
    technicalMatch,
    softMatch,
    matchedSkills,
    missingSkills,
    partialSkills,
    matchRationale,
    estimatedWeeksToReady,
  };
}

export function getAllCareerEvaluations(profile: StudentProfile): CareerMatchEvaluation[] {
  return CAREERS.map((career) => evaluateCareerMatch(profile, career)).sort(
    (a, b) => b.suitabilityScore - a.suitabilityScore
  );
}

export function getCareerById(id: CareerId): CareerRole {
  return CAREER_BY_ID[id] ?? CAREERS[0];
}
