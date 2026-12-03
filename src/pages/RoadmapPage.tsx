import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Code2,
  FolderGit2,
  GitBranch,
  LayoutList,
  Sparkles,
} from 'lucide-react';
import { CAREERS } from '../data/mockCareers';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';
import { CareerId, SkillLevel } from '../types';

export const RoadmapPage: React.FC = () => {
  const {
    profile,
    roadmapPhases,
    toggleMilestone,
    setPrimaryCareer,
    primaryEvaluation,
    pushToast,
    backendStatus,
    backendRoadmap,
    generateBackendRoadmap,
    toggleBackendTaskStatus,
  } = useSkillSight();

  const [generatingDbRoadmap, setGeneratingDbRoadmap] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const [levelFilter, setLevelFilter] = useState<'All' | SkillLevel>('All');
  const [viewMode, setViewMode] = useState<'tree' | 'cards'>('tree');
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({});

  const filteredPhases = useMemo(() => {
    if (levelFilter === 'All') return roadmapPhases;
    return roadmapPhases.filter((p) => p.level === levelFilter);
  }, [roadmapPhases, levelFilter]);

  const allMilestones = roadmapPhases.flatMap((p) => p.milestones);
  const completedCount = allMilestones.filter((m) => m.completed).length;
  const completionPct = Math.round(
    (completedCount / Math.max(1, allMilestones.length)) * 100
  );

  const isExpanded = (phaseId: string) => expandedPhases[phaseId] ?? true;
  const toggleExpand = (phaseId: string) =>
    setExpandedPhases((prev) => ({ ...prev, [phaseId]: !isExpanded(phaseId) }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Personalized Learning Roadmap
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            {primaryEvaluation.career.title} Mastery Path
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Structured around your current strengths and identified gaps (
            {primaryEvaluation.missingSkills.slice(0, 3).join(', ') || 'Portfolio Polish'}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-sky-100 rounded-xl p-1 shadow-xs">
            <button
              onClick={() => setViewMode('tree')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'tree'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              Tree View
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === 'cards'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              Detailed Cards
            </button>
          </div>

          <select
            value={profile.primaryCareerId}
            onChange={(e) => {
              const id = e.target.value as CareerId;
              setPrimaryCareer(id);
              pushToast({
                title: 'Roadmap Regenerated',
                description: `Switched roadmap target to ${CAREERS.find((c) => c.id === id)?.title}.`,
                variant: 'info',
              });
            }}
            className="rounded-xl bg-white border border-sky-200 px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0284C7]"
          >
            {CAREERS.map((c) => (
              <option key={c.id} value={c.id}>
                Target: {c.title}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-white border border-sky-100 rounded-xl p-1 shadow-xs">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  levelFilter === lvl
                    ? 'bg-[#0284C7] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-panel-3d rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-900">
              Overall Roadmap Progress ({completedCount} of {allMilestones.length} milestones)
            </span>
            <ScoreBadge score={completionPct} size="sm" />
          </div>
          <div className="h-2 rounded-full bg-sky-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#0284C7] to-[#16A34A] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {backendStatus.connected && (
            <button
              type="button"
              disabled={generatingDbRoadmap}
              onClick={async () => {
                setGeneratingDbRoadmap(true);
                try {
                  await generateBackendRoadmap();
                  pushToast({
                    title: 'Database Roadmap Synced',
                    description: 'Generated and persisted SQL roadmap tasks in FastAPI.',
                    variant: 'success',
                  });
                } catch (err) {
                  pushToast({
                    title: 'Roadmap Generation Failed',
                    description: err instanceof Error ? err.message : 'Unable to generate roadmap.',
                    variant: 'error',
                  });
                } finally {
                  setGeneratingDbRoadmap(false);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-[#0369A1] hover:border-[#0284C7] disabled:opacity-60"
            >
              {generatingDbRoadmap
                ? 'Saving to DB…'
                : backendRoadmap
                ? 'Regenerate SQL Roadmap'
                : 'Generate SQL Roadmap'}
            </button>
          )}
          <Link
            to="/simulator"
            className="text-xs font-semibold text-[#0284C7] hover:underline shrink-0"
          >
            Simulate faster pace →
          </Link>
        </div>
      </div>

      {backendStatus.connected && backendRoadmap && (
        <div className="matte-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                Persisted SQL Roadmap ({backendStatus.databaseBackend})
              </span>
              <h2 className="text-sm font-bold text-slate-900">
                {backendRoadmap.title} — {backendRoadmap.progress_summary.completed_tasks}/
                {backendRoadmap.progress_summary.total_tasks} tasks (
                {backendRoadmap.progress_summary.completion_percentage}%)
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 capitalize">
              {backendRoadmap.status}
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {backendRoadmap.plan.slice(0, 4).map((step) => (
              <div
                key={`${step.step}-${step.skill}`}
                className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    Step {step.step}: {step.skill}
                  </span>
                  <span className="font-mono text-[11px] text-[#0284C7]">
                    Gap {step.gap}% · {step.status}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {step.tasks.map((task) => {
                    const done = task.status === 'completed';
                    return (
                      <button
                        key={task.task_id}
                        type="button"
                        disabled={updatingTaskId === task.task_id}
                        onClick={async () => {
                          setUpdatingTaskId(task.task_id);
                          try {
                            await toggleBackendTaskStatus(
                              backendRoadmap.roadmap_id,
                              task.task_id,
                              done ? 'pending' : 'completed'
                            );
                          } finally {
                            setUpdatingTaskId(null);
                          }
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-2 transition-colors ${
                          done
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 line-through'
                            : 'bg-white border-sky-100 text-slate-700 hover:border-[#0284C7]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{task.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {filteredPhases.length === 0 ? (
        <div className="matte-card rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-700">
            No phases match the <strong>{levelFilter}</strong> filter for this track.
          </p>
          <button
            onClick={() => setLevelFilter('All')}
            className="mt-3 text-xs font-semibold text-[#0284C7] hover:underline"
          >
            Show all phases
          </button>
        </div>
      ) : viewMode === 'tree' ? (
        /* Hierarchical Curriculum Tree View (White & Sea Blue) */
        <div className="matte-card-elevated rounded-3xl p-6 sm:p-8">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-sky-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center">
                <GitBranch className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {primaryEvaluation.career.title} — Curriculum Tree
                </h2>
                <p className="text-xs text-slate-500">
                  Expand branches to inspect milestones, mini-projects, and learning resources.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-[#0284C7] bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
              {filteredPhases.length} Branches
            </span>
          </div>

          <div className="space-y-4">
            {filteredPhases.map((phase) => {
              const open = isExpanded(phase.id);
              const phaseDone = phase.milestones.filter((m) => m.completed).length;
              const phaseTotal = phase.milestones.length;
              const complete = phaseDone === phaseTotal && phaseTotal > 0;

              return (
                <div key={phase.id} className="rounded-2xl border border-sky-100 bg-[#F8FBFD]">
                  <button
                    type="button"
                    onClick={() => toggleExpand(phase.id)}
                    className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-sky-50/60 transition-colors rounded-2xl"
                  >
                    <div className="flex items-center gap-3">
                      {open ? (
                        <ChevronDown className="w-4 h-4 text-[#0284C7]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                      <span className="px-2.5 py-0.5 rounded-md bg-white border border-sky-200 text-[11px] font-mono font-semibold text-[#0284C7]">
                        P{String(phase.phaseNumber).padStart(2, '0')}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{phase.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {phase.level} · {phase.estimatedDuration} · Skills:{' '}
                          {phase.requiredSkills.join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {phase.fromInterviewGap && (
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-300 text-[11px] font-medium text-[#0284C7]">
                          Interview Gap
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          complete
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-white text-slate-700 border border-sky-200'
                        }`}
                      >
                        {phaseDone}/{phaseTotal} done
                      </span>
                    </div>
                  </button>

                  {open && (
                    <div className="px-5 pb-5 pt-1">
                      <div className="ml-4 pl-5 border-l-2 border-sky-200 space-y-3">
                        {/* Milestones */}
                        {phase.milestones.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              toggleMilestone(phase.id, m.id);
                              pushToast({
                                title: m.completed
                                  ? 'Milestone marked incomplete'
                                  : 'Milestone Completed',
                                description: m.title,
                                variant: m.completed ? 'info' : 'success',
                              });
                            }}
                            className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                              m.completed
                                ? 'bg-emerald-50/60 border-emerald-200 text-slate-600'
                                : 'bg-white border-sky-100 hover:border-[#0284C7] text-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {m.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-sky-400 shrink-0" />
                              )}
                              <span
                                className={`text-xs font-medium ${
                                  m.completed ? 'line-through text-slate-500' : 'text-slate-900'
                                }`}
                              >
                                {m.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-slate-500 shrink-0">
                              {m.durationHours}h
                            </span>
                          </button>
                        ))}

                        {/* Leaf node: Mini-Project + Assignments */}
                        <div className="grid md:grid-cols-2 gap-3 pt-1">
                          <div className="p-3.5 rounded-xl bg-white border border-sky-200">
                            <p className="text-[11px] font-semibold text-[#0284C7] flex items-center gap-1.5">
                              <FolderGit2 className="w-3.5 h-3.5" />
                              Mini-Project: {phase.miniProject.title}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-1">
                              {phase.miniProject.description}
                            </p>
                          </div>
                          <div className="p-3.5 rounded-xl bg-white border border-sky-100">
                            <p className="text-[11px] font-semibold text-slate-800 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-[#0284C7]" />
                              Resources &amp; Assignments
                            </p>
                            <p className="text-[11px] text-slate-600 mt-1">
                              {phase.resources.map((r) => r.title).join(' · ')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredPhases.map((phase) => {
            const phaseDone = phase.milestones.filter((m) => m.completed).length;
            const phaseTotal = phase.milestones.length;
            const isPhaseComplete = phaseDone === phaseTotal && phaseTotal > 0;

            return (
              <div
                key={phase.id}
                className={`rounded-2xl p-6 transition-colors ${
                  phase.fromInterviewGap ? 'glass-panel-3d border-[#0284C7]' : 'matte-card'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-sky-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[#0284C7]">
                        PHASE {String(phase.phaseNumber).padStart(2, '0')}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[11px] text-[#0369A1]">
                        {phase.level}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="w-3 h-3" />
                        {phase.estimatedDuration}
                      </span>
                      {phase.fromInterviewGap && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 border border-sky-300 text-[11px] text-[#0369A1]">
                          <Sparkles className="w-3 h-3" />
                          Added from Interview Report
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 mt-1.5">{phase.title}</h2>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      isPhaseComplete
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-[#F4F9FC] text-slate-700 border border-sky-200'
                    }`}
                  >
                    {phaseDone}/{phaseTotal} milestones done
                  </span>
                </div>

                <div className="mt-5 grid lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                        Learning Objectives
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {phase.objectives.map((obj) => (
                          <li key={obj}>• {obj}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {phase.requiredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[11px] text-[#0369A1] font-medium"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>

                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2">
                        Interactive Milestones (Click to Toggle)
                      </p>
                      <div className="space-y-2">
                        {phase.milestones.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              toggleMilestone(phase.id, m.id);
                              pushToast({
                                title: m.completed
                                  ? 'Milestone marked incomplete'
                                  : 'Milestone Completed',
                                description: m.title,
                                variant: m.completed ? 'info' : 'success',
                              });
                            }}
                            className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                              m.completed
                                ? 'bg-emerald-50/70 border-emerald-200 text-slate-600'
                                : 'bg-[#F4F9FC] border-sky-100 hover:border-[#0284C7] text-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {m.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-sky-400 shrink-0" />
                              )}
                              <span
                                className={`text-xs font-medium truncate ${
                                  m.completed ? 'line-through text-slate-500' : 'text-slate-900'
                                }`}
                              >
                                {m.title}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-slate-500 shrink-0">
                              {m.durationHours}h
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <div className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                      <p className="text-[11px] font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#0284C7]" />
                        Recommended Resources
                      </p>
                      <div className="space-y-2">
                        {phase.resources.map((res) => (
                          <div key={res.title} className="flex items-center justify-between text-xs">
                            <div className="min-w-0 pr-2">
                              <p className="text-slate-900 font-medium truncate">{res.title}</p>
                              <p className="text-[11px] text-slate-500">
                                {res.type} · {res.provider}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-slate-500 shrink-0">
                              {res.duration}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                      <p className="text-[11px] font-semibold text-slate-800 mb-1.5 flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5 text-emerald-600" />
                        Practical Assignments
                      </p>
                      <ul className="space-y-1 text-[11px] text-slate-600">
                        {phase.practicalAssignments.map((a) => (
                          <li key={a}>• {a}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
                      <p className="text-[11px] font-semibold text-[#0369A1] flex items-center gap-1.5">
                        <FolderGit2 className="w-3.5 h-3.5" />
                        Mini-Project: {phase.miniProject.title}
                      </p>
                      <p className="text-[11px] text-slate-700 mt-1 leading-relaxed">
                        {phase.miniProject.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
