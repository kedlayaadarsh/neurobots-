import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Mic,
  Send,
  Sparkles,
  Square,
  User,
} from 'lucide-react';
import { CAREERS } from '../data/mockCareers';
import { getQuestionsForCareer } from '../data/mockInterviews';
import { useSkillSight } from '../context/SkillSightContext';
import { buildInterviewReport, evaluateInterviewAnswer } from '../services/interviewService';
import {
  CareerId,
  InterviewCategory,
  InterviewDifficulty,
  InterviewTurn,
} from '../types';

const SIMULATED_VOICE_SAMPLES: Record<string, string> = {
  'q-ml-1':
    'Supervised learning trains a model using labeled examples where each input feature vector is paired with a known target output. During training, the model computes predictions, measures error through a loss function, and iteratively updates parameters so it can generalize to unseen validation data.',
  'q-ml-2':
    'A sharp drop from 96% training to 71% validation accuracy points to overfitting or data leakage. I would first inspect feature pipelines for target leakage, apply stratified k-fold cross-validation, add regularization or depth limits, and analyze validation error slices.',
  'q-ml-3':
    'I would export the pipeline artifact with versioning, expose inference through a FastAPI endpoint with Pydantic schema checks, containerize it with Docker, and add logging for prediction latency and feature drift.',
};

