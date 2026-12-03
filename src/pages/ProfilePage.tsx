import React from 'react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, FileText, FolderGit2, GraduationCap, Sparkles } from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const ProfilePage: React.FC = () => {
  const {
    profile,
    primaryEvaluation,
    resumeAnalysis,
    roadmapPhases,
    interviewReports,
  } = useSkillSight();

  const completedMilestones = roadmapPhases
    .flatMap((p) => p.milestones)
    .filter((m) => m.completed);

  return (
    <div className="space-y-6">
      <div className="glass-panel-3d rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0284C7] to-[#0EA5E9] flex items-center justify-center text-xl font-bold text-white shrink-0 shadow-md">
            {profile.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-slate-900">{profile.fullName}</h1>
              <ScoreBadge score={primaryEvaluation.suitabilityScore} label={primaryEvaluation.career.title} size="sm" />
            </div>
            <p className="text-sm text-slate-700 mt-0.5">
              {profile.degree} · {profile.specialization}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {profile.university} · {profile.semesterOrYear} · {profile.email}
            </p>
          </div>
        </div>

        <Link
          to="/onboarding"
          className="px-4 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-[#0369A1] hover:border-[#0284C7] shrink-0 self-start md:self-center"
        >
          Edit Profile via Onboarding
        </Link>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 matte-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            Skill Development &amp; Readiness Over Time
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Compares earlier baseline assessments with recent project and interview evidence.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={profile.skillHistory} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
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
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="technical" name="Technical Skills" stroke="#0284C7" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="soft" name="Soft Skills" stroke="#0EA5E9" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="readiness" name="Career Readiness" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 matte-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Career Readiness Timeline</h2>
          <div className="space-y-3">
            {[
              { date: 'Oct 2025', title: 'Baseline Profile & Coursework', status: '54% Readiness', done: true },
              { date: 'Nov 2025', title: 'Shipped Resume Analyzer Project', status: '61% Readiness', done: true },
              { date: 'Jan 2026', title: 'Completed Student Performance Prediction', status: '71% Readiness', done: true },
              { date: 'Mar 2026', title: 'Mock Interview & Resume Sync', status: '79% Readiness', done: true },
              { date: 'Next 6 Wks', title: 'Deep Learning + FastAPI Deployment', status: 'Target: 88%+', done: false },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <CheckCircle2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    item.done ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                <div className="flex-1 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-[11px] text-slate-500">{item.date}</p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#0284C7] shrink-0">
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="matte-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#0284C7]" />
            Verified Skills &amp; Interests
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {profile.skills.map((s) => (
              <span
                key={s.id}
                className="px-2.5 py-1 rounded-lg bg-[#F4F9FC] border border-sky-100 text-xs text-slate-800"
              >
                {s.name} <span className="font-mono font-semibold text-[#0284C7]">{s.proficiency}%</span>
              </span>
            ))}
          </div>
          <div className="pt-2 border-t border-sky-100">
            <p className="text-[11px] text-slate-500 mb-1.5">Career Interests</p>
            <p className="text-xs text-slate-700">{profile.interests.join(' · ')}</p>
          </div>
        </div>

        <div className="matte-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <FolderGit2 className="w-4 h-4 text-[#0369A1]" />
            Completed Projects
          </h3>
          {profile.projects.map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100">
              <div className="flex justify-between text-xs font-semibold text-slate-900">
                <span>{p.title}</span>
                <span className="text-slate-500 font-mono">{p.date}</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">{p.impact}</p>
            </div>
          ))}
          <div className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-800 font-medium">
              <FileText className="w-4 h-4 text-[#0284C7]" />
              <span>{resumeAnalysis.fileName}</span>
            </div>
            <Link to="/resume" className="text-[11px] font-semibold text-[#0284C7] hover:underline">
              Inspect
            </Link>
          </div>
        </div>

        <div className="matte-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600" />
            Achievements &amp; Interview History
          </h3>
          <div className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 text-xs">
            <p className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              {completedMilestones.length} Learning Milestones Completed
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Latest: {completedMilestones[completedMilestones.length - 1]?.title ?? 'Active sprint'}
            </p>
          </div>
          {interviewReports.map((rep) => (
            <div
              key={rep.id}
              className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-900">{rep.careerTitle}</p>
                <p className="text-[11px] text-slate-500">
                  {rep.difficulty} · {rep.completedAt}
                </p>
              </div>
              <ScoreBadge score={rep.overallScore} size="sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
