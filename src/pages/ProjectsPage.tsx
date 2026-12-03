import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FolderGit2,
  Github,
  Info,
  Layers,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import { CURATED_PROJECT_BRIEFS, ProjectBrief } from '../services/careerEcosystemService';
import { BackendProjectEvaluationResponse, skillSightApi } from '../services/apiClient';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const ProjectsPage: React.FC = () => {
  const { profile, updateProfile, pushToast } = useSkillSight();
  const [briefs, setBriefs] = useState<ProjectBrief[]>(CURATED_PROJECT_BRIEFS);
  const [selectedId, setSelectedId] = useState(CURATED_PROJECT_BRIEFS[0].id);
  const [githubUrl, setGithubUrl] = useState('https://github.com/alexjohnson/ai-job-matcher');
  const [description, setDescription] = useState(
    'Implemented an explainable skill-to-job matching engine using FastAPI, scikit-learn cosine similarity, and a React TypeScript dashboard.'
  );
  const [docSummary, setDocSummary] = useState(
    'Includes architecture diagram, PostgreSQL schema setup, and pytest integration suite.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<BackendProjectEvaluationResponse | null>(null);
  const [pastSubmissions, setPastSubmissions] = useState<
    Array<{
      id: number;
      project_id: string;
      github_url: string;
      created_at: string | null;
      evaluation: BackendProjectEvaluationResponse;
    }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    async function loadProjects() {
      try {
        const res = await skillSightApi.getProjects();
        if (!cancelled && res.length > 0) {
          const mapped: ProjectBrief[] = res.map((p) => ({
            id: p.id,
            title: p.title,
            problemStatement: p.problem_statement,
            difficulty: p.difficulty,
            skillsRequired: p.skills_required,
            technologies: p.technologies,
            estimatedDuration: p.estimated_duration,
            objectives: p.objectives,
            milestones: p.milestones,
            deliverables: p.deliverables,
            evaluationCriteria: p.evaluation_criteria,
          }));
          setBriefs(mapped);
          setSelectedId(mapped[0].id);
        }
      } catch {
        // fallback to bundled catalog
      }

      try {
        const subRes = await skillSightApi.getProjectSubmissions(profile.id);
        if (!cancelled) setPastSubmissions(subRes.submissions || []);
      } catch {
        // ignore if offline
      }
    }
    loadProjects();
    return () => {
      cancelled = true;
    };
  }, [profile.id]);

  const activeBrief = briefs.find((b) => b.id === selectedId) ?? briefs[0];

  const handleEvaluateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await skillSightApi.evaluateProject({
        student_id: profile.id,
        project_id: activeBrief.id,
        project_title: activeBrief.title,
        github_url: githubUrl.trim(),
        description: description.trim(),
        documentation_summary: docSummary.trim(),
      });
      setEvaluation(res);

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
              impact: `Evaluated via FastAPI at ${res.overall_score}% completeness & documentation score.`,
              status: 'Completed',
              date: 'Today',
            },
            ...prev.projects,
          ],
        };
      });

      const refreshed = await skillSightApi.getProjectSubmissions(profile.id).catch(() => null);
      if (refreshed) setPastSubmissions(refreshed.submissions || []);

      pushToast({
        title: 'Project Evaluated & Saved',
        description: `FastAPI scored ${activeBrief.title} at ${res.overall_score}% and persisted to database.`,
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not reach FastAPI to evaluate project submission.';
      setSubmitError(msg);
      pushToast({
        title: 'Project Evaluation Failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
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
          Convert learned skills into verifiable portfolio projects evaluated and persisted via
          FastAPI.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {briefs.map((proj) => {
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

        <div className="lg:col-span-6 space-y-5">
          <form onSubmit={handleEvaluateSubmit} className="glass-panel-3d rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Github className="w-4 h-4 text-[#0284C7]" />
              Submit Project for Backend Evaluation
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                required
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
                required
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

            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0284C7]" />
              Evaluation checks your submitted metadata and explanation via FastAPI — SkillSight
              never claims to access private repository code without authorized integration.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Evaluating via FastAPI…
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Evaluate &amp; Persist to Database
                </>
              )}
            </button>
          </form>

          {evaluation && (
            <div className="matte-card-elevated rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#0284C7]" />
                  Project Evaluation Summary (Saved)
                </h4>
                <ScoreBadge score={evaluation.overall_score} label="Overall" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                  <p className="text-[10px] text-slate-500">Relevance</p>
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {evaluation.skill_relevance_score}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                  <p className="text-[10px] text-slate-500">Completeness</p>
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {evaluation.completeness_score}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                  <p className="text-[10px] text-slate-500">Docs</p>
                  <p className="text-sm font-bold font-mono text-slate-900">
                    {evaluation.documentation_score}%
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">{evaluation.evaluation_scope_note}</p>
              <div className="flex flex-wrap gap-1.5">
                {evaluation.verified_skills_unlocked.map((sk) => (
                  <span
                    key={sk}
                    className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700"
                  >
                    Unlocked: {sk}
                  </span>
                ))}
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

          {pastSubmissions.length > 0 && (
            <div className="matte-card rounded-2xl p-5 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Saved Project Submissions ({pastSubmissions.length})
              </h4>
              <div className="space-y-2">
                {pastSubmissions.slice(0, 3).map((s) => (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {s.evaluation.project_title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{s.github_url}</p>
                    </div>
                    <ScoreBadge score={s.evaluation.overall_score} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