export const MockInterviewPage: React.FC = () => {
  const { profile, addInterviewReport, pushToast } = useSkillSight();
  const navigate = useNavigate();

  const [careerId, setCareerId] = useState<CareerId>(profile.primaryCareerId);
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('Intermediate');
  const [categoryFilter, setCategoryFilter] = useState<InterviewCategory | 'Mixed'>('Mixed');

  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [simulatingVoice, setSimulatingVoice] = useState(false);
  const [inputMode, setInputMode] = useState<'typed' | 'simulated-voice'>('typed');
  const [turns, setTurns] = useState<InterviewTurn[]>([]);

  const questions = useMemo(() => {
    const pool = getQuestionsForCareer(careerId);
    if (categoryFilter === 'Mixed') return pool.slice(0, 4);
    const catMatched = pool.filter((q) => q.category === categoryFilter);
    return (catMatched.length > 0 ? catMatched : pool).slice(0, 3);
  }, [careerId, categoryFilter]);

  const currentQuestion = questions[currentIndex];

  const handleSimulateVoice = () => {
    setSimulatingVoice(true);
    setInputMode('simulated-voice');
    setTimeout(() => {
      const preset =
        SIMULATED_VOICE_SAMPLES[currentQuestion.id] ??
        `In my experience working on ${profile.projects[0]?.title ?? 'applied software projects'}, I approach this systematically by defining clear inputs, validating assumptions with measurable metrics, and iterating on tradeoffs with stakeholders.`;
      setAnswerInput(preset);
      setSimulatingVoice(false);
      pushToast({
        title: 'Simulated Voice Transcript Inserted',
        description: 'Frontend speech simulation only — no microphone audio was recorded.',
        variant: 'info',
      });
    }, 900);
  };

  const handleSubmitAnswer = () => {
    if (!answerInput.trim() || !currentQuestion) return;
    const evaluated = evaluateInterviewAnswer(
      currentQuestion,
      answerInput.trim(),
      inputMode,
      40 + Math.floor(Math.random() * 25)
    );

    const nextTurns = [...turns, evaluated];
    setTurns(nextTurns);
    setAnswerInput('');
    setInputMode('typed');

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      const report = buildInterviewReport(careerId, difficulty, categoryFilter, nextTurns);
      addInterviewReport(report);
      pushToast({
        title: 'Mock Interview Evaluated',
        description: `Overall readiness score: ${report.overallScore}%. Opening report.`,
        variant: 'success',
      });
      navigate('/interview-report');
    }
  };

  const handleFinishEarly = () => {
    if (turns.length === 0) {
      setStarted(false);
      return;
    }
    const report = buildInterviewReport(careerId, difficulty, categoryFilter, turns);
    addInterviewReport(report);
    navigate('/interview-report');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            AI Mock Interview Studio
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Interactive Role Interview Room
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Practice role-specific prompts with simulated coaching and transition straight to a
            detailed evaluation report.
          </p>
        </div>
        {started && (
          <button
            onClick={handleFinishEarly}
            className="px-4 py-2 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 inline-flex items-center gap-2"
          >
            <Square className="w-3.5 h-3.5" />
            End &amp; View Report
          </button>
        )}
      </div>

      {!started ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-panel-3d rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Configure Interview Session</h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Career
                </label>
                <select
                  value={careerId}
                  onChange={(e) => setCareerId(e.target.value as CareerId)}
                  className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                >
                  {CAREERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Interview Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as InterviewDifficulty)}
                  className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                >
                  <option value="Beginner">Beginner (Foundational)</option>
                  <option value="Intermediate">Intermediate (Internship / Junior)</option>
                  <option value="Advanced">Advanced (Deep Architecture)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Interview Category
              </label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    'Mixed',
                    'Technical Knowledge',
                    'Problem Solving',
                    'Communication',
                    'Behavioral',
                    'Role-Specific',
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      categoryFilter === cat
                        ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => {
                  setTurns([]);
                  setCurrentIndex(0);
                  setStarted(true);
                }}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-sm font-semibold text-white inline-flex items-center gap-2 hover:opacity-95 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start Simulated Interview ({questions.length} Questions)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 matte-card rounded-3xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">How SkillSight Evaluates Answers</h3>
            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <strong className="text-[#0284C7]">Answer Quality Metrics:</strong> Evaluates
                domain concept coverage, relevance, clarity, and structure from your response text.
              </li>
              <li className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <strong className="text-[#0369A1]">Simulated Speech Indicators:</strong> Optional
                one-click voice simulation generates a sample spoken transcript without claiming live
                audio capture.
              </li>
              <li className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <strong className="text-emerald-700">Closed-Loop Roadmap Sync:</strong> Weakest
                areas can be pushed directly into your Learning Roadmap from the final report.
              </li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            <div className="matte-card rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-semibold text-[#0284C7]">
                  Question {currentIndex + 1} / {questions.length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[11px] text-[#0369A1]">
                  {currentQuestion?.category}
                </span>
              </div>
              <div className="w-40 h-1.5 rounded-full bg-sky-100 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#0284C7] to-[#0EA5E9]"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="glass-panel-3d rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0284C7] to-[#0EA5E9] flex items-center justify-center shadow-sm">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">SkillSight AI Interviewer</p>
                  <p className="text-[11px] text-slate-500">
                    {CAREERS.find((c) => c.id === careerId)?.title} · {difficulty} Round
                  </p>
                </div>
              </div>
              <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
                “{currentQuestion?.prompt}”
              </p>
            </div>

            <div className="matte-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">Your Answer</span>
                <button
                  type="button"
                  onClick={handleSimulateVoice}
                  disabled={simulatingVoice}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 hover:border-[#0284C7] text-xs font-semibold text-[#0369A1] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Mic className={`w-3.5 h-3.5 text-[#0284C7] ${simulatingVoice ? 'animate-pulse' : ''}`} />
                  {simulatingVoice
                    ? 'Simulating Speech Transcript…'
                    : 'Simulate Microphone Answer (Demo)'}
                </button>
              </div>

              <textarea
                rows={5}
                value={answerInput}
                onChange={(e) => {
                  setAnswerInput(e.target.value);
                  setInputMode('typed');
                }}
                placeholder="Type your structured response here (or click Simulate Microphone Answer above for a quick demo)..."
                className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7]"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Mode: {inputMode === 'simulated-voice' ? 'Simulated Voice Transcript' : 'Text Input'}
                </span>
                <button
                  type="button"
                  onClick={handleSubmitAnswer}
                  disabled={!answerInput.trim()}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white disabled:opacity-40 inline-flex items-center gap-2"
                >
                  <span>
                    {currentIndex + 1 < questions.length
                      ? 'Submit & Next Question'
                      : 'Finish & Generate Report'}
                  </span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 matte-card rounded-2xl p-5 flex flex-col max-h-[600px]">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Conversation History</h3>
            {turns.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-center p-4">
                <p className="text-xs text-slate-500">
                  Your evaluated responses will appear here as you progress through the interview.
                </p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto pr-1">
                {turns.map((t, idx) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-[#0284C7]">Q{idx + 1}</span>
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-mono font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> {t.answerScore}%
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{t.questionPrompt}</p>
                    <div className="flex items-start gap-2 text-[11px] text-slate-600">
                      <User className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                      <p className="line-clamp-3">{t.answerText}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
