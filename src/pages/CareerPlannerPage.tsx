import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import {
  computeReverseCareerPlan,
  ReversePlanResult,
} from '../services/careerEcosystemService';
import { skillSightApi } from '../services/apiClient';
import { ScoreBadge } from '../components/common/ScoreBadge';

interface ExtendedPlan extends ReversePlanResult {
  mode: 'mock' | 'live_llm' | 'offline_fallback';
  priorityAreas: string[];
}

export const CareerPlannerPage: React.FC = () => {
  const { profile } = useSkillSight();

  const [targetRole, setTargetRole] = useState('Software Development Engineer');
  const [companiesText, setCompaniesText] = useState('Google, Microsoft, Amazon, Startups');
  const [deadlineMonths, setDeadlineMonths] = useState(12);
  const [dailyHours, setDailyHours] = useState(2);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [plan, setPlan] = useState<ExtendedPlan>(() => {
    const base = computeReverseCareerPlan({
      targetRole: 'Software Development Engineer',
      preferredCompanies: ['Google', 'Microsoft', 'Amazon', 'Startups'],
      currentSkills: profile.skills.map((s) => s.name),
      deadlineMonths: 12,
      dailyStudyHours: 2,
    });
    return { ...base, mode: 'mock', priorityAreas: base.missingSkills.slice(0, 4) };
  });

  const studentSkillNames = useMemo(
    () => profile.skills.map((s) => s.name),
    [profile.skills]
  );

  useEffect(() => {
    let cancelled = false;
    const companies = companiesText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await skillSightApi.generateReversePlan({
          student_name: profile.fullName,
          education: profile.degree,
          current_year: profile.semesterOrYear,
          target_role: targetRole,
          preferred_companies: companies.length > 0 ? companies : ['Google', 'Microsoft'],
          current_skills: studentSkillNames,
          existing_projects_count: profile.projects.length,
          deadline_months: deadlineMonths,
          daily_study_hours: dailyHours,
        });
        if (cancelled) return;
        setPlan({
          targetRole: res.target_role,
          preferredCompanies: res.preferred_companies,
          deadlineMonths: res.deadline_months,
          dailyStudyHours: res.daily_study_hours,
          totalEstimatedHours: res.total_estimated_hours,
          requiredSkills: res.required_skills,
          matchedSkills: res.current_matched_skills,
          missingSkills: res.missing_skills,
          priorityAreas: res.priority_areas,
          mode: res.mode,
          schedule: res.schedule.map((b) => ({
            period: b.period,
            title: b.title,
            focusSkills: b.focus_skills,
            deliverables: b.deliverables,
            assessmentCheckpoint: b.assessment_checkpoint,
            interviewPrep: b.interview_prep,
            status: b.status,
          })),
        });
      } catch (err) {
        if (cancelled) return;
        const base = computeReverseCareerPlan({
          targetRole,
          preferredCompanies: companies,
          currentSkills: studentSkillNames,
          deadlineMonths,
          dailyStudyHours: dailyHours,
        });
        setPlan({
          ...base,
          mode: 'offline_fallback',
          priorityAreas: base.missingSkills.slice(0, 4),
        });
        setErrorMsg(
          err instanceof Error
            ? `${err.message} Showing local offline plan.`
            : 'Backend unavailable. Showing local offline plan.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    profile.fullName,
    profile.degree,
    profile.semesterOrYear,
    profile.projects.length,
    targetRole,
    companiesText,
    studentSkillNames,
    deadlineMonths,
    dailyHours,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Module 2 &amp; 3 · Reverse Career Planning
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            AI Career Goal Planner &amp; Deadline Roadmap
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Works backwards from your internship or placement deadline via FastAPI to schedule
            skills, projects, assessments, and interviews.
          </p>
        </div>
        <Link
          to="/resources"
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white shrink-0"
        >
          Open Learning Resources →
        </Link>
      </div>

      <div className="glass-panel-3d rounded-2xl p-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Desired Job Role
          </label>
          <select
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full rounded-xl bg-white border border-sky-200 px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#0284C7]"
          >
            <option>Software Development Engineer</option>
            <option>Software Developer</option>
            <option>AI/ML Engineer</option>
            <option>Data Analyst</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Preferred Companies
          </label>
          <input
            value={companiesText}
            onChange={(e) => setCompaniesText(e.target.value)}
            className="w-full rounded-xl bg-white border border-sky-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0284C7]"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-700">Employment Deadline</span>
            <span className="font-mono font-semibold text-[#0284C7]">{deadlineMonths} months</span>
          </div>
          <input
            type="range"
            min={3}
            max={24}
            step={3}
            value={deadlineMonths}
            onChange={(e) => setDeadlineMonths(Number(e.target.value))}
            className="w-full accent-[#0284C7]"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-700">Daily Study Time</span>
            <span className="font-mono font-semibold text-[#0EA5E9]">{dailyHours} hrs/day</span>
          </div>
          <input
            type="range"
            min={1}
            max={6}
            step={0.5}
            value={dailyHours}
            onChange={(e) => setDailyHours(Number(e.target.value))}
            className="w-full accent-[#0EA5E9]"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 matte-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Skill Evidence Check</h2>
            <ScoreBadge
              score={Math.round(
                (plan.matchedSkills.length / Math.max(1, plan.requiredSkills.length)) * 100
              )}
              label="Baseline"
              size="sm"
            />
          </div>
          <p className="text-xs text-slate-600">
            SkillSight separates resume keywords from project- or assessment-demonstrated mastery.
          </p>

          <div className="space-y-2">
            {plan.requiredSkills.map((sk) => {
              const userSkill = profile.skills.find(
                (s) =>
                  s.name.toLowerCase().includes(sk.toLowerCase()) ||
                  sk.toLowerCase().includes(s.name.toLowerCase())
              );
              const evidenceLabel = userSkill
                ? userSkill.verifiedBy.includes('project') || userSkill.verifiedBy.includes('interview')
                  ? 'Project / Assessment Verified'
                  : 'Self-Reported / Resume Only'
                : 'Missing Skill';

              return (
                <div
                  key={sk}
                  className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{sk}</p>
                    <p className="text-[11px] text-slate-500">{evidenceLabel}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      evidenceLabel.startsWith('Project')
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : evidenceLabel.startsWith('Self')
                        ? 'bg-sky-50 text-[#0284C7] border border-sky-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {userSkill ? `${userSkill.proficiency}%` : 'Gap'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 matte-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#0284C7]" />
                Reverse-Engineered {deadlineMonths}-Month Preparation Schedule
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ~{plan.totalEstimatedHours} total focused hours targeting{' '}
                {plan.preferredCompanies.slice(0, 3).join(', ')}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-mono text-[#0369A1] inline-flex items-center gap-1.5">
              {loading && <Loader2 className="w-3 h-3 animate-spin" />}
              {plan.mode === 'live_llm'
                ? 'FastAPI Live LLM'
                : plan.mode === 'mock'
                ? 'FastAPI Planner Engine'
                : 'Offline Fallback'}
            </span>
          </div>

          <div className="space-y-3">
            {plan.schedule.map((block) => (
              <div
                key={block.period}
                className="p-4 rounded-2xl bg-[#F8FBFD] border border-sky-100 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-white border border-sky-200 text-xs font-mono font-semibold text-[#0284C7]">
                      {block.period}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{block.title}</h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      block.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : block.status === 'in_progress'
                        ? 'bg-sky-100 text-[#0284C7]'
                        : block.status === 'delayed'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {block.status === 'completed' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : block.status === 'delayed' ? (
                      <ShieldAlert className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {block.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {block.focusSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded bg-white border border-sky-100 text-[11px] text-[#0369A1] font-medium"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1">
                  <p>
                    <strong className="text-slate-800">Deliverables:</strong>{' '}
                    {block.deliverables.join(' · ')}
                  </p>
                  <p>
                    <strong className="text-slate-800">Checkpoint:</strong>{' '}
                    {block.assessmentCheckpoint}
                  </p>
                </div>
                <p className="text-[11px] text-[#0284C7] flex items-center gap-1">
                  <Target className="w-3 h-3" />
                  <span>Interview prep: {block.interviewPrep}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
              Synchronizes with Project Lab &amp; Job Intelligence
            </span>
            <Link to="/jobs" className="font-semibold text-[#0284C7] hover:underline">
              Check Job Eligibility →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
