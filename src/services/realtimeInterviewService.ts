import {
  FocusMonitorEvent,
  InterviewDifficulty,
  InterviewReport,
  InterviewTurn,
  InterviewTypeOption,
} from '../types';
import { CAREER_BY_ID } from '../data/mockCareers';

export interface RealtimeInterviewSetup {
  studentId: string;
  studentName: string;
  interviewType: InterviewTypeOption;
  targetCareerId: keyof typeof CAREER_BY_ID;
  targetRole: string;
  experienceLevel: string;
  durationMinutes: 15 | 30 | 45;
  difficulty: InterviewDifficulty;
  programmingLanguage: string;
  companyName: string;
  resumeFileName: string;
  resumeSummary: string;
  jobDescription: string;
  customFocus: string;
  studentSkills: string[];
  skillGaps: string[];
}

export interface DynamicQuestion {
  id: string;
  prompt: string;
  category: string;
  difficulty: InterviewDifficulty;
  expectedConcepts: string[];
  isFollowUp: boolean;
}

export interface TurnEvaluationResult {
  turn: InterviewTurn;
  nextDifficulty: InterviewDifficulty;
  nextQuestion: DynamicQuestion;
  engineSource: 'FastAPI Backend' | 'Browser Adaptive Fallback';
}

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL ??
  'http://127.0.0.1:8000';

