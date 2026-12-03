import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import {
  matchOpportunitiesToStudent,
  OpportunityMatch,
} from '../services/careerEcosystemService';
import { skillSightApi } from '../services/apiClient';
import { ScoreBadge } from '../components/common/ScoreBadge';

interface DisplayMatch extends OpportunityMatch {
  isLiveFeed?: boolean;
}

export const JobsPage: React.FC = () => {
  const { profile } = useSkillSight();
  const [typeFilter, setTypeFilter] = useState<
    'All' | 'Internship' | 'Graduate / Fresher' | 'Full-Time'
  >('All');
  const [graduationYear, setGraduationYear] = useState('2027');
  const [preferredLocation, setPreferredLocation] = useState('Hybrid');
  const [matches, setMatches] = useState<DisplayMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'backend' | 'fallback'>('backend');

  const skillNames = useMemo(() => profile.skills.map((s) => s.name), [profile.skills]);

  useEffect(() => {
    let cancelled = false;
    async function loadMatches() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await skillSightApi.getJobMatches({
          skills: skillNames,
          graduation_year: graduationYear,
          preferred_location: preferredLocation,
        });
        if (cancelled) return;
        const mapped: DisplayMatch[] = res.map((m) => ({
          opportunity: {
            id: m.opportunity.id,
            company: m.opportunity.company,
            title: m.opportunity.title,
            location: m.opportunity.location,
            employmentType: m.opportunity.employment_type,
            experienceRequirement: m.opportunity.experience_requirement,
            educationRequirement: m.opportunity.education_requirement,
            targetGraduationYears: m.opportunity.target_graduation_years,
            requiredSkills: m.opportunity.required_skills,
            deadline: m.opportunity.deadline ?? undefined,
            applicationUrl: m.opportunity.application_url,
            source: m.opportunity.source,
            lastVerifiedDate: m.opportunity.last_verified_date,
          },
          overallMatchScore: m.overall_match_score,
          skillMatchScore: m.skill_match_score,
          matchedSkills: m.matched_skills,
          missingSkills: m.missing_skills,
          graduationFit: m.graduation_fit,
          experienceFit: m.experience_fit,
          locationFit: m.location_fit,
          explainableReasons: m.explainable_reasons,
          recommendedNextStep: m.recommended_next_step,
          isLiveFeed: m.opportunity.is_live_feed,
        }));
        setMatches(mapped);
        setDataSource('backend');
      } catch (err) {
        if (cancelled) return;
        setDataSource('fallback');
        setErrorMsg(
          err instanceof Error
            ? `${err.message} Showing offline demo job catalog.`
            : 'Backend unavailable. Showing offline demo job catalog.'
        );
        setMatches(
          matchOpportunitiesToStudent(skillNames, graduationYear, preferredLocation)
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMatches();
    return () => {
      cancelled = true;
    };
  }, [skillNames, graduationYear, preferredLocation]);

  const visibleMatches = useMemo(() => {
    if (typeFilter === 'All') return matches;
    return matches.filter((m) => m.opportunity.employmentType === typeFilter);
  }, [matches, typeFilter]);

  const hasLiveFeedItems = matches.some((m) => m.isLiveFeed);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Module 9 · Job &amp; Internship Intelligence
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Opportunities &amp; Explainable Eligibility Match
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Distinguishes internships from graduate/full-time roles and explains why each listing
            matches {profile.fullName}&apos;s profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={graduationYear}
            onChange={(e) => setGraduationYear(e.target.value)}
            className="rounded-xl bg-white border border-sky-200 px-3 py-2 text-xs font-medium text-slate-800"
          >
            <option value="2026">Graduating 2026</option>
            <option value="2027">Graduating 2027</option>
            <option value="2028">Graduating 2028</option>
          </select>

          <select
            value={preferredLocation}
            onChange={(e) => setPreferredLocation(e.target.value)}
            className="rounded-xl bg-white border border-sky-200 px-3 py-2 text-xs font-medium text-slate-800"
          >
            <option value="Hybrid">Location: Hybrid</option>
            <option value="Remote">Location: Remote</option>
            <option value="Bengaluru">Location: Bengaluru</option>
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Type Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-sky-100 rounded-xl p-1 shadow-xs">
          {(['All', 'Internship', 'Graduate / Fresher', 'Full-Time'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                typeFilter === t
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Info className="w-4 h-4 text-[#0284C7]" />
          <span>
            {dataSource === 'backend'
              ? hasLiveFeedItems
                ? 'FastAPI Backend · Includes Live Public Remotive Feed + Curated Demo Catalog'
                : 'FastAPI Backend · Curated Demo Catalog'
              : 'Offline Demo Fallback Catalog'}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="matte-card rounded-2xl p-10 flex items-center justify-center gap-2.5 text-xs text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#0284C7]" />
          <span>Computing skill &amp; eligibility matches via FastAPI…</span>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {visibleMatches.map((m) => {
            const opp = m.opportunity;
            return (
              <div
                key={opp.id}
                className="matte-card rounded-2xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            opp.employmentType === 'Internship'
                              ? 'bg-sky-50 border-sky-200 text-[#0284C7]'
                              : opp.employmentType === 'Graduate / Fresher'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                        >
                          {opp.employmentType}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                            m.isLiveFeed
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          {m.isLiveFeed ? 'Live Feed' : 'Demo Catalog'}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">{opp.company}</span>
                      </div>
                      <h2 className="text-base font-bold text-slate-900 mt-1.5">{opp.title}</h2>
                    </div>
                    <ScoreBadge score={m.overallMatchScore} label="Match" />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0284C7]" />
                      {opp.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      {opp.experienceRequirement}
                    </span>
                    {opp.deadline && (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        Deadline: {opp.deadline}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 mt-2">
                    Education: {opp.educationRequirement} · Target Grad:{' '}
                    {opp.targetGraduationYears.join(', ')}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.matchedSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-700 font-medium"
                      >
                        ✓ {sk}
                      </span>
                    ))}
                    {m.missingSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-700 font-medium"
                      >
                        Gap: {sk}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#0369A1] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Explainable Match Assessment
                    </p>
                    {m.explainableReasons.map((r) => (
                      <p key={r} className="text-[11px] text-slate-700 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-[#0284C7] shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </p>
                    ))}
                    <p className="text-[11px] font-medium text-[#0284C7] pt-1">
                      Next step: {m.recommendedNextStep}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-sky-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    Source: {opp.source} · Verified {opp.lastVerifiedDate}
                  </span>
                  <a
                    href={opp.applicationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:opacity-95"
                  >
                    <span>Apply / Official Page</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
