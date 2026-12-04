export type CareerId =
  | 'ai-ml-engineer'
  | 'data-scientist'
  | 'data-analyst'
  | 'software-developer'
  | 'cloud-engineer'
  | 'cybersecurity-analyst'
  | 'robotics-developer';

export type SkillCategory = 'technical' | 'soft';
export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface StudentSkill {
  id: string;
  name: string;
  category: SkillCategory;
  proficiency: number; // 0-100
  verifiedBy: ('resume' | 'project' | 'certification' | 'interview')[];
  lastUpdated: string;
}

export interface StudentProject {
  id: string;
  title: string;
  description: string;
  skillsUsed: string[];
  impact: string;
  status: 'Completed' | 'In Progress';
  date: string;
}

export interface StudentCertification {
  id: string;
  title: string;
  issuer: string;
  year: string;
  skills: string[];
}

export interface ActivityItem {
  id: string;
  type: 'resume' | 'interview' | 'skill' | 'milestone';
  title: string;
  detail: string;
  timestamp: string;
}

export interface SkillHistoryPoint {
  month: string;
  technical: number;
  soft: number;
  readiness: number;
}

export interface StudentProfile {
  id: string;
  fullName: string;
  email: string;
  avatarInitials: string;
  educationLevel: string;
  degree: string;
  specialization: string;
  semesterOrYear: string;
  university: string;
  skills: StudentSkill[];
  interests: string[];
  projects: StudentProject[];
  certifications: StudentCertification[];
  preferredDomains: string[];
  targetCareerIds: CareerId[];
  primaryCareerId: CareerId;
  careerGoal: string;
  weeklyLearningHours: number;
  onboardingCompleted: boolean;
  recentActivity: ActivityItem[];
  skillHistory: SkillHistoryPoint[];
}

export interface CareerRole {
  id: CareerId;
  title: string;
  domain: string;
  summary: string;
  difficulty: 'Moderate' | 'Challenging' | 'High';
  estimatedMonths: number;
  medianDemandGrowth: string;
  salaryBandIllustrative: string;
  requiredTechnicalSkills: { name: string; weight: number; targetLevel: number }[];
  requiredSoftSkills: { name: string; weight: number; targetLevel: number }[];
  recommendedProjects: { title: string; difficulty: SkillLevel; outcome: string }[];
  milestoneOutline: string[];
  dayToDayFocus: string[];
}

export interface CareerMatchEvaluation {
  career: CareerRole;
  suitabilityScore: number; // Illustrative 0-100
  technicalMatch: number;
  softMatch: number;
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: { name: string; current: number; target: number }[];
  matchRationale: string[];
  estimatedWeeksToReady: number;
}

export interface ResumeSkillRecommendation {
  skill: string;
  category: string;
  priority: 'High' | 'Medium' | string;
  reason: string;
  market_demand_pct?: number | null;
  resource_title?: string | null;
  resource_url?: string | null;
}

export interface ResumeTechnologyNext {
  technology: string;
  category: string;
  stage: 'Immediate Next' | 'Short-Term Stack' | 'Production Scale' | string;
  paired_with: string[];
  reason: string;
  market_demand_pct?: number | null;
  resource_title?: string | null;
  resource_url?: string | null;
}

