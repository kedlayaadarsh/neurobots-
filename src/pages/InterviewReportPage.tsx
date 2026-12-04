import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Info,
  Map,
  MessageSquare,
  Mic,
  Sparkles,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const InterviewReportPage: React.FC = () => {
  const {
    interviewReports,
    activeReport,
    setActiveReportId,
    applyInterviewFeedbackToRoadmap,
  } = useSkillSight();
  const navigate = useNavigate();

  const radarData = [
    { metric: 'Technical', score: activeReport.technicalKnowledgeScore },
    { metric: 'Relevance', score: activeReport.answerRelevanceScore },
    { metric: 'Clarity', score: activeReport.communicationClarityScore },
    { metric: 'Structure', score: activeReport.answerStructureScore },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Interview Performance Report
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            {activeReport.careerTitle} Evaluation ({activeReport.difficulty})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Completed {activeReport.completedAt}
            {activeReport.interviewType ? ` · ${activeReport.interviewType} Round` : ''}
            {activeReport.durationMinutes ? ` · ${activeReport.durationMinutes} min` : ''}
            {activeReport.engineMode ? ` · ${activeReport.engineMode}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {interviewReports.length > 1 && (
            <select
              value={activeReport.id}
              onChange={(e) => setActiveReportId(e.target.value)}
              className="rounded-xl bg-white border border-sky-200 px-3 py-2 text-xs text-slate-800"
            >
              {interviewReports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.careerTitle} — {r.overallScore}% ({r.completedAt})
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => {
              applyInterviewFeedbackToRoadmap(activeReport.id);
              navigate('/roadmap');
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 hover:opacity-95 shadow-sm"
          >
            <Map className="w-4 h-4" />
            <span>
              {activeReport.roadmapUpdated
                ? 'View Updated Roadmap'
                : 'Update My Learning Roadmap'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {activeReport.reportVerification && (
        <section
          className={`rounded-2xl border p-4 sm:p-5 ${
            activeReport.reportVerification.status === 'verified'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : activeReport.reportVerification.status === 'needs_review'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-sky-50 border-sky-200 text-slate-800'
          }`}
        >
          <div className="flex items-start gap-3">
            {activeReport.reportVerification.status === 'verified' ? (
              <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
            ) : activeReport.reportVerification.status === 'needs_review' ? (
              <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
            ) : (
              <Info className="w-5 h-5 mt-0.5 shrink-0" />
            )}
            <div>
              <h2 className="text-sm font-semibold">
                {activeReport.reportVerification.status === 'verified'
                  ? 'AI report analyzer: evidence checked'
                  : activeReport.reportVerification.status === 'needs_review'
                    ? 'AI report analyzer: review recommended'
                    : 'AI report analyzer unavailable'}
              </h2>
              <p className="text-xs mt-1 leading-relaxed">
                {activeReport.reportVerification.message ??
                  (activeReport.reportVerification.status === 'verified'
                    ? 'The report was checked against the interview transcript.'
                    : 'The analyzer found claims that need human review.')}
              </p>
              {activeReport.reportVerification.issuesFound.length > 0 && (
                <ul className="list-disc pl-5 mt-2 text-xs space-y-1">
                  {activeReport.reportVerification.issuesFound.map((issue, index) => (
                    <li key={`${index}-${issue}`}>{issue}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-panel-3d rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-slate-500">Overall Interview Score</p>
              <p className="text-4xl font-bold text-slate-900 mt-1 font-mono">
                {activeReport.overallScore}%
              </p>
            </div>
            <ScoreBadge score={activeReport.overallScore} label="Readiness" />
          </div>

          <div className="h-56 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#CBD5E1" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 11 }} />
                <Radar
                  dataKey="score"
                  stroke="#0284C7"
                  fill="#0EA5E9"
                  fillOpacity={0.28}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#BAE6FD',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="matte-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Answer-Quality Metrics (Content &amp; Reasoning)
              </h2>
              <span className="text-[11px] font-mono text-[#0284C7]">Evaluated from text</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Technical Knowledge', val: activeReport.technicalKnowledgeScore },
                { label: 'Answer Relevance', val: activeReport.answerRelevanceScore },
                { label: 'Communication Clarity', val: activeReport.communicationClarityScore },
                { label: 'Answer Structure', val: activeReport.answerStructureScore },
              ].map((m) => (
                <div key={m.label} className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                  <p className="text-[11px] text-slate-500">{m.label}</p>
                  <p className="text-xl font-bold font-mono text-slate-900 mt-1">{m.val}%</p>
                </div>
              ))}
            </div>
          </div>

          <div className="matte-card rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#0284C7]" />
                Speech-Based Delivery Indicators
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[10px] font-mono text-[#0369A1]">
                {activeReport.speechIndicators.isSimulated
                  ? 'Simulated Delivery Telemetry'
                  : 'Transcript-Derived Indicators'}
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <p className="text-[11px] text-slate-500">Speech Pace</p>
                <p className="text-lg font-bold font-mono text-slate-900 mt-1">
                  {activeReport.speechIndicators.wordsPerMinute === null
                    ? 'Unavailable'
                    : `${activeReport.speechIndicators.wordsPerMinute} WPM`}
                </p>
                <p className="text-[11px] text-emerald-600 font-medium">
                  {activeReport.speechIndicators.paceLabel}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <p className="text-[11px] text-slate-500">Filler Word Count</p>
                <p className="text-lg font-bold font-mono text-slate-900 mt-1">
                  {activeReport.speechIndicators.fillerWordCount}
                </p>
                <p className="text-[11px] text-slate-500">Detected in response tokens</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <p className="text-[11px] text-slate-500">Cadence Note</p>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  {activeReport.speechIndicators.pauseBalanceLabel}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-500 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 text-[#0284C7]" />
              {activeReport.speechIndicators.isSimulated
                ? 'Speech indicators are simulated heuristics separate from technical correctness scores.'
                : 'Filler words were counted from the actual transcript. Pace and pause ratings are omitted because this session does not collect word-level timing.'}
            </p>
          </div>
        </div>
      </div>

      {/* Focus & Attention Log (when recorded in Live Interview Room) */}
      {activeReport.focusSummary && (
        <section className="matte-card rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#0284C7]" />
              Interview Window Focus &amp; Attention Log
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[#0369A1] font-mono">
                Tab hidden: {activeReport.focusSummary.hiddenCount}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[#0369A1] font-mono">
                Window blur: {activeReport.focusSummary.blurCount}
              </span>
            </div>
          </div>
          {activeReport.focusSummary.events.length === 0 ? (
            <p className="text-xs text-emerald-700">
              No window focus interruptions were logged during this session.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {activeReport.focusSummary.events.slice(0, 6).map((ev, i) => (
                <span
                  key={`${ev.timestamp}-${i}`}
                  className="px-2.5 py-1 rounded-lg bg-[#F4F9FC] border border-sky-100 text-[11px] text-slate-700"
                >
                  <strong className="font-mono text-[#0284C7]">{ev.timestamp}</strong> — {ev.detail}
                </span>
              ))}
            </div>
          )}
          <p className="text-[11px] text-slate-500">
            Note: Page Visibility &amp; focus events reflect browser window switching only and have
            technical limitations—they do not reliably detect every form of external assistance.
          </p>
        </section>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="matte-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Strongest Responses
          </h3>
          {activeReport.strongestResponses.map((r) => (
            <div key={r.question} className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100">
              <div className="flex justify-between gap-2 text-xs font-semibold text-slate-900">
                <span className="line-clamp-2">{r.question}</span>
                <span className="font-mono text-emerald-600 shrink-0">{r.score}%</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">{r.whyStrong}</p>
            </div>
          ))}
        </div>

        <div className="matte-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-amber-700 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Weakest Responses
          </h3>
          {activeReport.weakestResponses.map((r) => (
            <div key={r.question} className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100">
              <div className="flex justify-between gap-2 text-xs font-semibold text-slate-900">
                <span className="line-clamp-2">{r.question}</span>
                <span className="font-mono text-amber-600 shrink-0">{r.score}%</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">{r.gap}</p>
            </div>
          ))}
        </div>

        <div className="matte-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#0284C7] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Suggested Improvements
          </h3>
          <ul className="space-y-2">
            {activeReport.suggestedImprovements.map((imp) => (
              <li
                key={imp}
                className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 text-xs text-slate-700 leading-relaxed"
              >
                {imp}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="matte-card rounded-2xl p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#0284C7]" />
          Conversation Transcript &amp; Question-by-Question Feedback
        </h3>
        <div className="space-y-4">
          {activeReport.turns.map((turn, idx) => (
            <div
              key={turn.id}
              className="p-4 sm:p-5 rounded-2xl bg-[#F4F9FC] border border-sky-100 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-[#0284C7]">Q{idx + 1}</span>
                  <span className="px-2 py-0.5 rounded bg-white border border-sky-200 text-[11px] text-[#0369A1]">
                    {turn.category}
                  </span>
                </div>
                <ScoreBadge score={turn.answerScore} size="sm" />
              </div>

              <p className="text-sm font-semibold text-slate-900">{turn.questionPrompt}</p>
              <div className="p-3 rounded-xl bg-white border border-sky-100 text-xs text-slate-700 leading-relaxed">
                <span className="text-slate-500 font-semibold mr-1.5">Your response:</span>
                {turn.answerText}
              </div>

              <div className="grid md:grid-cols-2 gap-3 pt-1">
                <div>
                  <p className="text-[11px] font-semibold text-slate-800 mb-1">Feedback</p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {turn.feedbackBullets.map((b) => (
                      <li key={b}>• {b}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                  <p className="text-[11px] font-semibold text-[#0369A1] mb-1">
                    Suggested Improvement
                  </p>
                  <p className="text-xs text-slate-800 leading-relaxed">
                    {turn.suggestedImprovement}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
