import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, FlaskConical, Plus, Sparkles } from 'lucide-react';
import { CAREERS, CAREER_BY_ID } from '../data/mockCareers';
import { useSkillSight } from '../context/SkillSightContext';
import { evaluateCareerMatch } from '../services/careerService';
import { ScoreBadge } from '../components/common/ScoreBadge';
import { CareerId } from '../types';

export const CareerSimulatorPage: React.FC = () => {
  const { profile, primaryEvaluation, setPrimaryCareer, pushToast } = useSkillSight();
  const navigate = useNavigate();

  const [targetCareerId, setTargetCareerId] = useState<CareerId>('ai-ml-engineer');
  const [weeklyHours, setWeeklyHours] = useState<number>(profile.weeklyLearningHours);
  const [durationWeeks, setDurationWeeks] = useState<number>(12);
  const [plannedProjects, setPlannedProjects] = useState<number>(2);
  const [selectedBoostSkills, setSelectedBoostSkills] = useState<string[]>([
    'Deep Learning',
    'MLOps & Model Deployment',
  ]);

  const targetCareer = CAREER_BY_ID[targetCareerId];

  const beforeEval = useMemo(
    () => evaluateCareerMatch(profile, targetCareer),
    [profile, targetCareer]
  );

  const simulatedSkillBoosts = useMemo(() => {
    const studyCapacity = Math.min(1, (weeklyHours * durationWeeks) / 140);
    const boostAmount = Math.round(18 + studyCapacity * 28);
    const map: Record<string, number> = {};
    selectedBoostSkills.forEach((sk) => {
      const existing =
        profile.skills.find((s) => s.name.toLowerCase() === sk.toLowerCase())?.proficiency ?? 25;
      map[sk] = Math.min(94, existing + boostAmount);
    });
    return map;
  }, [selectedBoostSkills, weeklyHours, durationWeeks, profile.skills]);

  const afterEval = useMemo(
    () => evaluateCareerMatch(profile, targetCareer, simulatedSkillBoosts, plannedProjects),
    [profile, targetCareer, simulatedSkillBoosts, plannedProjects]
  );

  const toggleSkill = (name: string) => {
    setSelectedBoostSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const beforeAfterChart = [
    {
      metric: 'Suitability',
      Before: beforeEval.suitabilityScore,
      After: afterEval.suitabilityScore,
    },
    {
      metric: 'Tech Match',
      Before: beforeEval.technicalMatch,
      After: afterEval.technicalMatch,
    },
    {
      metric: 'Soft Match',
      Before: beforeEval.softMatch,
      After: afterEval.softMatch,
    },
  ];

  const allDevelopableSkills = Array.from(
    new Set([
      ...targetCareer.requiredTechnicalSkills.map((r) => r.name),
      ...targetCareer.requiredSoftSkills.map((r) => r.name),
    ])
  );

  const delta = afterEval.suitabilityScore - beforeEval.suitabilityScore;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            What-If Career Simulator
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Test Career Transitions &amp; Study Scenarios
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Adjust target roles, weekly study hours, skills, and planned projects to preview
            before-and-after readiness shifts.
          </p>
        </div>

        <button
          onClick={() => {
            setPrimaryCareer(targetCareerId);
            pushToast({
              title: `Adopted ${targetCareer.title} Roadmap`,
              description: 'Primary career updated from your What-If simulation.',
              variant: 'success',
            });
            navigate('/roadmap');
          }}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white inline-flex items-center gap-2 shrink-0 shadow-sm"
        >
          <span>Apply Target to Roadmap</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 matte-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FlaskConical className="w-4 h-4 text-[#0284C7]" />
            Simulation Parameters
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Target Career Scenario (Current Primary: {primaryEvaluation.career.title})
            </label>
            <select
              value={targetCareerId}
              onChange={(e) => {
                const nextId = e.target.value as CareerId;
                setTargetCareerId(nextId);
                const nextCareer = CAREER_BY_ID[nextId];
                setSelectedBoostSkills(
                  nextCareer.requiredTechnicalSkills.slice(0, 2).map((s) => s.name)
                );
              }}
              className="w-full rounded-xl bg-[#F8FBFD] border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            >
              {CAREERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-700 font-medium">Weekly Learning Time</span>
              <span className="font-mono font-semibold text-[#0284C7]">{weeklyHours} hrs/week</span>
            </div>
            <input
              type="range"
              min={4}
              max={30}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full accent-[#0284C7]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-700 font-medium">Preferred Learning Horizon</span>
              <span className="font-mono font-semibold text-[#0EA5E9]">{durationWeeks} weeks</span>
            </div>
            <input
              type="range"
              min={4}
              max={24}
              step={2}
              value={durationWeeks}
              onChange={(e) => setDurationWeeks(Number(e.target.value))}
              className="w-full accent-[#0EA5E9]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-700 font-medium">Planned Portfolio Projects</span>
              <span className="font-mono font-semibold text-emerald-600">{plannedProjects} project(s)</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              value={plannedProjects}
              onChange={(e) => setPlannedProjects(Number(e.target.value))}
              className="w-full accent-[#16A34A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Skills to Develop in This Sprint
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allDevelopableSkills.map((sk) => {
                const active = selectedBoostSkills.includes(sk);
                return (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => toggleSkill(sk)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors inline-flex items-center gap-1 ${
                      active
                        ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
                    }`}
                  >
                    {!active && <Plus className="w-3 h-3" />}
                    {sk}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="glass-panel-3d rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                  Before vs. After Simulation
                </span>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                  {targetCareer.title} Readiness Shift
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <ScoreBadge score={beforeEval.suitabilityScore} label="Before" size="sm" />
                <span className="text-slate-400">→</span>
                <ScoreBadge score={afterEval.suitabilityScore} label="After" />
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-mono font-semibold text-emerald-700">
                  +{Math.max(0, delta)}%
                </span>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={beforeAfterChart} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#BAE6FD',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Before" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="After" fill="#0284C7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="matte-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#0284C7]" />
                Updated Learning Priorities
              </h3>
              <ul className="space-y-2 text-xs text-slate-700">
                {afterEval.missingSkills.length > 0 ? (
                  afterEval.missingSkills.map((gap) => (
                    <li
                      key={gap}
                      className="px-3 py-2 rounded-lg bg-[#F4F9FC] border border-sky-100"
                    >
                      Remaining gap: <strong className="text-amber-700">{gap}</strong>
                    </li>
                  ))
                ) : (
                  <li className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-medium">
                    All core skill thresholds satisfied under this sprint plan.
                  </li>
                )}
                <li className="text-[11px] text-slate-500 pt-1">
                  Total sprint investment: {weeklyHours * durationWeeks} focused study hours across{' '}
                  {durationWeeks} weeks.
                </li>
              </ul>
            </div>

            <div className="matte-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Simulated Project Recommendations
              </h3>
              <div className="space-y-2">
                {targetCareer.recommendedProjects.slice(0, Math.max(1, plannedProjects)).map((p) => (
                  <div
                    key={p.title}
                    className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100"
                  >
                    <p className="text-xs font-semibold text-slate-900">{p.title}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">{p.outcome}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
