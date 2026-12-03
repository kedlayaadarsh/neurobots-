import { CAREER_BY_ID } from '../data/mockCareers';
import { BASE_ROADMAP_BY_CAREER } from '../data/mockSkills';
import { CareerId, RoadmapPhase, StudentProfile } from '../types';

export function generateRoadmapForCareer(
  careerId: CareerId,
  profile: StudentProfile
): RoadmapPhase[] {
  const preset = BASE_ROADMAP_BY_CAREER[careerId];
  if (preset) {
    // Adjust completion heuristics based on student's current skill proficiencies
    const skillLookup = new Map(
      profile.skills.map((s) => [s.name.toLowerCase(), s.proficiency])
    );
    return preset.map((phase) => ({
      ...phase,
      milestones: phase.milestones.map((m) => {
        const avgReq =
          phase.requiredSkills.reduce(
            (acc, sk) => acc + (skillLookup.get(sk.toLowerCase()) ?? 0),
            0
          ) / Math.max(1, phase.requiredSkills.length);
        return {
          ...m,
          completed: m.completed || avgReq >= 80,
        };
      }),
    }));
  }

  const career = CAREER_BY_ID[careerId];
  return career.milestoneOutline.map((title, idx) => {
    const level = idx === 0 ? 'Beginner' : idx < 3 ? 'Intermediate' : 'Advanced';
    const relatedSkill =
      career.requiredTechnicalSkills[idx % career.requiredTechnicalSkills.length]?.name ?? 'Core Systems';

    return {
      id: `${careerId}-phase-${idx + 1}`,
      phaseNumber: idx + 1,
      title,
      level,
      estimatedDuration: idx === 0 ? '2 weeks' : '3 weeks',
      objectives: [
        `Build applied fluency in ${relatedSkill} tailored to ${career.title} workflows.`,
        `Deliver a verifiable portfolio artifact demonstrating ${title.toLowerCase()}.`,
      ],
      requiredSkills: [relatedSkill, career.requiredSoftSkills[0]?.name ?? 'Communication'],
      resources: [
        {
          title: `${title} — Core Practitioner Guide`,
          type: 'Course',
          provider: 'SkillSight Curated Track',
          duration: '6h',
        },
        {
          title: `${relatedSkill} Reference & Patterns`,
          type: 'Documentation',
          provider: 'Official Docs',
          duration: '3h',
        },
      ],
      practicalAssignments: [
        `Complete guided architecture exercise covering ${relatedSkill}.`,
        `Document edge cases and trade-offs in a concise engineering memo.`,
      ],
      miniProject: {
        title: `${career.title} Sprint ${idx + 1}: ${relatedSkill}`,
        description: `Scoped practical build validating ${title.toLowerCase()} in realistic conditions.`,
      },
      milestones: [
        {
          id: `${careerId}-m-${idx + 1}-a`,
          title: `Core Concepts: ${title}`,
          completed: idx === 0,
          durationHours: 6,
          level,
        },
        {
          id: `${careerId}-m-${idx + 1}-b`,
          title: `Hands-On Build: ${relatedSkill}`,
          completed: false,
          durationHours: 8,
          level,
        },
      ],
    };
  });
}

export function injectInterviewGapPhase(
  phases: RoadmapPhase[],
  gapSkills: string[]
): RoadmapPhase[] {
  if (gapSkills.length === 0) return phases;
  const alreadyHasGap = phases.some((p) => p.fromInterviewGap);
  if (alreadyHasGap) return phases;

  const focusSkill = gapSkills[0];
  const remedialPhase: RoadmapPhase = {
    id: `phase-interview-gap-${Date.now()}`,
    phaseNumber: phases.length + 1,
    title: `Targeted Sprint: ${focusSkill} & Interview Clarity`,
    level: 'Intermediate',
    estimatedDuration: '1 week',
    objectives: [
      `Close the gap identified in your recent Mock Interview around ${focusSkill}.`,
      'Practice structured technical explanations with explicit tradeoffs and metrics.',
    ],
    requiredSkills: gapSkills,
    resources: [
      {
        title: `${focusSkill} Deep-Dive & Architecture Checklist`,
        type: 'Lab',
        provider: 'SkillSight Adaptive Coach',
        duration: '4h',
      },
    ],
    practicalAssignments: [
      `Re-answer your lowest-scoring mock interview prompt using the 3-part Structure framework.`,
    ],
    miniProject: {
      title: `${focusSkill} Verification Micro-Lab`,
      description: `Focused build added directly from your SkillSight Interview Performance Report.`,
    },
    milestones: [
      {
        id: `m-gap-1`,
        title: `Review & Rebuild: ${focusSkill}`,
        completed: false,
        durationHours: 4,
        level: 'Intermediate',
      },
      {
        id: `m-gap-2`,
        title: 'Re-run Mock Interview Verification Round',
        completed: false,
        durationHours: 2,
        level: 'Intermediate',
      },
    ],
    fromInterviewGap: true,
  };

  return [...phases, remedialPhase];
}
