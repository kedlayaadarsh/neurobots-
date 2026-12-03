import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  FileSearch,
  FlaskConical,
  GitBranch,
  MessageSquareCode,
  Sparkles,
  Target,
} from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const DashboardPage: React.FC = () => {
  const {
    profile,
    careerEvaluations,
    primaryEvaluation,
    roadmapPhases,
    activeReport,
    setPrimaryCareer,
    pushToast,
  } = useSkillSight();
  const navigate = useNavigate();

  const firstName = profile.fullName.split(' ')[0];
  const technicalSkills = profile.skills.filter((s) => s.category === 'technical');
  const softSkills = profile.skills.filter((s) => s.category === 'soft');
  const strongSkills = profile.skills.filter((s) => s.proficiency >= 72);
  const needsImprovement = profile.skills.filter((s) => s.proficiency < 65);

  const allMilestones = roadmapPhases.flatMap((p) => p.milestones);
  const completedMilestones = allMilestones.filter((m) => m.completed);
  const upcomingMilestones = allMilestones.filter((m) => !m.completed).slice(0, 3);
  const roadmapPct = Math.round(
    (completedMilestones.length / Math.max(1, allMilestones.length)) * 100
  );

  const alternativeCareers = careerEvaluations
    .filter((e) => e.career.id !== primaryEvaluation.career.id)
    .slice(0, 3);

  const skillChartData = technicalSkills.slice(0, 6).map((s) => ({
    name: s.name.length > 12 ? `${s.name.slice(0, 11)}…` : s.name,
    proficiency: s.proficiency,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0284C7] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{profile.degree} · {profile.semesterOrYear}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Welcome back, {firstName}.
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your career journey is progressing. Here&apos;s where you stand today.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => navigate('/simulator')}
            className="px-4 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-slate-700 hover:border-[#0284C7] hover:text-[#0284C7] transition-colors inline-flex items-center gap-2"
          >
            <FlaskConical className="w-3.5 h-3.5 text-[#0284C7]" />
            What-If Simulator
          </button>
          <button
            onClick={() => navigate('/interview')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white hover:opacity-95 transition-opacity inline-flex items-center gap-2 shadow-sm"
          >
            <MessageSquareCode className="w-3.5 h-3.5" />
            Start Mock Interview
          </button>
        </div>
      </div>

      {/* A. Career Overview */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-panel-3d rounded-2xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                A · Career Overview
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                Primary Path: {primaryEvaluation.career.title}
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-xl leading-relaxed">
                {primaryEvaluation.career.summary}
              </p>
            </div>
            <ScoreBadge score={primaryEvaluation.suitabilityScore} label="Illustrative Fit" />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-white border border-sky-100 p-3.5">
              <p className="text-[11px] text-slate-500">Job Readiness</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                {Math.round(
                  (primaryEvaluation.suitabilityScore + activeReport.overallScore) / 2
                )}
                %
              </p>
              <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Internship Track</p>
            </div>
            <div className="rounded-xl bg-white border border-sky-100 p-3.5">
              <p className="text-[11px] text-slate-500">Tech Alignment</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                {primaryEvaluation.technicalMatch}%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {primaryEvaluation.matchedSkills.length} matched skills
              </p>
            </div>
            <div className="rounded-xl bg-white border border-sky-100 p-3.5">
              <p className="text-[11px] text-slate-500">Est. Gap Closure</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                ~{primaryEvaluation.estimatedWeeksToReady} wks
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                at {profile.weeklyLearningHours}h/week
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-sky-100">
            <p className="text-[11px] text-slate-500">
              Note: Suitability scores are illustrative profile assessments, not job guarantees.
            </p>
            <Link
              to="/careers"
              className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1"
            >
              Compare careers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 matte-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Alternative Career Paths</h3>
              <Compass className="w-4 h-4 text-[#0284C7]" />
            </div>
            <div className="space-y-3">
              {alternativeCareers.map((item) => (
                <div
                  key={item.career.id}
                  className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100 hover:border-sky-300 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.career.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.missingSkills.length > 0
                        ? `Key gap: ${item.missingSkills[0]}`
                        : 'Strong foundational coverage'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <ScoreBadge score={item.suitabilityScore} size="sm" />
                    <button
                      onClick={() => {
                        setPrimaryCareer(item.career.id);
                        pushToast({
                          title: `Target switched to ${item.career.title}`,
                          description: 'Dashboard and Learning Roadmap updated.',
                          variant: 'info',
                        });
                      }}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-sky-200 hover:border-[#0284C7] text-[#0369A1] font-medium transition-colors"
                    >
                      Set Target
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <Link
            to="/skill-graph"
            className="mt-4 pt-3 border-t border-sky-100 text-xs font-medium text-slate-600 hover:text-[#0284C7] flex items-center justify-between"
          >
            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-[#0284C7]" />
              Inspect Skill Evidence Graph
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* B. Skill Overview & C. Career Progress */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 matte-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                B · Skill Overview
              </span>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                Technical vs. Growth Priorities
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {technicalSkills.length} Tech · {softSkills.length} Soft
            </span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillChartData} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#BAE6FD',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#0F172A',
                  }}
                />
                <Bar dataKey="proficiency" fill="#0284C7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid sm:grid-cols-2 gap-3 pt-4 border-t border-sky-100">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-2">
                Strong Skills
              </p>
              <div className="flex flex-wrap gap-1.5">
                {strongSkills.map((s) => (
                  <span
                    key={s.id}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium"
                  >
                    {s.name} · {s.proficiency}%
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 mb-2">
                Requiring Improvement
              </p>
              <div className="flex flex-wrap gap-1.5">
                {needsImprovement.length > 0 ? (
                  needsImprovement.map((s) => (
                    <span
                      key={s.id}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-700 font-medium"
                    >
                      {s.name} · {s.proficiency}%
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">
                    Focus on {primaryEvaluation.missingSkills.slice(0, 2).join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 matte-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                  C · Career Progress
                </span>
                <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                  Readiness Trajectory &amp; Milestones
                </h3>
              </div>
              <ScoreBadge score={roadmapPct} label="Roadmap" />
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={profile.skillHistory}
                  margin={{ top: 5, right: 8, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="readinessFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[40, 100]} tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#BAE6FD',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="readiness"
                    stroke="#0284C7"
                    strokeWidth={2.5}
                    fill="url(#readinessFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-sky-100 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Completed {completedMilestones.length} of {allMilestones.length} milestones
              </span>
              <Link to="/roadmap" className="text-[#0284C7] font-medium hover:underline">
                Open Roadmap →
              </Link>
            </div>
            {upcomingMilestones.map((m) => (
              <div
                key={m.id}
                className="px-3 py-2 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-center justify-between text-xs"
              >
                <span className="text-slate-800 font-medium truncate">{m.title}</span>
                <span className="text-slate-500 font-mono shrink-0 ml-2">{m.durationHours}h</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* D. Recent Activity & E. Personalized Recommendations */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 matte-card rounded-2xl p-6">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            D · Recent Activity
          </span>
          <h3 className="text-base font-semibold text-slate-900 mt-0.5 mb-4">
            Latest Intelligence Events
          </h3>
          <div className="space-y-3">
            {profile.recentActivity.map((act) => (
              <div
                key={act.id}
                className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-start gap-3"
              >
                <div className="w-7 h-7 rounded-lg bg-white border border-sky-200 flex items-center justify-center shrink-0 mt-0.5">
                  {act.type === 'resume' ? (
                    <FileSearch className="w-3.5 h-3.5 text-[#0284C7]" />
                  ) : act.type === 'interview' ? (
                    <MessageSquareCode className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  ) : act.type === 'milestone' ? (
                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Target className="w-3.5 h-3.5 text-amber-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{act.title}</p>
                    <span className="text-[10px] text-slate-400 shrink-0">{act.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{act.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 matte-card rounded-2xl p-6">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
            E · Personalized Recommendations
          </span>
          <h3 className="text-base font-semibold text-slate-900 mt-0.5 mb-4">
            Highest-Leverage Next Actions for {primaryEvaluation.career.title}
          </h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#F4F9FC] border border-sky-100 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-mono font-semibold text-[#0284C7]">Suggested Skill</p>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {primaryEvaluation.missingSkills[0] ?? 'MLOps & Model Deployment'}
                </p>
                <p className="text-xs text-slate-600 mt-1.5">
                  Closes your largest requirement gap for {primaryEvaluation.career.title}.
                </p>
              </div>
              <Link
                to="/roadmap"
                className="mt-4 text-xs font-semibold text-[#0284C7] hover:underline"
              >
                View phase →
              </Link>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F9FC] border border-sky-100 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-mono font-semibold text-[#0369A1]">Recommended Project</p>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {primaryEvaluation.career.recommendedProjects[0]?.title}
                </p>
                <p className="text-xs text-slate-600 mt-1.5">
                  {primaryEvaluation.career.recommendedProjects[0]?.outcome}
                </p>
              </div>
              <Link
                to="/careers"
                className="mt-4 text-xs font-semibold text-[#0369A1] hover:underline"
              >
                Inspect brief →
              </Link>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F9FC] border border-sky-100 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-mono font-semibold text-emerald-700">Learning Resource</p>
                <p className="text-sm font-semibold text-slate-900 mt-1 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                  {roadmapPhases[2]?.resources[0]?.title ?? 'Applied Systems Lab'}
                </p>
                <p className="text-xs text-slate-600 mt-1.5">
                  Curated from your active roadmap phase and interview feedback.
                </p>
              </div>
              <Link
                to="/interview-report"
                className="mt-4 text-xs font-semibold text-emerald-700 hover:underline"
              >
                Review interview gaps →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
