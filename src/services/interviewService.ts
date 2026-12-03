import { CAREER_BY_ID } from '../data/mockCareers';
import {
  CareerId,
  InterviewCategory,
  InterviewDifficulty,
  InterviewQuestion,
  InterviewReport,
  InterviewTurn,
} from '../types';

export function evaluateInterviewAnswer(
  question: InterviewQuestion,
  answerText: string,
  inputMode: 'typed' | 'simulated-voice',
  durationSeconds: number
): InterviewTurn {
  const normalized = answerText.toLowerCase();
  const wordCount = answerText.trim().split(/\s+/).filter(Boolean).length;

  const matchedConcepts = question.expectedConcepts.filter((kw) =>
    normalized.includes(kw.toLowerCase())
  );
  const missingConcepts = question.expectedConcepts.filter(
    (kw) => !normalized.includes(kw.toLowerCase())
  );

  const conceptCoverage =
    matchedConcepts.length / Math.max(1, Math.min(4, question.expectedConcepts.length));
  const lengthFactor = wordCount >= 35 ? 1 : wordCount >= 18 ? 0.85 : 0.6;

  const relevanceScore = Math.min(96, Math.round(58 + conceptCoverage * 34 * lengthFactor));
  const clarityScore = Math.min(95, Math.round(64 + (wordCount >= 22 ? 22 : 10) + (answerText.includes('.') ? 6 : 0)));
  const structureScore = Math.min(
    94,
    Math.round(56 + (wordCount >= 30 ? 24 : 12) + (matchedConcepts.length >= 2 ? 12 : 4))
  );
  const answerScore = Math.round(relevanceScore * 0.45 + clarityScore * 0.3 + structureScore * 0.25);

  const feedbackBullets: string[] = [];
  if (matchedConcepts.length > 0) {
    feedbackBullets.push(
      `Addressed key concept(s): ${matchedConcepts.slice(0, 3).join(', ')}.`
    );
  } else {
    feedbackBullets.push('Response stayed high-level without naming core domain mechanisms.');
  }

  if (wordCount >= 25) {
    feedbackBullets.push('Provided clear context and readable pacing.');
  } else {
    feedbackBullets.push('Answer is brief — adding a concrete project example will raise confidence.');
  }

  if (missingConcepts.length > 0) {
    feedbackBullets.push(
      `Missing explicit discussion of ${missingConcepts.slice(0, 2).join(' and ')}.`
    );
  }

  return {
    id: `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    questionId: question.id,
    questionPrompt: question.prompt,
    category: question.category,
    answerText,
    inputMode,
    durationSeconds,
    answerScore,
    relevanceScore,
    clarityScore,
    structureScore,
    feedbackBullets,
    suggestedImprovement: question.sampleStrongHint,
    identifiedGapSkill:
      answerScore < 75 ? missingConcepts[0]?.toUpperCase() || question.category : undefined,
  };
}

export function buildInterviewReport(
  careerId: CareerId,
  difficulty: InterviewDifficulty,
  category: InterviewCategory | 'Mixed',
  turns: InterviewTurn[]
): InterviewReport {
  const career = CAREER_BY_ID[careerId];
  const avg = (arr: number[]) =>
    arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 75;

  const overallScore = avg(turns.map((t) => t.answerScore));
  const answerRelevanceScore = avg(turns.map((t) => t.relevanceScore));
  const communicationClarityScore = avg(turns.map((t) => t.clarityScore));
  const answerStructureScore = avg(turns.map((t) => t.structureScore));
  const technicalKnowledgeScore = avg(
    turns
      .filter((t) => t.category === 'Technical Knowledge' || t.category === 'Role-Specific' || t.category === 'Problem Solving')
      .map((t) => t.answerScore)
  );

  const sorted = [...turns].sort((a, b) => b.answerScore - a.answerScore);
  const strongestResponses = sorted.slice(0, 2).map((t) => ({
    question: t.questionPrompt,
    whyStrong: t.feedbackBullets[0] ?? 'Clear structured reasoning.',
    score: t.answerScore,
  }));

  const weakestResponses = [...sorted]
    .reverse()
    .slice(0, 2)
    .map((t) => ({
      question: t.questionPrompt,
      gap: t.feedbackBullets[t.feedbackBullets.length - 1] ?? t.suggestedImprovement,
      score: t.answerScore,
    }));

  const totalWords = turns.reduce(
    (sum, t) => sum + t.answerText.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  const totalSec = Math.max(
    30,
    turns.reduce((sum, t) => sum + t.durationSeconds, 0)
  );
  const wpm = Math.max(105, Math.min(172, Math.round((totalWords / totalSec) * 60) || 134));
  const fillerCount = turns.reduce((acc, t) => {
    const matches = t.answerText.toLowerCase().match(/\b(um|uh|like|basically|actually)\b/g);
    return acc + (matches ? matches.length : 0);
  }, 0);

  return {
    id: `rep-${Date.now()}`,
    careerId,
    careerTitle: career.title,
    difficulty,
    category,
    completedAt: 'Just now',
    overallScore,
    technicalKnowledgeScore,
    answerRelevanceScore,
    communicationClarityScore,
    answerStructureScore,
    speechIndicators: {
      wordsPerMinute: wpm,
      paceLabel: wpm > 155 ? 'Fast' : wpm < 118 ? 'Measured' : 'Optimal',
      fillerWordCount: fillerCount,
      pauseBalanceLabel: 'Simulated cadence indicator from response pacing',
      isSimulated: true,
    },
    strongestResponses,
    weakestResponses,
    suggestedImprovements: Array.from(new Set(turns.map((t) => t.suggestedImprovement))).slice(0, 3),
    turns,
    roadmapUpdated: false,
  };
}
