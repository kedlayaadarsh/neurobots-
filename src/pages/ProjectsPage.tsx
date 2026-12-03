import React, { useState } from 'react';
import {
  CheckCircle2,
  FolderGit2,
  Github,
  Info,
  Layers,
  Send,
  Sparkles,
} from 'lucide-react';
import { CURATED_PROJECT_BRIEFS } from '../services/careerEcosystemService';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const ProjectsPage: React.FC = () => {
  const { updateProfile, pushToast } = useSkillSight();
  const [selectedId, setSelectedId] = useState(CURATED_PROJECT_BRIEFS[0].id);
  const [githubUrl, setGithubUrl] = useState('https://github.com/alexjohnson/ai-job-matcher');
  const [description, setDescription] = useState(
    'Implemented an explainable skill-to-job matching engine using FastAPI, scikit-learn cosine similarity, and a React TypeScript dashboard.'
  );
  const [docSummary, setDocSummary] = useState(
    'Includes architecture diagram, PostgreSQL schema setup, and pytest integration suite.'
  );
  const [evaluation, setEvaluation] = useState<{
    overall: number;
    relevance: number;
    completeness: number;
    documentation: number;
    feedback: string[];
  } | null>(null);

  const activeBrief =
    CURATED_PROJECT_BRIEFS.find((b) => b.id === selectedId) ?? CURATED_PROJECT_BRIEFS[0];

  const handleEvaluateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasGithub = githubUrl.trim().toLowerCase().startsWith('https://github.com/');
    const descWords = description.trim().split(/\s+/).length;
    const docWords = docSummary.trim().split(/\s+/).length;

    const relevance = descWords >= 12 ? 86 : 70;
    const completeness = hasGithub ? 88 : 66;
    const documentation = docWords >= 8 ? 89 : 68;
    const overall = Math.round(relevance * 0.4 + completeness * 0.35 + documentation * 0.25);

    setEvaluation({
      overall,
      relevance,
      completeness,
      documentation,
      feedback: [
        hasGithub
          ? 'Public GitHub repository URL format verified.'
          : 'Provide a valid https://github.com/owner/repo URL.',
        'Submitted architecture summary demonstrates applied backend & skill integration.',
        'Added project proof to your Skill Evidence Graph and profile.',
      ],
    });

    updateProfile((prev) => {
      const exists = prev.projects.some(
        (p) => p.title.toLowerCase() === activeBrief.title.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        projects: [
          {
            id: `proj-${Date.now()}`,
            title: activeBrief.title,
            description,
            skillsUsed: activeBrief.skillsRequired,
            impact: `Evaluated at ${overall}% completeness & documentation score.`,
            status: 'Completed',
            date: 'Mar 2026',
          },
          ...prev.projects,
        ],
      };
    });

    pushToast({
      title: 'Project Submission Evaluated',
      description: `Updated Skill Evidence Graph with ${activeBrief.title}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
          Module 5 · Build &amp; Prove It
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
          Project-Based Learning &amp; GitHub Evaluation
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Convert learned skills into verifiable portfolio projects and link completed builds
          directly to your Skill Evidence Graph.
        </p>
      </div>

      {/* Project Selector */}
      <div className="grid md:grid-cols-2 gap-4">
        {CURATED_PROJECT_BRIEFS.map((proj) => {
          const active = proj.id === activeBrief.id;
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => {
                setSelectedId(proj.id);
                setEvaluation(null);
              }}
              className={`text-left rounded-2xl p-5 transition-all ${
                active
                  ? 'matte-card-elevated border-[#0284C7] ring-2 ring-[#0284C7]/20'
                  : 'matte-card hover:border-sky-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#0284C7]">
                  {proj.difficulty} · {proj.estimatedDuration}
                </span>
                <FolderGit2 className="w-4 h-4 text-[#0284C7]" />
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-1">{proj.title}</h2>
              <p className="text-xs text-slate-600 mt-1.5">{proj.problemStatement}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {proj.technologies.map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded bg-sky-50 border border-sky-100 text-[10px] font-medium text-[#0369A1]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Milestones & Evaluation Rubric */}
        <div className="lg:col-span-6 matte-card rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0284C7]" />
              Step-by-Step Build Milestones
            </h3>
            <ol className="mt-3 space-y-2">
              {activeBrief.milestones.map((m, idx) => (
                <li
                  key={m}
                  className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100 text-xs text-slate-800 flex items-center gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-white border border-sky-200 text-[10px] font-mono font-semibold text-[#0284C7] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span>{m}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="pt-4 border-t border-sky-100 grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold text-slate-900 mb-1.5">Expected Deliverables</p>
              <ul className="space-y-1 text-slate-600">
                {activeBrief.deliverables.map((d) => (
                  <li key={d}>• {d}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-900 mb-1.5">Evaluation Criteria</p>
              <ul className="space-y-1 text-slate-600">
                {activeBrief.evaluationCriteria.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* GitHub Submission & Evaluation */}
        <div className="lg:col-span-6 space-y-5">
          <form onSubmit={handleEvaluateSubmit} className="glass-panel-3d rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Github className="w-4 h-4 text-[#0284C7]" />
              Submit Project for Evaluation
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Technical Explanation &amp; Architecture
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Documentation &amp; Screenshot Notes
              </label>
              <textarea
                rows={2}
                value={docSummary}
                onChange={(e) => setDocSummary(e.target.value)}
                className="w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0284C7]" />
              Evaluation checks your submitted metadata and explanation — SkillSight never claims to
              access private repository code without authorized integration.
            </p>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white inline-flex items-center justify-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              Evaluate &amp; Update Skill Evidence Graph
            </button>
          </form>

          {evaluation && (
            <div className="matte-card-elevated rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#0284C7]" />
                  Project Evaluation Summary
                </h4>
                <ScoreBadge score={evaluation.overall} label="Overall" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                  <p className="text-[10px] text-slate-500">Relevance</p>
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {evaluation.relevance}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                  <p className="text-[10px] text-slate-500">Completeness</p>
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {evaluation.completeness}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                  <p className="text-[10px] text-slate-500">Docs</p>
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {evaluation.documentation}%
                  </p>
                </div>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {evaluation.feedback.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
