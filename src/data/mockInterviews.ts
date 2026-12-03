import { CareerId, InterviewQuestion, InterviewReport } from '../types';

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q-ml-1',
    careerId: 'ai-ml-engineer',
    category: 'Technical Knowledge',
    difficulty: 'Beginner',
    prompt: 'Explain supervised learning and how a model learns from training data.',
    expectedConcepts: ['labeled', 'inputs', 'outputs', 'loss', 'generalize', 'validation'],
    sampleStrongHint:
      'Mention labeled input-output pairs, minimizing a loss function during training, and validating generalization on unseen test data.',
  },
  {
    id: 'q-ml-2',
    careerId: 'ai-ml-engineer',
    category: 'Problem Solving',
    difficulty: 'Intermediate',
    prompt:
      'Your Student Performance Prediction model gets 96% training accuracy but drops to 71% on validation data. How do you diagnose and fix this?',
    expectedConcepts: ['overfitting', 'regularization', 'cross-validation', 'leakage', 'features', 'simplify'],
    sampleStrongHint:
      'Identify overfitting or data leakage, check class balance, apply k-fold CV, regularization, or prune noisy features.',
  },
  {
    id: 'q-ml-3',
    careerId: 'ai-ml-engineer',
    category: 'Role-Specific',
    difficulty: 'Intermediate',
    prompt:
      'How would you move a scikit-learn model from a Jupyter notebook into a reliable production service?',
    expectedConcepts: ['api', 'fastapi', 'docker', 'monitoring', 'drift', 'versioning', 'testing'],
    sampleStrongHint:
      'Wrap inference in a typed API (FastAPI), serialize/version artifacts, containerize with Docker, add schema validation and drift monitoring.',
  },
  {
    id: 'q-ml-4',
    careerId: 'ai-ml-engineer',
    category: 'Behavioral',
    difficulty: 'Beginner',
    prompt:
      'Tell me about a technical project where your first approach failed and how you iterated toward a working solution.',
    expectedConcepts: ['situation', 'problem', 'tested', 'metric', 'learned', 'outcome'],
    sampleStrongHint:
      'Use STAR structure: concise context, concrete bottleneck, hypothesis-driven iteration, and quantified outcome.',
  },
  {
    id: 'q-ml-5',
    careerId: 'ai-ml-engineer',
    category: 'Communication',
    difficulty: 'Intermediate',
    prompt:
      'How would you explain precision vs. recall to a non-technical academic advisor using your Student Performance Prediction project?',
    expectedConcepts: ['false positive', 'false negative', 'missed', 'alert', 'tradeoff', 'student'],
    sampleStrongHint:
      'Frame false negatives as missing at-risk students (recall) vs. false positives as flagging students who do not need intervention (precision).',
  },
  {
    id: 'q-da-1',
    careerId: 'data-analyst',
    category: 'Technical Knowledge',
    difficulty: 'Beginner',
    prompt: 'When would you use a LEFT JOIN vs. an INNER JOIN in SQL, and what happens to aggregate counts?',
    expectedConcepts: ['null', 'unmatched', 'rows', 'left', 'count', 'preserve'],
    sampleStrongHint:
      'Explain preserving unmatched left-table records as NULLs and guarding COUNT(column) vs COUNT(*).',
  },
  {
    id: 'q-da-2',
    careerId: 'data-analyst',
    category: 'Problem Solving',
    difficulty: 'Intermediate',
    prompt:
      'Weekly active learners dropped 14% overnight on Monday. Walk me through how you investigate the root cause.',
    expectedConcepts: ['segment', 'tracking', 'pipeline', 'device', 'cohort', 'funnel'],
    sampleStrongHint:
      'First verify telemetry/ETL pipeline integrity, then slice by platform, cohort, geography, and acquisition channel.',
  },
  {
    id: 'q-sd-1',
    careerId: 'software-developer',
    category: 'Technical Knowledge',
    difficulty: 'Intermediate',
    prompt:
      'In React and TypeScript, how do you prevent unnecessary re-renders and keep complex dashboard state maintainable?',
    expectedConcepts: ['state', 'memo', 'context', 'component', 'derived', 'render'],
    sampleStrongHint:
      'Colocate state, compute derived values instead of duplicating state, split contexts, and profile before memoizing.',
  },
  {
    id: 'q-sd-2',
    careerId: 'software-developer',
    category: 'Problem Solving',
    difficulty: 'Intermediate',
    prompt:
      'A user-facing API endpoint suddenly spikes from 120ms to 3.4s p95 latency. What are your first diagnostic steps?',
    expectedConcepts: ['database', 'query', 'index', 'n+1', 'cache', 'logs', 'profiling'],
    sampleStrongHint:
      'Check DB query plans and N+1 queries, inspect trace spans, verify cache hit ratio, and examine recent deploys.',
  },
];