export async function createLiveKitVoiceToken(params: {
  sessionId: string;
  setup: RealtimeInterviewSetup;
  firstQuestion: DynamicQuestion;
}): Promise<{ serverUrl: string; token: string; roomName: string; identity: string }> {
  const { sessionId, setup, firstQuestion } = params;
  const response = await fetch(`${API_BASE}/api/interview/livekit-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session_id: sessionId,
      setup: {
        student_id: setup.studentId,
        student_name: setup.studentName,
        interview_type: setup.interviewType,
        target_role: setup.targetRole,
        experience_level: setup.experienceLevel,
        duration_minutes: setup.durationMinutes,
        difficulty: setup.difficulty,
        programming_language: setup.programmingLanguage,
        company_name: setup.companyName,
        resume_summary: setup.resumeSummary,
        job_description_summary: setup.jobDescription,
        custom_focus: setup.customFocus,
        student_skills: setup.studentSkills,
        skill_gaps: setup.skillGaps,
      },
      first_question: {
        id: firstQuestion.id,
        prompt: firstQuestion.prompt,
        category: firstQuestion.category,
        difficulty: firstQuestion.difficulty,
        expected_concepts: firstQuestion.expectedConcepts,
        is_follow_up: firstQuestion.isFollowUp,
      },
    }),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.detail || 'Could not connect to the LiveKit voice room.');
  }
  const data = await response.json();
  return {
    serverUrl: data.server_url,
    token: data.token,
    roomName: data.room_name,
    identity: data.identity,
  };
}

const LOCAL_QUESTION_POOL: Record<string, Omit<DynamicQuestion, 'isFollowUp'>[]> = {
  Technical: [
    {
      id: 'tech-ds-1',
      category: 'Technical Knowledge',
      difficulty: 'Beginner',
      prompt:
        'Compare arrays and hash maps for lookup and insertion. When would you choose one over the other?',
      expectedConcepts: ['o(1)', 'o(n)', 'index', 'collision', 'memory', 'lookup'],
    },
    {
      id: 'tech-dbms-1',
      category: 'DBMS',
      difficulty: 'Intermediate',
      prompt:
        'Explain ACID properties in relational databases and why indexing speeds up SELECT queries but slows down writes.',
      expectedConcepts: ['atomicity', 'consistency', 'isolation', 'durability', 'b-tree', 'write'],
    },
    {
      id: 'tech-api-1',
      category: 'Technical Knowledge',
      difficulty: 'Intermediate',
      prompt:
        'How do you design idempotent REST APIs and handle validation errors cleanly between frontend and backend?',
      expectedConcepts: ['status', 'validation', 'schema', 'idempotent', 'retry', 'json'],
    },
    {
      id: 'tech-scale-1',
      category: 'Problem Solving',
      difficulty: 'Advanced',
      prompt:
        'Your query endpoint p95 latency spikes from 90ms to 3 seconds under load. Walk through your systematic diagnosis.',
      expectedConcepts: ['index', 'n+1', 'cache', 'profiling', 'connection', 'explain'],
    },
  ],
  Coding: [
    {
      id: 'code-twosum-1',
      category: 'DSA',
      difficulty: 'Beginner',
      prompt:
        'Walk through how you would find two numbers in an unsorted array that sum to a target, including time and space complexity.',
      expectedConcepts: ['hash', 'complement', 'o(n)', 'space', 'loop', 'edge'],
    },
    {
      id: 'code-sliding-1',
      category: 'DSA',
      difficulty: 'Intermediate',
      prompt:
        'How does the sliding window technique optimize substring or subarray problems from quadratic to linear time?',
      expectedConcepts: ['pointer', 'window', 'o(n)', 'shrink', 'expand', 'map'],
    },
    {
      id: 'code-graph-1',
      category: 'DSA',
      difficulty: 'Advanced',
      prompt:
        'When solving shortest-path or dependency ordering problems, how do you decide between BFS, DFS, and topological sort?',
      expectedConcepts: ['queue', 'cycle', 'unweighted', 'indegree', 'stack', 'o(v+e)'],
    },
  ],
  'Full-Stack': [
    {
      id: 'fs-state-1',
      category: 'Programming',
      difficulty: 'Intermediate',
      prompt:
        'In React and TypeScript, how do you structure server state vs. local UI state to avoid redundant re-renders?',
      expectedConcepts: ['state', 'context', 'memo', 'fetch', 'derived', 'loading'],
    },
    {
      id: 'fs-auth-1',
      category: 'Role-Specific',
      difficulty: 'Intermediate',
      prompt:
        'Walk through how authentication tokens, CORS, and input validation protect a React + FastAPI application.',
      expectedConcepts: ['jwt', 'httponly', 'cors', 'validation', 'secret', 'middleware'],
    },
  ],
  HR: [
    {
      id: 'hr-intro-1',
      category: 'HR',
      difficulty: 'Beginner',
      prompt:
        'Tell me about your background, your proudest academic project, and why this role aligns with your next 12 months.',
      expectedConcepts: ['project', 'learn', 'team', 'goal', 'impact', 'role'],
    },
    {
      id: 'hr-growth-1',
      category: 'HR',
      difficulty: 'Intermediate',
      prompt:
        'Tell me about constructive feedback you received on a project or coursework and how you acted on it.',
      expectedConcepts: ['feedback', 'action', 'changed', 'result', 'learned', 'team'],
    },
  ],
  Behavioral: [
    {
      id: 'beh-bug-1',
      category: 'Behavioral',
      difficulty: 'Beginner',
      prompt:
        'Describe a time a technical approach failed close to a deadline. What was the situation, your action, and the measurable result?',
      expectedConcepts: ['situation', 'action', 'result', 'debug', 'tested', 'metric'],
    },
    {
      id: 'beh-conflict-1',
      category: 'Behavioral',
      difficulty: 'Intermediate',
      prompt:
        'Tell me about a disagreement within a project team on architecture or scope and how you resolved it professionally.',
      expectedConcepts: ['tradeoff', 'listened', 'data', 'compromise', 'outcome', 'team'],
    },
  ],
};

function stepDifficulty(current: InterviewDifficulty, score: number): InterviewDifficulty {
  const order: InterviewDifficulty[] = ['Beginner', 'Intermediate', 'Advanced'];
  const idx = order.indexOf(current);
  if (score >= 82 && idx < 2) return order[idx + 1];
  if (score < 60 && idx > 0) return order[idx - 1];
  return order[idx];
}

export async function startRealtimeSession(setup: RealtimeInterviewSetup): Promise<{
  sessionId: string;
  greeting: string;
  firstQuestion: DynamicQuestion;
  engineSource: 'FastAPI Backend' | 'Browser Adaptive Fallback';
}> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`${API_BASE}/api/interview/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        student_id: setup.studentId,
        student_name: setup.studentName,
        interview_type: setup.interviewType,
        target_role: setup.targetRole,
        experience_level: setup.experienceLevel,
        duration_minutes: setup.durationMinutes,
        difficulty: setup.difficulty,
        programming_language: setup.programmingLanguage,
        company_name: setup.companyName,
        resume_summary: setup.resumeSummary,
        job_description_summary: setup.jobDescription,
        custom_focus: setup.customFocus,
        student_skills: setup.studentSkills,
        skill_gaps: setup.skillGaps,
      }),
    });
    window.clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      return {
        sessionId: data.session_id,
        greeting: data.opening_greeting,
        firstQuestion: {
          id: data.first_question.id,
          prompt: data.first_question.prompt,
          category: data.first_question.category,
          difficulty: data.first_question.difficulty,
          expectedConcepts: data.first_question.expected_concepts,
          isFollowUp: Boolean(data.first_question.is_follow_up),
        },
        engineSource: 'FastAPI Backend',
      };
    }
  } catch {
    // Graceful browser adaptive fallback when FastAPI isn't running locally
  }

  const firstName = setup.studentName.split(' ')[0];
  const companyNote = setup.companyName.trim() ? ` focused on ${setup.companyName.trim()}` : '';
  const greeting = `Hello ${firstName}, welcome to your ${setup.durationMinutes}-minute ${setup.interviewType} interview for ${setup.targetRole}${companyNote}. Speak naturally; I will evaluate each response and adapt follow-up questions in real time.`;

  let firstQuestion: DynamicQuestion;
  if (setup.interviewType === 'Custom' && setup.customFocus.trim()) {
    firstQuestion = {
      id: 'custom-open-1',
      category: 'Role-Specific',
      difficulty: setup.difficulty,
      prompt: `Let's start with your custom focus (${setup.customFocus.trim()}). Walk through a concrete technical or project problem you solved for ${setup.targetRole}.`,
      expectedConcepts: ['architecture', 'tradeoff', 'complexity', 'testing', 'example'],
      isFollowUp: false,
    };
  } else if (
    setup.skillGaps.length > 0 &&
    ['Technical', 'Coding', 'Full-Stack'].includes(setup.interviewType)
  ) {
    const gap = setup.skillGaps[0];
    firstQuestion = {
      id: `gap-open-${gap.toLowerCase().replace(/\W+/g, '-')}`,
      category: 'Role-Specific',
      difficulty: setup.difficulty,
      prompt: `From your SkillSight profile, you are building depth in ${gap} for ${setup.targetRole}. Using ${setup.programmingLanguage} or system design principles, how would you apply ${gap} cleanly in production?`,
      expectedConcepts: ['example', 'tradeoff', 'performance', 'validation', 'structure'],
      isFollowUp: false,
    };
  } else {
    const pool = LOCAL_QUESTION_POOL[setup.interviewType] ?? LOCAL_QUESTION_POOL.Technical;
    const picked = pool.find((q) => q.difficulty === setup.difficulty) ?? pool[0];
    const prompt =
      setup.interviewType === 'Coding'
        ? `Using ${setup.programmingLanguage}, ${picked.prompt[0].toLowerCase()}${picked.prompt.slice(1)}`
        : picked.prompt;
    firstQuestion = { ...picked, prompt, isFollowUp: false };
  }

  return {
    sessionId: `int-${Date.now().toString(36)}`,
    greeting,
    firstQuestion,
    engineSource: 'Browser Adaptive Fallback',
  };
}

