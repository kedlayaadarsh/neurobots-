export interface PlanBlock {
  period: string;
  title: string;
  focusSkills: string[];
  deliverables: string[];
  assessmentCheckpoint: string;
  interviewPrep: string;
  status: 'completed' | 'in_progress' | 'upcoming' | 'delayed';
}

export interface ReversePlanResult {
  targetRole: string;
  preferredCompanies: string[];
  deadlineMonths: number;
  dailyStudyHours: number;
  totalEstimatedHours: number;
  requiredSkills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  schedule: PlanBlock[];
}

export interface LearningResource {
  id: string;
  title: string;
  skill: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  type:
    | 'YouTube Video'
    | 'YouTube Playlist'
    | 'Online Course'
    | 'Book'
    | 'Official Documentation'
    | 'Coding Practice'
    | 'Article / Tutorial';
  url: string;
  duration: string;
  durationMinutes: number;
  whyRecommended: string;
  outcome: string;
}

export interface ProjectBrief {
  id: string;
  title: string;
  problemStatement: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  skillsRequired: string[];
  technologies: string[];
  estimatedDuration: string;
  objectives: string[];
  milestones: string[];
  deliverables: string[];
  evaluationCriteria: string[];
}

export interface OpportunityItem {
  id: string;
  company: string;
  title: string;
  location: string;
  employmentType: 'Internship' | 'Full-Time' | 'Graduate / Fresher';
  experienceRequirement: string;
  educationRequirement: string;
  targetGraduationYears: string[];
  requiredSkills: string[];
  deadline?: string;
  applicationUrl: string;
  source: string;
  lastVerifiedDate: string;
}

export interface OpportunityMatch {
  opportunity: OpportunityItem;
  overallMatchScore: number;
  skillMatchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  graduationFit: boolean;
  experienceFit: boolean;
  locationFit: string;
  explainableReasons: string[];
  recommendedNextStep: string;
}

