import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileRejection, useDropzone } from 'react-dropzone';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  Info,
  Loader2,
  Sparkles,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import { analyzeResumeWithBackend, simulateResumeAnalysis } from '../services/resumeService';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const ResumePage: React.FC = () => {
  const {
    profile,
    updateProfile,
    resumeAnalysis,
    setResumeAnalysis,
    setResumeTransferredToExplorer,
    pushToast,
  } = useSkillSight();
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const navigate = useNavigate();

  const onDrop = useCallback(
    async (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (fileRejections.length > 0 && acceptedFiles.length === 0) {
        const msg =
          fileRejections[0]?.errors?.[0]?.message ||
          'Unsupported file type. Please upload a PDF or DOCX resume.';
        setUploadError(msg);
        pushToast({ title: 'Unsupported File', description: msg, variant: 'error' });
        return;
      }

      const file = acceptedFiles[0];
      if (!file) return;
      setUploadError(null);
      setAnalyzing(true);
      try {
        const result = await analyzeResumeWithBackend(file, profile);
        setResumeAnalysis(result);
        pushToast({
          title: 'Resume Extracted via FastAPI',
          description: `Detected ${result.extractedTechnicalSkills.length} technical skill(s) from ${file.name} (${result.extractorUsed}).`,
          variant: 'success',
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not extract readable text from this resume file.';
        setUploadError(msg);
        pushToast({ title: 'Resume Extraction Failed', description: msg, variant: 'error' });
      } finally {
        setAnalyzing(false);
      }
    },
    [profile, setResumeAnalysis, pushToast]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
  });

  const handleSampleSimulate = async () => {
    setUploadError(null);
    const mockFile = new File(['sample'], 'Alex_Johnson_AI_ML_Resume_v2.pdf', {
      type: 'application/pdf',
    });
    setAnalyzing(true);
    const result = await simulateResumeAnalysis(mockFile, profile);
    setResumeAnalysis(result);
    setAnalyzing(false);
    pushToast({
      title: 'Demo Sample Loaded',
      description: 'Showing sample preview (upload a real PDF/DOCX for backend parsing).',
      variant: 'info',
    });
  };

  const handleSyncSkillsToProfile = () => {
    if (resumeAnalysis.extractedTechnicalSkills.length === 0) return;
    updateProfile((prev) => {
      const existingNames = new Set(prev.skills.map((s) => s.name.toLowerCase()));
      const additions = resumeAnalysis.extractedTechnicalSkills
        .filter((name) => !existingNames.has(name.toLowerCase()))
        .map((name) => ({
          id: `sk-${name.toLowerCase().replace(/\W+/g, '-')}`,
          name,
          category: 'technical' as const,
          proficiency: 65,
          verifiedBy: ['resume' as const],
          lastUpdated: 'Just now',
        }));
      return { ...prev, skills: [...prev.skills, ...additions] };
    });
    pushToast({
      title: 'Skills Synced to Profile',
      description: `Added extracted skills from ${resumeAnalysis.fileName} to your SkillSight profile & database.`,
      variant: 'success',
    });
  };

  const handleCompareWithCareer = () => {
    setResumeTransferredToExplorer(true);
    pushToast({
      title: 'Resume Context Linked',
      description: 'Transferred extracted skills to Career Path Explorer.',
      variant: 'success',
    });
    navigate('/careers');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#0284C7]">
            Resume Intelligence
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Resume Extraction &amp; Role Readiness
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a real PDF or DOCX resume to extract text via FastAPI (PyMuPDF / python-docx),
            detect skills, and inspect structural diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleSyncSkillsToProfile}
            disabled={resumeAnalysis.extractedTechnicalSkills.length === 0}
            className="px-4 py-2.5 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-[#0369A1] hover:border-[#0284C7] disabled:opacity-50"
          >
            Sync Skills to Profile
          </button>
          <button
            onClick={handleCompareWithCareer}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs sm:text-sm font-semibold text-white hover:opacity-95 transition-opacity inline-flex items-center gap-2 shadow-sm"
          >
            <Compass className="w-4 h-4" />
            <span>Compare With Career</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 matte-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div
              {...getRootProps()}
              className={`rounded-2xl border-2 border-dashed p-7 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-[#0284C7] bg-sky-50'
                  : 'border-sky-200 hover:border-[#0284C7] bg-[#F4F9FC]'
              }`}
            >
              <input {...getInputProps()} />
              {analyzing ? (
                <div className="py-4 flex flex-col items-center gap-2">
                  <Loader2 className="w-8 h-8 text-[#0284C7] animate-spin" />
                  <p className="text-sm font-semibold text-slate-900">Extracting resume via FastAPI…</p>
                  <p className="text-xs text-slate-500">Parsing text, skills, links, and section metrics</p>
                </div>
              ) : (
                <>
                  <UploadCloud className="w-9 h-9 text-[#0284C7] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-900">
                    Drag &amp; drop PDF or DOCX resume
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    or click to browse local files (parsed on backend via PyMuPDF / python-docx)
                  </p>
                </>
              )}
            </div>

            {uploadError && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <FileText className="w-4 h-4 text-[#0284C7]" />
                <span className="font-medium truncate max-w-[200px]">
                  {resumeAnalysis.fileName}
                </span>
                <span className="text-slate-400">({resumeAnalysis.fileSizeLabel})</span>
              </div>
              <button
                onClick={handleSampleSimulate}
                className="text-[#0284C7] hover:underline font-semibold"
              >
                Load demo sample
              </button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-sky-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-600">Illustrative Compatibility Score</span>
              <ScoreBadge score={resumeAnalysis.compatibilityScore} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-600">Resume Completeness Indicator</span>
              <span className="text-xs font-mono font-semibold text-slate-900">
                {resumeAnalysis.completenessScore}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-sky-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0284C7] to-[#16A34A]"
                style={{ width: `${resumeAnalysis.completenessScore}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0284C7]" />
              {resumeAnalysis.isSimulatedFallback
                ? 'Demo sample preview loaded — upload a PDF or DOCX file for real backend extraction.'
                : `Parsed via backend (${resumeAnalysis.extractorUsed || 'PyMuPDF / python-docx'}). Keywords do not prove mastery without project or interview validation.`}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 glass-panel-3d rounded-2xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-sky-100">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                Parsed Document Preview
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                {resumeAnalysis.extractedPersonal.name}
              </h2>
              <p className="text-xs text-slate-600">
                {resumeAnalysis.extractedPersonal.email} ·{' '}
                {resumeAnalysis.extractedPersonal.location} ·{' '}
                {resumeAnalysis.extractedPersonal.portfolio}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-mono text-[#0369A1]">
              {resumeAnalysis.fileType} · {resumeAnalysis.analyzedAt}
            </span>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1">
                Education Extracted
              </p>
              {resumeAnalysis.extractedEducation.map((ed) => (
                <div
                  key={ed.degree}
                  className="p-3 rounded-xl bg-white border border-sky-100 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{ed.degree}</p>
                    <p className="text-xs text-slate-600">{ed.institution}</p>
                  </div>
                  <div className="text-right text-xs text-slate-700 font-mono">
                    <p>{ed.period}</p>
                    {ed.gpa && <p className="text-emerald-600 font-semibold">GPA {ed.gpa}</p>}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                Experience &amp; Project Summary
              </p>
              <p className="text-xs text-slate-700 leading-relaxed mb-3">
                {resumeAnalysis.experienceSummary}
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {resumeAnalysis.extractedProjects.map((proj) => (
                  <div
                    key={proj.name}
                    className="p-3 rounded-xl bg-white border border-sky-100"
                  >
                    <p className="text-xs font-semibold text-slate-900">{proj.name}</p>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                      {proj.summary}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {proj.technologies.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-sky-50 border border-sky-100 text-[10px] font-medium text-[#0284C7]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 matte-card rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
              Extracted Technical Skills ({resumeAnalysis.extractedTechnicalSkills.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {resumeAnalysis.extractedTechnicalSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs font-medium text-[#0369A1]"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
              Extracted Soft Skills ({resumeAnalysis.extractedSoftSkills.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {resumeAnalysis.extractedSoftSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-sky-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-2.5">ATS Structure Diagnostics</h3>
            <div className="space-y-2.5">
              {resumeAnalysis.atsDiagnostics.map((d) => (
                <div
                  key={d.label}
                  className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-start gap-2.5"
                >
                  {d.status === 'pass' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : d.status === 'warn' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{d.label}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">{d.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 matte-card rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-emerald-700 mb-2">Detected Strengths</h3>
            <ul className="space-y-2">
              {resumeAnalysis.strengths.map((s) => (
                <li key={s} className="text-xs text-slate-700 flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-sky-100">
            <h3 className="text-sm font-semibold text-amber-700 mb-2">
              Missing Information &amp; Skill Signals
            </h3>
            <ul className="space-y-2">
              {resumeAnalysis.missingInformation.map((m) => (
                <li key={m} className="text-xs text-slate-700 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-sky-100">
            <h3 className="text-sm font-semibold text-[#0284C7] mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Suggested Improvements
            </h3>
            <ul className="space-y-2">
              {resumeAnalysis.suggestedImprovements.map((imp) => (
                <li
                  key={imp}
                  className="p-3 rounded-xl bg-[#F4F9FC] border border-sky-100 text-xs text-slate-700 leading-relaxed"
                >
                  {imp}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