export async function evaluateRealtimeTurn(params: {
  sessionId: string;
  setup: RealtimeInterviewSetup;
  currentQuestion: DynamicQuestion;
  answerText: string;
  inputMode: 'typed' | 'live-speech';
  durationSeconds: number;
  askedIds: string[];
  previousScores: number[];
}): Promise<TurnEvaluationResult> {
  const {
    sessionId,
    setup,
    currentQuestion,
    answerText,
    inputMode,
    durationSeconds,
    askedIds,
    previousScores,
  } = params;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2800);
    const res = await fetch(`${API_BASE}/api/interview/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        session_id: sessionId,
        setup: {
          student_id: setup.studentId,
          student_name: setup.studentName,
          interview_type: setup.interviewType,
          target_role: setup.targetRole,
          experience_level: setup.experienceLevel,
          duration_minutes: setup.durationMinutes,
          difficulty: setup.difficulty,
          programming_language: setup.programmingLanguage,
          company_name: setup.companyName,
          custom_focus: setup.customFocus,
          student_skills: setup.studentSkills,
          skill_gaps: setup.skillGaps,
        },
        current_question: {
          id: currentQuestion.id,
          prompt: currentQuestion.prompt,
          category: currentQuestion.category,
          difficulty: currentQuestion.difficulty,
          expected_concepts: currentQuestion.expectedConcepts,
          is_follow_up: currentQuestion.isFollowUp,
        },
        answer_text: answerText,
        duration_seconds: durationSeconds,
        asked_question_ids: askedIds,
        previous_scores: previousScores,
      }),
    });
    window.clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const turn: InterviewTurn = {
        id: `turn-${Date.now()}`,
        questionId: currentQuestion.id,
        questionPrompt: currentQuestion.prompt,
        category: currentQuestion.category,
        answerText,
        inputMode,
        durationSeconds,
        answerScore: data.overall_turn_score,
        relevanceScore: data.relevance_score,
        clarityScore: data.clarity_score,
        structureScore: data.structure_score,
        correctnessScore: data.correctness_score,
        problemSolvingScore: data.problem_solving_score,
        complexityScore: data.complexity_score,
        missingConcepts: data.missing_concepts,
        isFollowUp: currentQuestion.isFollowUp,
        feedbackBullets: data.feedback_bullets,
        suggestedImprovement: data.suggested_improvement,
        identifiedGapSkill: data.missing_concepts?.[0]
          ? String(data.missing_concepts[0]).toUpperCase()
          : undefined,
      };
      return {
        turn,
        nextDifficulty: data.next_difficulty,
        nextQuestion: {
          id: data.next_question.id,
          prompt: data.next_question.prompt,
          category: data.next_question.category,
          difficulty: data.next_question.difficulty,
          expectedConcepts: data.next_question.expected_concepts,
          isFollowUp: Boolean(data.next_question.is_follow_up),
        },
        engineSource: 'FastAPI Backend',
      };
    }
  } catch {
    // Fallback to browser adaptive evaluator
  }

  const lower = answerText.toLowerCase();
  const wordCount = answerText.trim().split(/\s+/).filter(Boolean).length;
  const matched = currentQuestion.expectedConcepts.filter((c) => lower.includes(c.toLowerCase()));
  const missing = currentQuestion.expectedConcepts.filter((c) => !lower.includes(c.toLowerCase()));

  const coverage = matched.length / Math.max(1, Math.min(4, currentQuestion.expectedConcepts.length));
  const lengthFactor = wordCount >= 30 ? 1.0 : wordCount >= 16 ? 0.85 : 0.55;

  const relevanceScore = Math.min(96, Math.round(56 + coverage * 36 * lengthFactor));
  const correctnessScore = Math.min(96, Math.round(54 + coverage * 38 * lengthFactor));
  const clarityScore = Math.min(
    95,
    Math.round(60 + (wordCount >= 22 ? 24 : 12) + (answerText.includes('.') ? 6 : 0))
  );
  const structureScore = Math.min(
    94,
    Math.round(55 + (wordCount >= 25 ? 22 : 10) + (matched.length >= 2 ? 12 : 4))
  );
  const problemSolvingScore = Math.min(
    95,
    Math.round(56 + coverage * 34 + (lower.includes('example') || lower.includes('because') ? 6 : 0))
  );
  const hasComplexity = ['o(', 'time', 'space', 'latency', 'scale', 'index'].some((t) =>
    lower.includes(t)
  );
  const complexityScore = hasComplexity ? 84 : 58;
  const answerScore = Math.round(
    relevanceScore * 0.28 + correctnessScore * 0.28 + clarityScore * 0.22 + structureScore * 0.22
  );

  const nextDifficulty = stepDifficulty(currentQuestion.difficulty, answerScore);
  const feedbackBullets: string[] = [
    matched.length > 0
      ? `Covered key concept(s): ${matched.slice(0, 3).join(', ')}.`
      : 'Response stayed high-level; include specific mechanisms or concrete steps.',
    setup.interviewType === 'HR' || setup.interviewType === 'Behavioral'
      ? wordCount >= 25
        ? 'Clear STAR narrative structure and professional phrasing.'
        : 'Add concrete Situation, Action, and measurable Result details.'
      : hasComplexity
      ? 'Explicitly discussed complexity or runtime tradeoffs.'
      : 'Mention time/space complexity or runtime tradeoffs to deepen your technical answer.',
  ];
  if (missing.length > 0) {
    feedbackBullets.push(`Missing concept(s): ${missing.slice(0, 2).join(', ')}.`);
  }

  const suggestedImprovement =
    missing.length > 0
      ? `Address ${missing.slice(0, 2).join(' and ')} explicitly with a brief practical example.`
      : 'Strong structured response — continue backing claims with metrics or complexity bounds.';

  // Build contextual follow-up or next unasked question
  let nextQuestion: DynamicQuestion;
  const nextAsked = new Set([...askedIds, currentQuestion.id]);
  if (!currentQuestion.isFollowUp && (answerScore < 76 || missing.length > 0)) {
    const focus = missing[0] ?? 'edge cases';
    const snippet = answerText.trim().split(/\s+/).slice(0, 9).join(' ');
    nextQuestion = {
      id: `followup-${currentQuestion.id}-${nextAsked.size}`,
      category: currentQuestion.category,
      difficulty: nextDifficulty,
      prompt:
        setup.interviewType === 'HR' || setup.interviewType === 'Behavioral'
          ? `Follow-up on what you shared ("${snippet}..."): what specific action did you personally lead, and what measurable outcome or ${focus} resulted?`
          : `Follow-up on your point ("${snippet}..."): how does ${focus} affect correctness or complexity here, and what example illustrates it?`,
      expectedConcepts: [focus, 'complexity', 'example', 'tradeoff', 'outcome'],
      isFollowUp: true,
    };
  } else {
    const combined = [
      ...(LOCAL_QUESTION_POOL[setup.interviewType] ?? LOCAL_QUESTION_POOL.Technical),
      ...LOCAL_QUESTION_POOL.Technical,
      ...LOCAL_QUESTION_POOL.Behavioral,
    ].filter((q) => !nextAsked.has(q.id));

    const picked = combined.find((q) => q.difficulty === nextDifficulty) ?? combined[0];
    if (picked) {
      nextQuestion = {
        ...picked,
        difficulty: nextDifficulty,
        prompt:
          setup.interviewType === 'Coding'
            ? `In ${setup.programmingLanguage}, ${picked.prompt[0].toLowerCase()}${picked.prompt.slice(1)}`
            : picked.prompt,
        isFollowUp: false,
      };
    } else {
      nextQuestion = {
        id: `proj-deep-${nextAsked.size}`,
        category: 'Project Explanation',
        difficulty: nextDifficulty,
        prompt: `For ${setup.targetRole}, describe the hardest technical tradeoff in one of your portfolio projects and how you validated the outcome.`,
        expectedConcepts: ['tradeoff', 'database', 'api', 'testing', 'outcome'],
        isFollowUp: false,
      };
    }
  }

  return {
    turn: {
      id: `turn-${Date.now()}`,
      questionId: currentQuestion.id,
      questionPrompt: currentQuestion.prompt,
      category: currentQuestion.category,
      answerText,
      inputMode,
      durationSeconds,
      answerScore,
      relevanceScore,
      clarityScore,
      structureScore,
      correctnessScore,
      problemSolvingScore,
      complexityScore,
      missingConcepts: missing.slice(0, 3),
      isFollowUp: currentQuestion.isFollowUp,
      feedbackBullets,
      suggestedImprovement,
      identifiedGapSkill: missing[0] ? missing[0].toUpperCase() : undefined,
    },
    nextDifficulty,
    nextQuestion,
    engineSource: 'Browser Adaptive Fallback',
  };
}

export async function finalizeRealtimeReport(params: {
  sessionId: string;
  setup: RealtimeInterviewSetup;
  turns: InterviewTurn[];
  focusEvents: FocusMonitorEvent[];
  engineSource: string;
}): Promise<InterviewReport> {
  const { sessionId, setup, turns, focusEvents, engineSource } = params;
  const avg = (nums: number[]) =>
    nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 72;

  const overallScore = avg(turns.map((t) => t.answerScore));
  const technicalKnowledgeScore = avg(
    turns.map((t) => t.correctnessScore ?? t.answerScore)
  );
  const answerRelevanceScore = avg(turns.map((t) => t.relevanceScore));
  const communicationClarityScore = avg(turns.map((t) => t.clarityScore));
  const answerStructureScore = avg(turns.map((t) => t.structureScore));

  const sorted = [...turns].sort((a, b) => b.answerScore - a.answerScore);
  const fillerWordCount = turns.reduce((acc, t) => {
    const m = t.answerText.toLowerCase().match(/\b(um|uh|like|basically|actually)\b/g);
    return acc + (m ? m.length : 0);
  }, 0);

  const hiddenCount = focusEvents.filter((e) => e.eventType === 'hidden').length;
  const blurCount = focusEvents.filter((e) => e.eventType === 'blur').length;

  let report: InterviewReport = {
    id: sessionId,
    careerId: setup.targetCareerId,
    careerTitle: setup.targetRole,
    difficulty: setup.difficulty,
    category: 'Mixed',
    interviewType: setup.interviewType,
    experienceLevel: setup.experienceLevel,
    durationMinutes: setup.durationMinutes,
    companyName: setup.companyName || undefined,
    programmingLanguage: setup.programmingLanguage,
    engineMode: engineSource,
    completedAt: 'Just now',
    overallScore,
    technicalKnowledgeScore,
    answerRelevanceScore,
    communicationClarityScore,
    answerStructureScore,
    speechIndicators: {
      wordsPerMinute: null,
      paceLabel: 'Unavailable',
      fillerWordCount,
      pauseBalanceLabel: 'LiveKit transcripts do not include word timing here, so speaking pace and pauses are not scored.',
      isSimulated: false,
    },
    focusSummary: {
      hiddenCount,
      blurCount,
      events: focusEvents,
    },
    strongestResponses: sorted.slice(0, 2).map((t) => ({
      question: t.questionPrompt,
      whyStrong: t.feedbackBullets[0] ?? 'Clear structured reasoning.',
      score: t.answerScore,
    })),
    weakestResponses: [...sorted]
      .reverse()
      .slice(0, 2)
      .map((t) => ({
        question: t.questionPrompt,
        gap: t.feedbackBullets[t.feedbackBullets.length - 1] ?? t.suggestedImprovement,
        score: t.answerScore,
      })),
    suggestedImprovements: Array.from(new Set(turns.map((t) => t.suggestedImprovement))).slice(0, 3),
    turns,
    roadmapUpdated: false,
  };

  // Ask the backend to score the completed transcript and independently check
  // its evidence. If live analysis is disabled or unavailable, keep the
  // existing transparent heuristic report and mark that clearly.
  try {
    const response = await fetch(`${API_BASE}/api/interview/report/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        setup: {
          student_id: setup.studentId,
          student_name: setup.studentName,
          interview_type: setup.interviewType,
          target_role: setup.targetRole,
          experience_level: setup.experienceLevel,
          duration_minutes: setup.durationMinutes,
          difficulty: setup.difficulty,
          programming_language: setup.programmingLanguage,
          company_name: setup.companyName,
          resume_summary: setup.resumeSummary,
          job_description_summary: setup.jobDescription,
          custom_focus: setup.customFocus,
          student_skills: setup.studentSkills,
          skill_gaps: setup.skillGaps,
        },
        report,
      }),
    });
    if (response.ok) {
      const result = await response.json();
      if (result.available && result.report) {
        const scored = result.report;
        report = {
          ...report,
          overallScore: scored.scores.overall,
          technicalKnowledgeScore: scored.scores.technical_knowledge,
          answerRelevanceScore: scored.scores.answer_relevance,
          communicationClarityScore: scored.scores.communication_clarity,
          answerStructureScore: scored.scores.answer_structure,
          strongestResponses: scored.strengths.map((item: { question: string; evidence: string; reason: string; score: number }) => ({
            question: item.question,
            whyStrong: `${item.reason} Evidence: “${item.evidence}”`,
            score: item.score,
          })),
          weakestResponses: scored.weaknesses.map((item: { question: string; evidence: string; issue: string; action: string; score: number }) => ({
            question: item.question,
            gap: `${item.issue} Evidence: “${item.evidence}” Try: ${item.action}`,
            score: item.score,
          })),
          suggestedImprovements: scored.improvements,
          engineMode: `${engineSource} + AI report analyzer`,
          reportVerification: {
            status: result.approved ? 'verified' : 'needs_review',
            issuesFound: result.issues_found ?? [],
          },
        };
      } else {
        report.reportVerification = {
          status: 'unavailable',
          issuesFound: [],
          message: `${result.notice ?? 'AI report analysis is unavailable.'} Current scores use a transcript-based heuristic and are not AI verified.`,
        };
      }
    } else {
      report.reportVerification = {
        status: 'unavailable',
        issuesFound: [],
        message: 'AI report analysis is unavailable. Current scores use a transcript-based heuristic and are not AI verified.',
      };
    }
  } catch {
    report.reportVerification = {
      status: 'unavailable',
      issuesFound: [],
      message: 'Could not reach the report analyzer. Current scores use a transcript-based heuristic and are not AI verified.',
    };
  }

  // Persist to FastAPI/SQLAlchemy when running
  try {
    await fetch(`${API_BASE}/api/interview/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        student_id: setup.studentId,
        report,
        focus_events: focusEvents.map((e) => ({
          timestamp: e.timestamp,
          event_type: e.eventType,
          detail: e.detail,
        })),
      }),
    });
  } catch {
    // LocalSkillSightContext persists in localStorage
  }

  return report;
}