export const CURATED_LEARNING_RESOURCES: LearningResource[] = [
  {
    id: 'res-dsa-yt',
    title: 'Data Structures & Algorithms Complete Playlist',
    skill: 'Data Structures & Algorithms',
    difficulty: 'Intermediate',
    type: 'YouTube Playlist',
    url: 'https://www.youtube.com/playlist?list=PL9gnSGHSqcnr_DxHsP7AW9ftq0AtAyYqJ',
    duration: '28h',
    durationMinutes: 1680,
    whyRecommended: 'Builds intuition from recursion and trees to dynamic programming.',
    outcome: 'Solve medium array, tree, and graph interview problems.',
  },
  {
    id: 'res-lc-150',
    title: 'LeetCode Top Interview 150',
    skill: 'Data Structures & Algorithms',
    difficulty: 'Intermediate',
    type: 'Coding Practice',
    url: 'https://leetcode.com/studyplan/top-interview-150/',
    duration: '35h',
    durationMinutes: 2100,
    whyRecommended: 'Targeted coding drills aligned with Google, Microsoft, and Amazon screening rounds.',
    outcome: 'Consistent problem-solving speed under 30-minute timers.',
  },
  {
    id: 'res-hr-java',
    title: 'HackerRank Java & OOP Challenges',
    skill: 'Java / OOP',
    difficulty: 'Beginner',
    type: 'Coding Practice',
    url: 'https://www.hackerrank.com/domains/java',
    duration: '10h',
    durationMinutes: 600,
    whyRecommended: 'Turns Java basics into confident object-oriented class design.',
    outcome: 'Write clean inheritance, interface, and collection code.',
  },
  {
    id: 'res-java-docs',
    title: 'Official Oracle Java Tutorials',
    skill: 'Java / OOP',
    difficulty: 'Beginner',
    type: 'Official Documentation',
    url: 'https://docs.oracle.com/javase/tutorial/',
    duration: '8h',
    durationMinutes: 480,
    whyRecommended: 'Authoritative language reference for collections, generics, and exceptions.',
    outcome: 'Master Java standard library primitives.',
  },
  {
    id: 'res-sqlbolt',
    title: 'SQLBolt Interactive Relational Lessons',
    skill: 'DBMS & SQL',
    difficulty: 'Beginner',
    type: 'Article / Tutorial',
    url: 'https://sqlbolt.com/',
    duration: '4h',
    durationMinutes: 240,
    whyRecommended: 'Hands-on browser drills for JOINs, aggregations, and schema design.',
    outcome: 'Write multi-table analytical and transactional queries.',
  },
  {
    id: 'res-pg-docs',
    title: 'PostgreSQL Official Tutorial — Indexing & Transactions',
    skill: 'DBMS & SQL',
    difficulty: 'Intermediate',
    type: 'Official Documentation',
    url: 'https://www.postgresql.org/docs/current/tutorial.html',
    duration: '6h',
    durationMinutes: 360,
    whyRecommended: 'Covers ACID transactions, B-tree indexes, and query execution fundamentals.',
    outcome: 'Explain normalization, isolation levels, and indexing in interviews.',
  },
  {
    id: 'res-react-learn',
    title: 'React Official Learn Guide',
    skill: 'React & Frontend',
    difficulty: 'Intermediate',
    type: 'Official Documentation',
    url: 'https://react.dev/learn',
    duration: '10h',
    durationMinutes: 600,
    whyRecommended: 'Modern hooks, state modeling, and component composition from React maintainers.',
    outcome: 'Build maintainable interactive TypeScript + React web interfaces.',
  },
  {
    id: 'res-fastapi-docs',
    title: 'FastAPI Official User Guide',
    skill: 'Backend REST APIs',
    difficulty: 'Intermediate',
    type: 'Official Documentation',
    url: 'https://fastapi.tiangolo.com/tutorial/',
    duration: '8h',
    durationMinutes: 480,
    whyRecommended: 'Teaches Pydantic validation, dependency injection, and OpenAPI schema design.',
    outcome: 'Ship typed Python REST services backed by PostgreSQL.',
  },
  {
    id: 'res-cs50-web',
    title: 'Harvard CS50 Web Programming Course',
    skill: 'Backend REST APIs',
    difficulty: 'Intermediate',
    type: 'Online Course',
    url: 'https://cs50.harvard.edu/web/',
    duration: '24h',
    durationMinutes: 1440,
    whyRecommended: 'Connects HTML/CSS/JS fundamentals with backend APIs and SQL persistence.',
    outcome: 'Full-stack web application architecture fluency.',
  },
  {
    id: 'res-grokking-book',
    title: 'Grokking Algorithms (Manning Reference)',
    skill: 'Data Structures & Algorithms',
    difficulty: 'Beginner',
    type: 'Book',
    url: 'https://www.manning.com/books/grokking-algorithms',
    duration: '12h',
    durationMinutes: 720,
    whyRecommended: 'Visual walkthrough of recursion, BFS/DFS, and shortest-path algorithms.',
    outcome: 'Strong mental models before timed coding challenges.',
  },
];