export interface ResumeAnalysisResult {
  id: string;
  documentId?: string | null;
  fileName: string;
  fileSizeLabel: string;
  fileType: 'PDF' | 'DOCX' | 'TXT';
  analyzedAt: string;
  extractorUsed?: string;
  pageCount?: number;
  ocrPages?: number[];
  extractedTextPreview?: string;
  inferredTargetRole?: string;
  skillRecommendations?: ResumeSkillRecommendation[];
  technologiesToLearnNext?: ResumeTechnologyNext[];
  isSimulatedFallback?: boolean;
  compatibilityScore: number; // Illustrative resume completeness & role alignment
  completenessScore: number;
  extractedPersonal: {
    name: string;
    email: string;
    location: string;
    portfolio: string;
  };
  extractedEducation: {
    degree: string;
    institution: string;
    period: string;
    gpa?: string;
  }[];
  extractedTechnicalSkills: string[];
  extractedSoftSkills: string[];
  extractedProjects: {
    name: string;
    summary: string;
    technologies: string[];
  }[];
  experienceSummary: string;
  atsDiagnostics: {
    label: string;
    status: 'pass' | 'warn' | 'missing';
    note: string;
  }[];
  strengths: string[];
  missingInformation: string[];
  suggestedImprovements: string[];
  targetRoleHint: CareerId;
}

export interface RoadmapResource {
  title: string;
  type: 'Course' | 'Documentation' | 'Lab' | 'Paper';
  provider: string;
  duration: string;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  completed: boolean;
  durationHours: number;
  level: SkillLevel;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  title: string;
  level: SkillLevel;
  estimatedDuration: string;
  objectives: string[];
  requiredSkills: string[];
  resources: RoadmapResource[];
  practicalAssignments: string[];
  miniProject: {
    title: string;
    description: string;
  };
  milestones: RoadmapMilestone[];
  fromInterviewGap?: boolean;
}

export type InterviewDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type InterviewCategory =
  | 'Technical Knowledge'
  | 'Problem Solving'
  | 'Communication'
  | 'Behavioral'
  | 'Role-Specific';

export interface InterviewQuestion {
  id: string;
  careerId: CareerId;
  category: InterviewCategory;
  difficulty: InterviewDifficulty;
  prompt: string;
  expectedConcepts: string[];
  sampleStrongHint: string;
}

export type InterviewTypeOption =
  | 'Technical'
  | 'HR'
  | 'Behavioral'
  | 'Coding'
  | 'Full-Stack'
  | 'Custom';

export interface FocusMonitorEvent {
  timestamp: string;
  eventType: 'hidden' | 'blur' | 'visible' | 'focus';
  detail: string;
}

export interface InterviewTurn {
  id: string;
  questionId: string;
  questionPrompt: string;
  category: InterviewCategory | string;
  answerText: string;
  inputMode: 'typed' | 'simulated-voice' | 'live-speech';
  durationSeconds: number;
  answerScore: number;
  relevanceScore: number;
  clarityScore: number;
  structureScore: number;
  correctnessScore?: number;
  problemSolvingScore?: number;
  complexityScore?: number;
  missingConcepts?: string[];
  isFollowUp?: boolean;
  feedbackBullets: string[];
  suggestedImprovement: string;
  identifiedGapSkill?: string;
}

export interface InterviewReport {
  id: string;
  careerId: CareerId;
  careerTitle: string;
  difficulty: InterviewDifficulty;
  category: InterviewCategory | 'Mixed';
  interviewType?: InterviewTypeOption;
  experienceLevel?: string;
  durationMinutes?: number;
  companyName?: string;
  programmingLanguage?: string;
  engineMode?: string;
  completedAt: string;
  overallScore: number;
  // Answer-quality metrics (content & structure)
  technicalKnowledgeScore: number;
  answerRelevanceScore: number;
  communicationClarityScore: number;
  answerStructureScore: number;
  // Speech-based indicators (explicitly separated from content metrics)
  speechIndicators: {
    wordsPerMinute: number;
    paceLabel: 'Measured' | 'Optimal' | 'Fast';
    fillerWordCount: number;
    pauseBalanceLabel: string;
    isSimulated: boolean;
  };
  focusSummary?: {
    hiddenCount: number;
    blurCount: number;
    events: FocusMonitorEvent[];
  };
  strongestResponses: { question: string; whyStrong: string; score: number }[];
  weakestResponses: { question: string; gap: string; score: number }[];
  suggestedImprovements: string[];
  turns: InterviewTurn[];
  roadmapUpdated: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
