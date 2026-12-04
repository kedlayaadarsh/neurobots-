import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileRejection, useDropzone } from 'react-dropzone';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  Info,
  Layers,
  Loader2,
  Sparkles,
  TrendingUp,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { useSkillSight } from '../context/SkillSightContext';
import {
  analyzeReviewedTextWithBackend,
  extractResumeDocument,
  simulateResumeAnalysis,
} from '../services/resumeService';
import { BackendDocumentExtractResponse } from '../services/apiClient';
import { ScoreBadge } from '../components/common/ScoreBadge';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const METHOD_LABELS: Record<string, string> = {
  pymupdf: 'PyMuPDF (Digital PDF)',
  pymupdf_ocr: 'PyMuPDF + Tesseract OCR (Scanned PDF)',
  pymupdf_mixed_ocr: 'PyMuPDF + Selective OCR (Mixed PDF)',
  python_docx: 'python-docx (DOCX)',
  plain_text: 'Plain Text (TXT)',
};

export const ResumePage: React.FC = () => {
  const {
    profile,
    primaryEvaluation,
    updateProfile,
    resumeAnalysis,
    setResumeAnalysis,
    setResumeTransferredToExplorer,
    pushToast,
    backendStatus,
  } = useSkillSight();
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [extractedDraft, setExtractedDraft] = useState<BackendDocumentExtractResponse | null>(null);
  const [reviewedText, setReviewedText] = useState('');
  const navigate = useNavigate();

  const onDrop = useCallback(
    async (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (fileRejections.length > 0 && acceptedFiles.length === 0) {
        const msg =
          fileRejections[0]?.errors?.[0]?.message ||
          'Unsupported file type or size limit exceeded (max 5 MB). Please upload PDF, DOCX, or TXT.';
        setUploadError(msg);
        pushToast({ title: 'Invalid File', description: msg, variant: 'error' });
        return;
      }

      const file = acceptedFiles[0];
      if (!file) return;
      if (file.size === 0) {
        const msg = 'Uploaded file is empty.';
        setUploadError(msg);
        pushToast({ title: 'Empty File', description: msg, variant: 'error' });
        return;
      }

      setUploadError(null);
      setExtractedDraft(null);
      setReviewedText('');
      setExtracting(true);
      setUploadProgress(5);
      setProcessingStage('Uploading document securely…');

      try {
        const extracted = await extractResumeDocument(file, profile.id, (pct) => {
          setUploadProgress(pct);
          if (pct >= 100) {
            setProcessingStage('Extracting text & running OCR on scanned pages if needed…');
          }
        });
        setUploadProgress(100);
        setExtractedDraft(extracted);
        setReviewedText(extracted.extracted_text);
        setProcessingStage('Text extracted — running SkillSight skill & ATS analysis…');

        setAnalyzing(true);
        const analyzed = await analyzeReviewedTextWithBackend(
          {
            documentId: extracted.document_id,
            fileName: extracted.original_filename,
            fileSizeBytes: extracted.file_size_bytes,
            extractedText: extracted.extracted_text,
            extractionMethod: extracted.extraction_method,
            pageCount: extracted.page_count,
            ocrPages: extracted.ocr_pages,
            targetRole: primaryEvaluation?.career.title,
          },
          profile
        );
        setResumeAnalysis(analyzed);
        setProcessingStage(
          `Extracted (${extracted.page_count} page${extracted.page_count === 1 ? '' : 's'}, ${METHOD_LABELS[extracted.extraction_method] || extracted.extraction_method}) and analyzed. Review or edit text below to re-analyze.`
        );
        pushToast({
          title: 'Resume Extracted & Analyzed',
          description: `Extracted ${extracted.extracted_text.length} chars and detected ${analyzed.extractedTechnicalSkills.length} technical skill(s) from ${extracted.original_filename}.`,
          variant: 'success',
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not extract readable text from this resume file.';
        setUploadError(msg);
        setProcessingStage('');
        setUploadProgress(0);
        pushToast({ title: 'Extraction / OCR Failed', description: msg, variant: 'error' });
      } finally {
        setExtracting(false);
        setAnalyzing(false);
      }
    },
    [profile, primaryEvaluation, setResumeAnalysis, pushToast]
  );

  const handleAnalyzeReviewedText = async () => {
    if (!extractedDraft || !reviewedText.trim()) {
      setUploadError('Extracted text is empty. Nothing to analyze.');
      return;
    }
    setUploadError(null);
    setAnalyzing(true);
    setProcessingStage('Analyzing reviewed resume text for skills & diagnostics…');
    try {
      const result = await analyzeReviewedTextWithBackend(
        {
          documentId: extractedDraft.document_id,
          fileName: extractedDraft.original_filename,
          fileSizeBytes: extractedDraft.file_size_bytes,
          extractedText: reviewedText,
          extractionMethod: extractedDraft.extraction_method,
          pageCount: extractedDraft.page_count,
          ocrPages: extractedDraft.ocr_pages,
          targetRole: primaryEvaluation?.career.title,
        },
        profile
      );
      setResumeAnalysis(result);
      setProcessingStage('Resume analysis updated from reviewed document text.');
      pushToast({
        title: 'Resume Analysis Completed',
        description: `Detected ${result.extractedTechnicalSkills.length} technical skill(s) from ${extractedDraft.original_filename}.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Resume analysis failed.';
      setUploadError(msg);
      pushToast({ title: 'Analysis Failed', description: msg, variant: 'error' });
    } finally {
      setAnalyzing(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: MAX_UPLOAD_BYTES,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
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
            Upload a normal PDF, scanned PDF (OCR), DOCX, or TXT resume to extract and review text
            before running SkillSight skill and structural analysis.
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
              {extracting ? (
                <div className="py-4 flex flex-col items-center gap-2">
                  <Loader2 className="w-8 h-8 text-[#0284C7] animate-spin" />
                  <p className="text-sm font-semibold text-slate-900">
                    {processingStage || 'Processing uploaded document…'}
                  </p>
                  <div className="w-full max-w-xs h-2 rounded-full bg-sky-100 overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-xs font-mono text-slate-500">{uploadProgress}% uploaded</p>
                </div>
              ) : (
                <>
                  <UploadCloud className="w-9 h-9 text-[#0284C7] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-900">
                    Drag &amp; drop PDF, Scanned PDF, DOCX, or TXT resume
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Max 5 MB · Extracted cleanly via PyMuPDF, Tesseract OCR, python-docx, or text reader
                  </p>
                </>
              )}
            </div>

            {!extracting && processingStage && !uploadError && (
              <div className="mt-3 p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-[#0369A1] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{processingStage}</span>
              </div>
            )}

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
            {extractedDraft && (
              <div className="p-4 rounded-xl bg-[#F4F9FC] border border-sky-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                      Extracted Text Preview &amp; Review
                    </p>
                    <p className="text-xs text-slate-700 mt-0.5">
                      {extractedDraft.original_filename} · {extractedDraft.page_count} page(s) ·{' '}
                      {METHOD_LABELS[extractedDraft.extraction_method] || extractedDraft.extraction_method}
                      {extractedDraft.ocr_pages.length > 0 &&
                        ` · OCR pages: ${extractedDraft.ocr_pages.join(', ')}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExtractedDraft(null);
                        setReviewedText('');
                        setProcessingStage('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={handleAnalyzeReviewedText}
                      disabled={analyzing || !reviewedText.trim()}
                      className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5 shadow-sm"
                    >
                      {analyzing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{analyzing ? 'Analyzing…' : 'Re-Analyze Edited Text'}</span>
                    </button>
                  </div>
                </div>

                <textarea
                  value={reviewedText}
                  onChange={(e) => setReviewedText(e.target.value)}
                  rows={8}
                  aria-label="Extracted resume text preview"
                  className="w-full rounded-xl bg-white border border-sky-200 p-3 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30"
                />
                <p className="text-[11px] text-slate-500">
                  Review or correct any extracted/OCR characters above, then click{' '}
                  <span className="font-semibold text-slate-700">Re-Analyze Edited Text</span> to refresh diagnostics.
                  Storage: {extractedDraft.storage_backend} · DB:{' '}
                  {backendStatus.connected
                    ? backendStatus.databaseBackend === 'postgresql'
                      ? 'Supabase PostgreSQL'
                      : 'SQLite'
                    : 'Disconnected'}
                  .
                </p>
              </div>
            )}
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1">
                Education Extracted
              </p>
              {resumeAnalysis.extractedEducation.length > 0 ? (
                resumeAnalysis.extractedEducation.map((ed) => (
                  <div
                    key={ed.degree}
                    className="p-3 rounded-xl bg-white border border-sky-100 flex flex-wrap items-center justify-between gap-2 mb-2"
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
                ))
              ) : (
                <p className="text-xs text-slate-500 p-3 rounded-xl bg-white border border-sky-100">
                  No education lines explicitly matched in extracted document text.
                </p>
              )}
            </div>

            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                Experience &amp; Project Summary
              </p>
              <p className="text-xs text-slate-700 leading-relaxed mb-3">
                {resumeAnalysis.experienceSummary}
              </p>
              {resumeAnalysis.extractedProjects.length > 0 ? (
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
              ) : (
                <p className="text-xs text-slate-500 p-3 rounded-xl bg-white border border-sky-100">
                  No project lines detected in the uploaded document text.
                </p>
              )}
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

      {((resumeAnalysis.skillRecommendations && resumeAnalysis.skillRecommendations.length > 0) ||
        (resumeAnalysis.technologiesToLearnNext && resumeAnalysis.technologiesToLearnNext.length > 0)) && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 matte-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                  Personalized From Extracted Resume
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#0284C7]" />
                  <span>Skill Recommendations</span>
                </h3>
              </div>
              {resumeAnalysis.inferredTargetRole && (
                <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-mono text-[#0369A1]">
                  Track: {resumeAnalysis.inferredTargetRole}
                </span>
              )}
            </div>

            <div className="space-y-3">
              {(resumeAnalysis.skillRecommendations ?? []).map((rec) => (
                <div
                  key={rec.skill}
                  className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{rec.skill}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-sky-100 text-slate-600">
                        {rec.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {typeof rec.market_demand_pct === 'number' && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                          {rec.market_demand_pct.toFixed(1)}% market demand
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          rec.priority === 'High'
                            ? 'bg-amber-50 border border-amber-200 text-amber-700'
                            : 'bg-sky-50 border border-sky-200 text-[#0369A1]'
                        }`}
                      >
                        {rec.priority} Priority
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{rec.reason}</p>
                  {rec.resource_url && rec.resource_title && (
                    <a
                      href={rec.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] hover:underline"
                    >
                      <span>{rec.resource_title}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 matte-card rounded-2xl p-6 space-y-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                Next Stack Progression
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0284C7]" />
                <span>Technologies to Learn Next</span>
              </h3>
            </div>

            <div className="space-y-3">
              {(resumeAnalysis.technologiesToLearnNext ?? []).map((tech) => (
                <div
                  key={tech.technology}
                  className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{tech.technology}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-sky-100 text-slate-600">
                        {tech.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {typeof tech.market_demand_pct === 'number' && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                          {tech.market_demand_pct.toFixed(1)}% postings
                        </span>
                      )}
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-[#0369A1]">
                        {tech.stage}
                      </span>
                    </div>
                  </div>

                  {tech.paired_with.length > 0 && (
                    <p className="text-[11px] font-mono text-[#0284C7]">
                      Builds on your resume: {tech.paired_with.join(', ')}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 leading-relaxed">{tech.reason}</p>
                  {tech.resource_url && tech.resource_title && (
                    <a
                      href={tech.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] hover:underline"
                    >
                      <span>{tech.resource_title}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