export const CURATED_PROJECT_BRIEFS: ProjectBrief[] = [
  {
    id: 'proj-job-rec',
    title: 'AI-Powered Job Recommendation System',
    problemStatement:
      'Students struggle to filter hundreds of internships by actual skill overlap and graduation eligibility.',
    difficulty: 'Intermediate',
    skillsRequired: ['Python', 'Machine Learning', 'Backend REST APIs', 'DBMS & SQL'],
    technologies: ['Python', 'FastAPI', 'scikit-learn', 'PostgreSQL', 'React'],
    estimatedDuration: '3 weeks',
    objectives: [
      'Ingest structured student profiles and job listings.',
      'Compute explainable weighted skill matching scores.',
      'Expose ranked recommendations via FastAPI and React UI.',
    ],
    milestones: [
      'Understand the problem and define matching rubric',
      'Collect or curate a structured job & skill dataset',
      'Preprocess skills and normalize aliases',
      'Build the explainable recommendation engine',
      'Create FastAPI REST endpoints with Pydantic',
      'Develop React + TypeScript comparison UI',
      'Write pytest and UI verification checks',
      'Deploy backend and frontend previews',
      'Publish clean GitHub documentation and architecture diagram',
    ],
    deliverables: ['Public GitHub repository', 'Architecture README', 'API demo screenshot'],
    evaluationCriteria: [
      'Skill relevance & matching explainability',
      'Clean API contracts & error handling',
      'Documentation clarity',
    ],
  },
  {
    id: 'proj-dsa-dbms-coach',
    title: 'Real-Time DSA & DBMS Mock Interview Tracker',
    problemStatement:
      'Second-year engineering students lack structured tracking of weak CS topics across mock rounds.',
    difficulty: 'Intermediate',
    skillsRequired: ['React & Frontend', 'DBMS & SQL', 'Data Structures & Algorithms'],
    technologies: ['React', 'TypeScript', 'FastAPI', 'PostgreSQL / SQLite'],
    estimatedDuration: '2 weeks',
    objectives: [
      'Track timed coding and DBMS theory answers.',
      'Surface weak topic trends and trigger adaptive revision sprints.',
    ],
    milestones: [
      'Model question bank and attempt schema',
      'Build timed question interface',
      'Store session analytics in SQL database',
      'Plot topic mastery trends',
      'Publish GitHub README with setup steps',
    ],
    deliverables: ['Working web app', 'SQL schema file', 'GitHub walkthrough'],
    evaluationCriteria: ['Database normalization', 'Frontend state clarity', 'Completeness'],
  },
];

export const CURATED_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp-google-step',
    company: 'Google',
    title: 'Software Engineering Intern (STEP / Summer)',
    location: 'Bengaluru / Hyderabad (Hybrid)',
    employmentType: 'Internship',
    experienceRequirement: '0–1 years (Enrolled B.Tech/B.S.)',
    educationRequirement: 'B.Tech / B.S. in Computer Science',
    targetGraduationYears: ['2027', '2028'],
    requiredSkills: ['Python', 'Java / OOP', 'Data Structures & Algorithms', 'Problem Solving'],
    deadline: '2026-12-20',
    applicationUrl: 'https://www.google.com/about/careers/applications/',
    source: 'Curated Official Career Catalog (Mock Demo)',
    lastVerifiedDate: '2026-12-03',
  },
  {
    id: 'opp-ms-intern',
    company: 'Microsoft',
    title: 'Software Engineer Intern — Cloud & AI Systems',
    location: 'Hyderabad / Hybrid',
    employmentType: 'Internship',
    experienceRequirement: '0–1 years (2nd–3rd Year Students)',
    educationRequirement: 'B.Tech / B.E. Computer Science',
    targetGraduationYears: ['2027', '2028'],
    requiredSkills: ['Python', 'Data Structures & Algorithms', 'DBMS & SQL', 'React & Frontend'],
    deadline: '2026-12-28',
    applicationUrl: 'https://careers.microsoft.com/',
    source: 'Curated Official Career Catalog (Mock Demo)',
    lastVerifiedDate: '2026-12-03',
  },
  {
    id: 'opp-amazon-sde',
    company: 'Amazon',
    title: 'SDE Intern — Core Services',
    location: 'Bengaluru / Chennai',
    employmentType: 'Internship',
    experienceRequirement: '0–1 years',
    educationRequirement: "Bachelor's in CS / IT",
    targetGraduationYears: ['2027', '2028'],
    requiredSkills: ['Java / OOP', 'Data Structures & Algorithms', 'DBMS & SQL', 'Operating Systems'],
    deadline: '2027-01-10',
    applicationUrl: 'https://www.amazon.jobs/',
    source: 'Curated Official Career Catalog (Mock Demo)',
    lastVerifiedDate: '2026-12-03',
  },
  {
    id: 'opp-vervestack',
    company: 'VerveStack AI (Startup)',
    title: 'Junior Full-Stack & AI Product Intern',
    location: 'Remote (India / Global)',
    employmentType: 'Internship',
    experienceRequirement: '2+ portfolio projects',
    educationRequirement: 'Any CS / Engineering student',
    targetGraduationYears: ['2026', '2027', '2028'],
    requiredSkills: ['Python', 'HTML', 'CSS', 'SQL', 'React & Frontend', 'Backend REST APIs'],
    deadline: '2026-12-18',
    applicationUrl: 'https://remotive.com/',
    source: 'Curated Startup Feed (Mock Demo)',
    lastVerifiedDate: '2026-12-03',
  },
  {
    id: 'opp-atlassian-grad',
    company: 'Atlassian',
    title: 'Associate Software Engineer (Graduate 2027)',
    location: 'Bengaluru (Hybrid)',
    employmentType: 'Graduate / Fresher',
    experienceRequirement: '0–1 years (New Graduate)',
    educationRequirement: 'B.Tech / B.E. CS',
    targetGraduationYears: ['2026', '2027'],
    requiredSkills: ['Java / OOP', 'Data Structures & Algorithms', 'React & Frontend', 'Backend REST APIs', 'DBMS & SQL'],
    deadline: '2027-02-01',
    applicationUrl: 'https://www.atlassian.com/company/careers',
    source: 'Curated Graduate Hiring Catalog (Mock Demo)',
    lastVerifiedDate: '2026-12-03',
  },
  {
    id: 'opp-scaleflow',
    company: 'ScaleFlow Labs',
    title: 'Entry-Level Backend & ML Engineer',
    location: 'Bengaluru / Hybrid',
    employmentType: 'Full-Time',
    experienceRequirement: '0–2 years',
    educationRequirement: 'B.Tech / M.S. in CS or AI',
    targetGraduationYears: ['2025', '2026'],
    requiredSkills: ['Python', 'Machine Learning', 'Backend REST APIs', 'DBMS & SQL'],
    applicationUrl: 'https://boards.greenhouse.io/',
    source: 'Curated Full-Time Catalog (Mock Demo)',
    lastVerifiedDate: '2026-12-03',
  },
];