export function getQuestionsForCareer(careerId: CareerId): InterviewQuestion[] {
  const matched = INTERVIEW_QUESTIONS.filter((q) => q.careerId === careerId);
  if (matched.length >= 4) return matched;
  const fallback = INTERVIEW_QUESTIONS.filter((q) => q.careerId !== careerId);
  return [...matched, ...fallback].slice(0, 5);
}

export const INITIAL_INTERVIEW_REPORT: InterviewReport = {
  id: 'rep-alex-01',
  careerId: 'ai-ml-engineer',
  careerTitle: 'AI/ML Engineer',
  difficulty: 'Intermediate',
  category: 'Mixed',
  completedAt: 'Yesterday, 6:40 PM',
  overallScore: 76,
  technicalKnowledgeScore: 74,
  answerRelevanceScore: 81,
  communicationClarityScore: 79,
  answerStructureScore: 72,
  speechIndicators: {
    wordsPerMinute: 138,
    paceLabel: 'Optimal',
    fillerWordCount: 4,
    pauseBalanceLabel: 'Steady cadence with brief thinking pauses',
    isSimulated: true,
  },
  strongestResponses: [
    {
      question: 'Explain precision vs. recall to a non-technical academic advisor.',
      whyStrong:
        'Used a concrete student-intervention analogy that clearly framed the cost of false negatives vs. false positives.',
      score: 86,
    },
    {
      question: 'Describe a project where your first approach failed.',
      whyStrong: 'Demonstrated ownership and concrete metric improvement from 74% to 89.4% F1.',
      score: 82,
    },
  ],
  weakestResponses: [
    {
      question: 'Explain supervised learning and how a model learns from training data.',
      gap: 'Good intuition and real-world example, but missed explicit discussion of labeled training pairs and loss minimization.',
      score: 68,
    },
    {
      question: 'How would you move a scikit-learn model into a reliable production service?',
      gap: 'Mentioned REST APIs, but did not address containerization, schema validation, or data drift monitoring.',
      score: 69,
    },
  ],
  suggestedImprovements: [
    'Explicitly define labeled input-output pairs and objective/loss optimization when explaining supervised learning.',
    'Add MLOps vocabulary (Docker, FastAPI model versioning, drift alerts) when discussing deployment architecture.',
    'Anchor technical answers with a 3-part structure: Definition → Tradeoff → Concrete Example.',
  ],
  turns: [
    {
      id: 'turn-1',
      questionId: 'q-ml-1',
      questionPrompt: 'Explain supervised learning and how a model learns from training data.',
      category: 'Technical Knowledge',
      answerText:
        'Supervised learning is when a machine learning model learns patterns from historical data to make predictions, like predicting whether a student might struggle in a course based on attendance and quiz scores.',
      inputMode: 'typed',
      durationSeconds: 42,
      answerScore: 68,
      relevanceScore: 80,
      clarityScore: 78,
      structureScore: 66,
      feedbackBullets: [
        'Correct basic explanation.',
        'Good domain-relevant example from your project.',
        'Missing discussion of training labels and loss minimization.',
      ],
      suggestedImprovement:
        'Explain how labeled training data helps a model learn the relationship between inputs and outputs by iteratively minimizing a loss function.',
      identifiedGapSkill: 'Statistics & Linear Algebra',
    },
    {
      id: 'turn-2',
      questionId: 'q-ml-3',
      questionPrompt:
        'How would you move a scikit-learn model from a Jupyter notebook into a reliable production service?',
      category: 'Role-Specific',
      answerText:
        'I would export the trained model file using joblib, build a Python API endpoint around it, and connect it to our web frontend so users get live predictions.',
      inputMode: 'simulated-voice',
      durationSeconds: 51,
      answerScore: 69,
      relevanceScore: 76,
      clarityScore: 77,
      structureScore: 68,
      feedbackBullets: [
        'Correct first step with model serialization and API wrapping.',
        'Missing containerization (Docker), input schema validation, and post-deploy drift monitoring.',
      ],
      suggestedImprovement:
        'Include reproducible environments (Docker), typed request validation (Pydantic/FastAPI), and logging prediction distributions for drift detection.',
      identifiedGapSkill: 'MLOps & Model Deployment',
    },
    {
      id: 'turn-3',
      questionId: 'q-ml-5',
      questionPrompt:
        'How would you explain precision vs. recall to a non-technical academic advisor using your Student Performance Prediction project?',
      category: 'Communication',
      answerText:
        'Recall tells us how many truly struggling students we successfully caught early so nobody slips through the cracks. Precision tells us, out of the students we flagged for extra tutoring, how many actually needed it so we do not overwhelm advisors.',
      inputMode: 'typed',
      durationSeconds: 48,
      answerScore: 86,
      relevanceScore: 88,
      clarityScore: 89,
      structureScore: 84,
      feedbackBullets: [
        'Highly intuitive stakeholder framing with zero unnecessary jargon.',
        'Clearly communicates operational tradeoff between false positives and false negatives.',
      ],
      suggestedImprovement:
        'Consider adding one sentence on tuning the probability threshold depending on advisor capacity.',
    },
  ],
  roadmapUpdated: false,
};
