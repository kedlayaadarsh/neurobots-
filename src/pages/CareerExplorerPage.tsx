import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Info,
  Layers,
  Map,
  Sparkles,
  Target,
} from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';
import { CareerId } from '../types';

export const CareerExplorerPage: React.FC = () => {
  const {
    profile,
    allProfiles,
    switchProfile,
    careerEvaluations,
    comparedCareerIds,
    toggleComparedCareer,
    setPrimaryCareer,
    resumeAnalysis,
    resumeTransferredToExplorer,
    setResumeTransferredToExplorer,
    pushToast,
    backendStatus,
    backendRoles,
    backendSkillGap,
  } = useSkillSight();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedCareerId, setSelectedCareerId] = useState<CareerId>(
    (searchParams.get('focus') as CareerId) || profile.primaryCareerId
  );

  useEffect(() => {
    const focus = searchParams.get('focus') as CareerId | null;
    if (focus) setSelectedCareerId(focus);
  }, [searchParams]);

  const activeDetail =
    careerEvaluations.find((e) => e.career.id === selectedCareerId) ?? careerEvaluations[0];

  const comparedEvaluations = careerEvaluations.filter((e) =>
    comparedCareerIds.includes(e.career.id)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Career Path Explorer
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Personalized Career Fit &amp; Side-by-Side Comparison
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Dynamically computed for <strong className="text-slate-900">{profile.fullName}</strong>{' '}
            ({profile.specialization}). Switch student profiles to see recommendations adapt.
          </p>
        </div>

        <div className="flex items-center gap-2.5 bg-white border border-sky-100 rounded-xl px-3 py-2 shadow-xs">
          <span className="text-xs text-slate-500">Compare Profile:</span>
          {allProfiles.map((p) => (
            <button
              key={p.id}
              onClick={() => switchProfile(p.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                p.id === profile.id
                  ? 'bg-[#0284C7] text-white'
                  : 'bg-[#F4F9FC] text-slate-600 hover:text-slate-900'
              }`}
            >
              {p.fullName.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {resumeTransferredToExplorer && (
        <div className="glass-panel-3d rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#0284C7]" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Comparing against resume: {resumeAnalysis.fileName}
              </p>
              <p className="text-[11px] text-slate-600">
                Extracted skills ({resumeAnalysis.extractedTechnicalSkills.slice(0, 5).join(', ')})
                are reflected in the suitability scores below.
              </p>
            </div>
          </div>
          <button
            onClick={() => setResumeTransferredToExplorer(false)}
            className="text-xs text-slate-500 hover:text-slate-900"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="rounded-xl bg-white border border-sky-100 px-4 py-2.5 flex items-center gap-2 text-xs text-slate-600">
        <Info className="w-4 h-4 text-[#0284C7] shrink-0" />
        <span>
          Career suitability scores represent illustrative alignment between your current skill
          evidence and role rubrics — not employment probability guarantees.
        </span>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {careerEvaluations.map((ev) => {
          const isSelected = ev.career.id === activeDetail.career.id;
          const isCompared = comparedCareerIds.includes(ev.career.id);
          const isPrimary = profile.primaryCareerId === ev.career.id;

          return (
            <div
              key={ev.career.id}
              onClick={() => setSelectedCareerId(ev.career.id)}
              className={`rounded-2xl p-5 cursor-pointer transition-all flex flex-col justify-between ${
                isSelected
                  ? 'matte-card-elevated border-[#0284C7] ring-2 ring-[#0284C7]/20'
                  : 'matte-card hover:border-sky-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                      {ev.career.domain}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">{ev.career.title}</h2>
                  </div>
                  <ScoreBadge score={ev.suitabilityScore} size="sm" />
                </div>

                <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
                  {ev.career.summary}
                </p>

                <div className="mt-3 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Skill match</span>
                    <span className="font-mono font-semibold text-slate-800">{ev.technicalMatch}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Difficulty · Timeline</span>
                    <span className="text-slate-700 font-medium">
                      {ev.career.difficulty} · ~{ev.estimatedWeeksToReady}w
                    </span>
                  </div>
                </div>

                {ev.missingSkills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {ev.missingSkills.slice(0, 2).map((gap) => (
                      <span
                        key={gap}
                        className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-700 font-medium"
                      >
                        Gap: {gap}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-sky-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleComparedCareer(ev.career.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                    isCompared
                      ? 'bg-sky-50 text-[#0284C7] border border-sky-300'
                      : 'bg-[#F4F9FC] text-slate-600 hover:text-slate-900 border border-sky-100'
                  }`}
                >
                  {isCompared && <Check className="w-3 h-3" />}
                  {isCompared ? 'Comparing' : 'Compare'}
                </button>
                {isPrimary ? (
                  <span className="text-[11px] font-semibold text-emerald-600">Primary Target</span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPrimaryCareer(ev.career.id);
                      pushToast({
                        title: `Primary Career: ${ev.career.title}`,
                        description: 'Learning Roadmap updated to this role.',
                        variant: 'success',
                      });
                    }}
                    className="text-[11px] font-medium text-[#0284C7] hover:underline"
                  >
                    Set Target →
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <section className="matte-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
              Interactive Comparison (Select 2–3 Careers Above)
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">Side-by-Side Career Matrix</h3>
          </div>
          <span className="text-xs text-slate-500">
            Comparing {comparedEvaluations.length} of 3 slots
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-sky-100 text-xs text-slate-500">
                <th className="py-3 pr-4 font-semibold w-44">Dimension</th>
                {comparedEvaluations.map((ev) => (
                  <th key={ev.career.id} className="py-3 px-4 font-semibold text-slate-900">
                    <div className="flex items-center justify-between gap-2">
                      <span>{ev.career.title}</span>
                      <ScoreBadge score={ev.suitabilityScore} size="sm" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100 text-xs">
              <tr>
                <td className="py-3.5 pr-4 text-slate-500 font-medium">Why It Matches You</td>
                {comparedEvaluations.map((ev) => (
                  <td key={ev.career.id} className="py-3.5 px-4 text-slate-700 align-top">
                    {ev.matchRationale[0]}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-slate-500 font-medium">Current Skill Match</td>
                {comparedEvaluations.map((ev) => (
                  <td key={ev.career.id} className="py-3.5 px-4 align-top">
                    <div className="flex flex-wrap gap-1">
                      {ev.matchedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-slate-500 font-medium">Missing Skills</td>
                {comparedEvaluations.map((ev) => (
                  <td key={ev.career.id} className="py-3.5 px-4 align-top">
                    {ev.missingSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {ev.missingSkills.map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[11px]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-emerald-600 font-medium">All core thresholds met</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-slate-500 font-medium">Learning Difficulty</td>
                {comparedEvaluations.map((ev) => (
                  <td key={ev.career.id} className="py-3.5 px-4 text-slate-800">
                    {ev.career.difficulty} · ~{ev.estimatedWeeksToReady} weeks at{' '}
                    {profile.weeklyLearningHours}h/wk
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-slate-500 font-medium">Relevant Project</td>
                {comparedEvaluations.map((ev) => (
                  <td key={ev.career.id} className="py-3.5 px-4 text-slate-700">
                    {ev.career.recommendedProjects[0]?.title}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass-panel-3d rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-sky-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#0284C7]">
              <Compass className="w-3.5 h-3.5" />
              Detailed Career Deep-Dive
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">{activeDetail.career.title}</h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">{activeDetail.career.summary}</p>
          </div>
          <div className="flex items-center gap-3">
            <ScoreBadge score={activeDetail.suitabilityScore} label="Illustrative Fit" />
            <button
              onClick={() => {
                setPrimaryCareer(activeDetail.career.id);
                navigate('/roadmap');
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <Map className="w-3.5 h-3.5" />
              Open Roadmap
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
              Required Technical &amp; Soft Skills
            </h3>
            <div className="space-y-2.5">
              {activeDetail.career.requiredTechnicalSkills.map((req) => {
                const userSkill = profile.skills.find(
                  (s) => s.name.toLowerCase() === req.name.toLowerCase()
                );
                const val = userSkill?.proficiency ?? 0;
                return (
                  <div key={req.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-800 font-medium">{req.name}</span>
                      <span className="font-mono text-slate-500">
                        {val}% / {req.targetLevel}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-sky-100 overflow-hidden">
                      <div
                        className={`h-full ${
                          val >= req.targetLevel * 0.8 ? 'bg-emerald-500' : 'bg-[#0284C7]'
                        }`}
                        style={{ width: `${Math.min(100, val)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="pt-2 flex flex-wrap gap-1.5">
                {activeDetail.career.requiredSoftSkills.map((s) => (
                  <span
                    key={s.name}
                    className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] text-[#0369A1] font-medium"
                  >
                    Soft: {s.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
              Strengths, Gaps &amp; Rationale
            </h3>
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-sky-100">
                <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Current Strengths
                </p>
                <p className="text-xs text-slate-700 mt-1">
                  {activeDetail.matchedSkills.join(', ') || 'Transferable foundational skills'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-sky-100">
                <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Skill Gaps to Close
                </p>
                <p className="text-xs text-slate-700 mt-1">
                  {activeDetail.missingSkills.join(', ') || 'No critical gaps — deepen portfolio'}
                </p>
              </div>
              <div className="space-y-1.5">
                {activeDetail.matchRationale.map((r) => (
                  <p key={r} className="text-xs text-slate-600 leading-relaxed">
                    • {r}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
              Recommended Projects &amp; Milestones
            </h3>
            <div className="space-y-3">
              {activeDetail.career.recommendedProjects.map((proj) => (
                <div
                  key={proj.title}
                  className="p-3.5 rounded-xl bg-white border border-sky-100"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{proj.title}</p>
                    <span className="text-[10px] font-mono text-[#0284C7]">{proj.difficulty}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">{proj.outcome}</p>
                </div>
              ))}
              <div className="pt-1">
                <p className="text-[11px] font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#0284C7]" />
                  Roadmap Milestones
                </p>
                <ol className="space-y-1 text-xs text-slate-600">
                  {activeDetail.career.milestoneOutline.map((m, idx) => (
                    <li key={m}>
                      <span className="font-mono text-[#0284C7] mr-1.5">0{idx + 1}.</span>
                      {m}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {backendStatus.connected && (
        <section className="matte-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                Backend Relational Skill Gap API ({backendStatus.databaseBackend})
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                {backendSkillGap
                  ? `Database Skill Gap Analysis: ${backendSkillGap.target_role}`
                  : `Available Backend Career Roles (${backendRoles.length})`}
              </h3>
            </div>
            {backendSkillGap && (
              <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs font-mono font-semibold text-[#0369A1]">
                {backendSkillGap.skills_achieved}/{backendSkillGap.total_skills_required} achieved
              </span>
            )}
          </div>

          {backendSkillGap ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {backendSkillGap.skill_analysis.map((item) => (
                <div
                  key={item.skill_id}
                  className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">{item.skill}</span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        item.gap === 0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 flex justify-between">
                    <span>Current: {item.current_level}%</span>
                    <span>Req: {item.required_level}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-sky-100 overflow-hidden">
                    <div
                      className={`h-full ${item.gap === 0 ? 'bg-emerald-500' : 'bg-[#0284C7]'}`}
                      style={{ width: `${Math.min(100, item.current_level)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {backendRoles.map((r) => (
                <span
                  key={r.id}
                  className="px-3 py-1.5 rounded-xl bg-[#F4F9FC] border border-sky-100 text-xs font-medium text-slate-800"
                >
                  {r.name}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