export function computeReverseCareerPlan(params: {
  targetRole: string;
  preferredCompanies: string[];
  currentSkills: string[];
  deadlineMonths: number;
  dailyStudyHours: number;
}): ReversePlanResult {
  const requiredSkills = [
    'Python',
    'Java / OOP',
    'Data Structures & Algorithms',
    'DBMS & SQL',
    'Operating Systems & Networks',
    'React & Frontend',
    'Backend REST APIs',
    'System Design Basics',
  ];

  const ownedLower = params.currentSkills.map((s) => s.trim().toLowerCase());
  const matchedSkills = requiredSkills.filter((req) =>
    ownedLower.some((o) => req.toLowerCase().includes(o) || o.includes(req.toLowerCase()))
  );
  const missingSkills = requiredSkills.filter((req) => !matchedSkills.includes(req));

  const m = params.deadlineMonths;
  const step = Math.max(1, Math.floor(m / 6));
  const span = (idx: number) => {
    const s = idx * step + 1;
    const e = idx === 5 ? m : Math.min(m, (idx + 1) * step);
    return s < e ? `Months ${s}–${e}` : `Month ${s}`;
  };

  const schedule: PlanBlock[] = [
    {
      period: span(0),
      title: 'Programming Fundamentals & OOP',
      focusSkills: requiredSkills.slice(0, 2),
      deliverables: ['Clean OOP problem-set repo', 'Core language syntax benchmark'],
      assessmentCheckpoint: 'OOP & language fluency check',
      interviewPrep: '15-minute live code walkthrough',
      status: matchedSkills.length >= 2 ? 'completed' : 'in_progress',
    },
    {
      period: span(1),
      title: 'DSA, DBMS, OS & Computer Networks',
      focusSkills: ['Data Structures & Algorithms', 'DBMS & SQL', 'Operating Systems & Networks'],
      deliverables: ['100 structured DSA problems', 'Normalized PostgreSQL schema lab'],
      assessmentCheckpoint: 'Timed DSA + SQL + Core CS checkpoint',
      interviewPrep: 'Complexity analysis & SQL join explanation drills',
      status: 'in_progress',
    },
    {
      period: span(2),
      title: 'Frontend & Backend Development',
      focusSkills: ['React & Frontend', 'Backend REST APIs'],
      deliverables: ['Typed FastAPI + React full-stack prototype', 'Automated API tests'],
      assessmentCheckpoint: 'REST contract & React state audit',
      interviewPrep: 'Project architecture explanation round',
      status: 'upcoming',
    },
    {
      period: span(3),
      title: 'Practical Projects & GitHub Portfolio',
      focusSkills: missingSkills.slice(0, 2).length ? missingSkills.slice(0, 2) : ['Backend REST APIs'],
      deliverables: ['2 end-to-end projects submitted in Project Lab', 'Evidence Graph updated'],
      assessmentCheckpoint: 'Project rubric & documentation review',
      interviewPrep: 'Behavioral STAR + project tradeoff mock',
      status: 'upcoming',
    },
    {
      period: span(4),
      title: 'Advanced DSA & Technical Interviews',
      focusSkills: ['Data Structures & Algorithms', 'System Design Basics'],
      deliverables: ['3 timed SkillSight AI Mock Interviews', 'Adaptive weak-topic revision'],
      assessmentCheckpoint: 'Mock interview readiness >= 80%',
      interviewPrep: 'Company-style coding + system design rounds',
      status: 'upcoming',
    },
    {
      period: span(5),
      title: 'Company-Specific Prep & Applications',
      focusSkills: ['Company Prep', 'Interview Communication'],
      deliverables: [
        `Tailored applications for ${params.preferredCompanies.slice(0, 3).join(', ')}`,
        'Final resume verification',
      ],
      assessmentCheckpoint: 'Final pre-application readiness gate',
      interviewPrep: 'HR + Hiring Manager simulation',
      status: 'upcoming',
    },
  ];

  return {
    targetRole: params.targetRole,
    preferredCompanies: params.preferredCompanies,
    deadlineMonths: m,
    dailyStudyHours: params.dailyStudyHours,
    totalEstimatedHours: Math.round(m * 30 * params.dailyStudyHours * 0.85),
    requiredSkills,
    matchedSkills,
    missingSkills,
    schedule,
  };
}

