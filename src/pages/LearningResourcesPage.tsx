import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  CURATED_LEARNING_RESOURCES,
  LearningResource,
} from '../services/careerEcosystemService';
import { skillSightApi } from '../services/apiClient';
import { useSkillSight } from '../context/SkillSightContext';

function estimateMinutes(duration: string): number {
  const m = duration.match(/(\d+)/);
  return m ? Number(m[1]) * 60 : 360;
}

export const LearningResourcesPage: React.FC = () => {
  const { primaryEvaluation, pushToast } = useSkillSight();

  const [resources, setResources] = useState<LearningResource[]>(CURATED_LEARNING_RESOURCES);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState('FastAPI Backend');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [bookmarks, setBookmarks] = useState<string[]>(['res-dsa-yt', 'res-lc-150']);
  const [completed, setCompleted] = useState<string[]>(['res-sqlbolt']);
  const [quizOpenId, setQuizOpenId] = useState<string | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    async function loadResources() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const items = await skillSightApi.getResources();
        if (cancelled) return;
        const mapped: LearningResource[] = items.map((r) => ({
          id: r.id,
          title: r.title,
          skill: r.skill,
          difficulty: r.difficulty,
          type: r.resource_type,
          url: r.url,
          duration: r.duration,
          durationMinutes: estimateMinutes(r.duration),
          whyRecommended: r.why_recommended,
          outcome: r.outcome,
        }));
        setResources(mapped);
        setSourceLabel('FastAPI Backend');
      } catch (err) {
        if (cancelled) return;
        setSourceLabel('Offline Fallback');
        setErrorMsg(
          err instanceof Error
            ? `${err.message} Showing offline curated catalog.`
            : 'Backend unavailable. Showing offline curated catalog.'
        );
        setResources(CURATED_LEARNING_RESOURCES);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadResources();
    return () => {
      cancelled = true;
    };
  }, []);

  const skillsList = useMemo(
    () => ['All', ...Array.from(new Set(resources.map((r) => r.skill)))],
    [resources]
  );

  const filteredResources = useMemo(() => {
    return resources.filter((r) => {
      const skillMatch = selectedSkill === 'All' || r.skill === selectedSkill;
      const typeMatch = selectedType === 'All' || r.type === selectedType;
      return skillMatch && typeMatch;
    });
  }, [resources, selectedSkill, selectedType]);

  const totalMinutesLearned = useMemo(
    () =>
      resources
        .filter((r) => completed.includes(r.id))
        .reduce((acc, r) => acc + r.durationMinutes, 0),
    [resources, completed]
  );

  const toggleBookmark = (res: LearningResource) => {
    setBookmarks((prev) =>
      prev.includes(res.id) ? prev.filter((i) => i !== res.id) : [...prev, res.id]
    );
  };

  const toggleCompleted = (res: LearningResource) => {
    const wasDone = completed.includes(res.id);
    setCompleted((prev) =>
      wasDone ? prev.filter((i) => i !== res.id) : [...prev, res.id]
    );
    pushToast({
      title: wasDone ? 'Marked as in progress' : 'Resource Completed',
      description: `${res.title} (${res.duration})`,
      variant: wasDone ? 'info' : 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Module 4 · Curated Verified Catalog ({sourceLabel})
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Smart Learning Resource Engine
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Personalized for your {primaryEvaluation.career.title} gaps using verified videos,
            courses, books, official docs, and coding practice sites.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white border border-sky-100 text-xs">
            <span className="text-slate-500">Tracked Time:</span>{' '}
            <strong className="font-mono text-[#0284C7]">
              {(totalMinutesLearned / 60).toFixed(1)} hrs
            </strong>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white border border-sky-100 text-xs">
            <span className="text-slate-500">Completed:</span>{' '}
            <strong className="font-mono text-emerald-600">
              {completed.length}/{resources.length}
            </strong>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="matte-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {skillsList.map((sk) => (
            <button
              key={sk}
              onClick={() => setSelectedSkill(sk)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                selectedSkill === sk
                  ? 'bg-[#0284C7] border-[#0284C7] text-white'
                  : 'bg-[#F4F9FC] border-sky-100 text-slate-600 hover:border-sky-300'
              }`}
            >
              {sk}
            </button>
          ))}
        </div>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="rounded-xl bg-[#F4F9FC] border border-sky-200 px-3 py-1.5 text-xs font-medium text-slate-800"
        >
          <option value="All">All Resource Types</option>
          <option value="YouTube Playlist">YouTube Playlist</option>
          <option value="Coding Practice">Coding Practice</option>
          <option value="Online Course">Online Course</option>
          <option value="Book">Book</option>
          <option value="Official Documentation">Official Documentation</option>
          <option value="Article / Tutorial">Article / Tutorial</option>
        </select>
      </div>

      {loading ? (
        <div className="matte-card rounded-2xl p-10 flex items-center justify-center gap-2 text-xs text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#0284C7]" />
          <span>Loading curated resources from FastAPI…</span>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filteredResources.map((res) => {
            const isSaved = bookmarks.includes(res.id);
            const isDone = completed.includes(res.id);
            return (
              <div
                key={res.id}
                className="matte-card rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-semibold text-[#0284C7]">
                          {res.type}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">{res.difficulty}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="w-3 h-3" /> {res.duration}
                        </span>
                      </div>
                      <h2 className="text-base font-bold text-slate-900 mt-2">{res.title}</h2>
                      <p className="text-xs font-medium text-[#0369A1] mt-0.5">
                        Skill covered: {res.skill}
                      </p>
                    </div>
                    <button
                      onClick={() => toggleBookmark(res)}
                      className={`p-2 rounded-xl border transition-colors ${
                        isSaved
                          ? 'bg-sky-50 border-[#0284C7] text-[#0284C7]'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-[#0284C7]'
                      }`}
                      title="Bookmark resource"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-1 text-xs">
                    <p className="text-slate-700">
                      <strong className="text-slate-900">Why recommended:</strong>{' '}
                      {res.whyRecommended}
                    </p>
                    <p className="text-slate-600">
                      <strong className="text-slate-900">Outcome:</strong> {res.outcome}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-sky-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleCompleted(res)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border ${
                        isDone
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-white border-sky-200 text-slate-700 hover:border-[#0284C7]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isDone ? 'Completed' : 'Mark Complete'}
                    </button>
                    <button
                      onClick={() => {
                        setQuizOpenId(quizOpenId === res.id ? null : res.id);
                        setQuizAnswer('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#F4F9FC] border border-sky-100 text-xs font-medium text-[#0284C7] inline-flex items-center gap-1"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Quick Check
                    </button>
                  </div>

                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Open Verified URL
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {quizOpenId === res.id && (
                  <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-900">
                      Knowledge Check ({res.skill}): What key tradeoff did you practice here?
                    </p>
                    <div className="flex gap-2">
                      <input
                        value={quizAnswer}
                        onChange={(e) => setQuizAnswer(e.target.value)}
                        placeholder="Summarize one concept in a sentence..."
                        className="flex-1 rounded-lg bg-white border border-sky-200 px-3 py-1.5 text-xs text-slate-900"
                      />
                      <button
                        onClick={() => {
                          if (!quizAnswer.trim()) return;
                          pushToast({
                            title: 'Knowledge Check Recorded',
                            description: `Logged reflection for ${res.skill}.`,
                            variant: 'success',
                          });
                          setQuizOpenId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0284C7] text-xs font-semibold text-white"
                      >
                        Submit
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="matte-card rounded-2xl p-4 flex items-center gap-2.5 text-xs text-slate-600">
        <Sparkles className="w-4 h-4 text-[#0284C7] shrink-0" />
        <span>
          Curated Catalog served from FastAPI — external URLs point directly to verified official
          documentation, CS50, LeetCode, HackerRank, and SQLBolt pages.
        </span>
      </div>
    </div>
  );
};