export function matchOpportunitiesToStudent(
  studentSkills: string[],
  graduationYear: string,
  preferredLocation: string
): OpportunityMatch[] {
  const owned = studentSkills.map((s) => s.trim().toLowerCase());
  return CURATED_OPPORTUNITIES.map((opp) => {
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];
    opp.requiredSkills.forEach((req) => {
      const rl = req.toLowerCase();
      if (owned.some((o) => rl.includes(o) || o.includes(rl))) {
        matchedSkills.push(req);
      } else {
        missingSkills.push(req);
      }
    });
    const skillMatchScore = Math.round(
      (matchedSkills.length / Math.max(1, opp.requiredSkills.length)) * 100
    );
    const graduationFit =
      opp.targetGraduationYears.includes(graduationYear) || opp.employmentType === 'Internship';
    const experienceFit =
      opp.employmentType === 'Internship' || opp.experienceRequirement.includes('0');
    const locationFit =
      opp.location.toLowerCase().includes(preferredLocation.toLowerCase()) ||
      opp.location.toLowerCase().includes('remote')
        ? 'Strong fit'
        : 'Hybrid / Relocation';

    const overallMatchScore = Math.min(
      96,
      Math.max(
        28,
        Math.round(skillMatchScore * 0.72 + (graduationFit ? 15 : 4) + (experienceFit ? 10 : 2))
      )
    );

    return {
      opportunity: opp,
      overallMatchScore,
      skillMatchScore,
      matchedSkills,
      missingSkills,
      graduationFit,
      experienceFit,
      locationFit,
      explainableReasons: [
        `Matched ${matchedSkills.length} of ${opp.requiredSkills.length} required skills (${matchedSkills.join(', ') || 'none yet'}).`,
        `Graduation target (${graduationYear}) ${graduationFit ? 'matches' : 'may fall outside'} ${opp.targetGraduationYears.join(', ')}.`,
        `Location assessment: ${locationFit} (${opp.location}).`,
      ],
      recommendedNextStep:
        missingSkills.length > 0
          ? `Learn ${missingSkills.slice(0, 2).join(' & ')} in Learning Resources before applying.`
          : 'Core skills align — tailor your project summary and apply.',
    };
  }).sort((a, b) => b.overallMatchScore - a.overallMatchScore);
}
