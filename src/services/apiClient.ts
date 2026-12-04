/**
 * Centralized SkillSight API Client.
 * Uses VITE_API_BASE_URL (defaulting to http://localhost:8000 in development),
 * handles timeouts, JSON & multipart/form-data requests, and typed API errors.
 */

const rawEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
const configuredBase = typeof rawEnv?.VITE_API_BASE_URL === 'string' ? rawEnv.VITE_API_BASE_URL.trim() : '';

export const API_BASE_URL = (
  configuredBase || (rawEnv?.DEV ? '' : 'http://127.0.0.1:8000')
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  detail: string;
  isNetworkError: boolean;

  constructor(message: string, status = 0, detail = '', isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail || message;
    this.isNetworkError = isNetworkError;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, timeoutMs = 10000, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const computedHeaders = new Headers(headers);
  if (!isFormData && body !== undefined && !computedHeaders.has('Content-Type')) {
    computedHeaders.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: computedHeaders,
      signal: controller.signal,
      body:
        body === undefined
          ? undefined
          : isFormData
          ? (body as FormData)
          : JSON.stringify(body),
    });

    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!response.ok) {
      const detail =
        typeof parsed === 'object' && parsed !== null && 'detail' in parsed
          ? String((parsed as { detail: unknown }).detail)
          : typeof parsed === 'string' && parsed
          ? parsed
          : `Request failed with HTTP ${response.status}`;
      throw new ApiError(detail, response.status, detail, false);
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    const message = isAbort
      ? 'Request timed out waiting for the SkillSight backend.'
      : 'Unable to reach the SkillSight FastAPI backend. Ensure it is running.';
    throw new ApiError(message, 0, message, true);
  } finally {
    window.clearTimeout(timer);
  }
}

// ---------- Typed Backend DTOs & Endpoint Helpers ----------

export interface BackendSystemStatus {
  status: string;
  mock_mode: boolean;
  live_llm_enabled: boolean;
  database_backend: 'postgresql' | 'sqlite';
  database_connected: boolean;
  public_job_feeds_enabled: boolean;
  mcp_server_url: string;
}

export interface BackendProfile {
  id: string;
  name: string;
  email: string | null;
  degree: string | null;
  branch: string | null;
  graduation_year: number | null;
  target_role: string | null;
  created_at?: string | null;
}

export interface BackendRole {
  id: string;
  name: string;
  description: string | null;
}

export interface BackendRoleSkillItem {
  skill_id: string;
  skill_name: string;
  required_level: number;
  importance: number;
}

export interface BackendRoleSkillsResponse {
  role: string;
  required_skills: BackendRoleSkillItem[];
}

export interface BackendSkillGapItem {
  skill_id: string;
  skill: string;
  current_level: number;
  required_level: number;
  gap: number;
  importance: number;
  status: 'Achieved' | 'Needs improvement';
}

export interface BackendSkillGapResponse {
  student: string;
  target_role: string;
  role_id: string;
  total_skills_required: number;
  skills_achieved: number;
  skills_to_improve: number;
  skill_analysis: BackendSkillGapItem[];
}

export interface BackendRoadmapTask {
  task_id: string;
  step: number;
  skill: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  completed_at?: string | null;
  updated_at?: string | null;
  notes?: string | null;
}

export interface BackendRoadmapSummary {
  roadmap_id: string;
  profile_id: string | null;
  role_id: string | null;
  title: string;
  status: string;
  created_at?: string | null;
  total_steps: number;
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  completion_percentage: number;
}

export interface BackendRoadmapDetail {
  roadmap_id: string;
  profile_id: string | null;
  role_id: string | null;
  title: string;
  plan: Array<{
    step: number;
    skill: string;
    current_level: number;
    target_level: number;
    gap: number;
    importance: number;
    status: string;
    tasks: BackendRoadmapTask[];
  }>;
  status: string;
  created_at?: string | null;
  progress_summary: {
    total_tasks: number;
    completed_tasks: number;
    in_progress_tasks: number;
    pending_tasks: number;
    skipped_tasks: number;
    completion_percentage: number;
  };
}

export interface BackendResourceItem {
  id: string;
  title: string;
  skill: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  resource_type:
    | 'YouTube Video'
    | 'YouTube Playlist'
    | 'Online Course'
    | 'Book'
    | 'Official Documentation'
    | 'Coding Practice'
    | 'Article / Tutorial';
  url: string;
  duration: string;
  why_recommended: string;
  outcome: string;
  source_mode: 'curated_catalog' | 'live_search';
}

export interface BackendProjectBrief {
  id: string;
  title: string;
  problem_statement: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  skills_required: string[];
  technologies: string[];
  estimated_duration: string;
  objectives: string[];
  milestones: string[];
  deliverables: string[];
  evaluation_criteria: string[];
}

export interface BackendProjectEvaluationResponse {
  project_id: string;
  project_title: string;
  github_url: string;
  evaluation_scope_note: string;
  skill_relevance_score: number;
  completeness_score: number;
  documentation_score: number;
  overall_score: number;
  verified_skills_unlocked: string[];
  feedback: string[];
}

export interface BackendJobMatchAssessment {
  opportunity: {
    id: string;
    company: string;
    title: string;
    location: string;
    employment_type: 'Internship' | 'Full-Time' | 'Graduate / Fresher';
    experience_requirement: string;
    education_requirement: string;
    target_graduation_years: string[];
    required_skills: string[];
    deadline?: string | null;
    application_url: string;
    source: string;
    last_verified_date: string;
    is_live_feed: boolean;
  };
  overall_match_score: number;
  skill_match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  education_eligible: boolean;
  graduation_fit: boolean;
  experience_fit: boolean;
  location_fit: string;
  explainable_reasons: string[];
  recommended_next_step: string;
}

export interface BackendReversePlanResponse {
  mode: 'mock' | 'live_llm';
  target_role: string;
  preferred_companies: string[];
  deadline_months: number;
  daily_study_hours: number;
  total_estimated_hours: number;
  required_skills: string[];
  current_matched_skills: string[];
  missing_skills: string[];
  priority_areas: string[];
  schedule: Array<{
    period: string;
    title: string;
    focus_skills: string[];
    deliverables: string[];
    assessment_checkpoint: string;
    interview_prep: string;
    status: 'completed' | 'in_progress' | 'upcoming' | 'delayed';
  }>;
  assessment_schedule: string[];
  interview_schedule: string[];
  application_prep_timeline: string[];
}

export interface BackendDocumentPageDetail {
  page_number: number;
  method: string;
  ocr_used: boolean;
  character_count: number;
}

export interface BackendDocumentExtractResponse {
  document_id: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  extracted_text: string;
  page_count: number;
  ocr_pages: number[];
  extraction_method: string;
  processing_status: string;
  storage_backend: string;
  page_details: BackendDocumentPageDetail[];
  created_at?: string | null;
}

export interface BackendResumeAnalyzeResponse {
  document_id?: string | null;
  file_name: string;
  extractor_used: string;
  page_count?: number;
  ocr_pages?: number[];
  character_count: number;
  extracted_text_preview?: string;
  extracted_text?: string;
  detected_email?: string | null;
  detected_portfolio?: string | null;
  detected_name_guess?: string | null;
  extracted_education?: Array<{
    degree: string;
    institution: string;
    period: string;
    gpa?: string;
  }>;
  extracted_projects?: Array<{
    name: string;
    summary: string;
    technologies: string[];
  }>;
  extracted_skills: string[];
  extracted_soft_skills?: string[];
  inferred_target_role?: string;
  skill_recommendations?: Array<{
    skill: string;
    category: string;
    priority: string;
    reason: string;
    market_demand_pct?: number | null;
    resource_title?: string | null;
    resource_url?: string | null;
  }>;
  technologies_to_learn_next?: Array<{
    technology: string;
    category: string;
    stage: string;
    paired_with: string[];
    reason: string;
    market_demand_pct?: number | null;
    resource_title?: string | null;
    resource_url?: string | null;
  }>;
  completeness_score: number;
  compatibility_score: number;
  ats_diagnostics?: Array<{
    label: string;
    status: 'pass' | 'warn' | 'missing';
    note: string;
  }>;
  strengths?: string[];
  missing_information?: string[];
  suggested_improvements?: string[];
  note: string;
}

export interface BackendMentorChatResponse {
  reply: string;
  mode: 'live_llm' | 'local_context';
  action_label?: string | null;
  action_route?: string | null;
  note?: string | null;
}

export const skillSightApi = {
  getSystemStatus: () => apiRequest<BackendSystemStatus>('/api/system/status', { timeoutMs: 3500 }),

  // Profiles & Skills
  listProfiles: () => apiRequest<BackendProfile[]>('/api/profiles/'),
  getProfileByEmail: (email: string) =>
    apiRequest<BackendProfile>(`/api/profiles/by-email?email=${encodeURIComponent(email)}`),
  createProfile: (payload: {
    name: string;
    email?: string | null;
    degree?: string | null;
    branch?: string | null;
    graduation_year?: number | null;
    target_role?: string | null;
  }) => apiRequest<BackendProfile>('/api/profiles/', { method: 'POST', body: payload }),
  updateProfile: (
    profileId: string,
    payload: Partial<{
      name: string;
      email: string | null;
      degree: string | null;
      branch: string | null;
      graduation_year: number | null;
      target_role: string | null;
    }>
  ) => apiRequest<BackendProfile>(`/api/profiles/${profileId}`, { method: 'PUT', body: payload }),

  getStudentSkills: (profileId: string) =>
    apiRequest<{
      profile_id: string;
      student: string;
      skills: Array<{
        skill_id: string;
        name: string;
        category: string | null;
        proficiency: number;
      }>;
    }>(`/api/profiles/${profileId}/skills`),
  syncStudentSkills: (
    profileId: string,
    skills: Array<{ name: string; category: string; proficiency: number }>
  ) =>
    apiRequest<{ message: string; profile_id: string; skills: unknown[] }>(
      `/api/profiles/${profileId}/skills/sync`,
      { method: 'POST', body: { skills } }
    ),

  // Career Roles & Skill Gaps
  listRoles: () => apiRequest<BackendRole[]>('/api/roles/'),
  getRoleSkills: (roleId: string) =>
    apiRequest<BackendRoleSkillsResponse>(`/api/role-skills/${roleId}`),
  getSkillGaps: (profileId: string, roleId: string) =>
    apiRequest<BackendSkillGapResponse>(`/api/profiles/${profileId}/skill-gaps/${roleId}`),

  // Roadmaps & Persistence
  generateRoadmap: (profileId: string, roleId: string) =>
    apiRequest<{
      message: string;
      roadmap_id: string;
      student: string;
      target_role: string;
      total_steps: number;
      total_tasks: number;
      roadmap: BackendRoadmapDetail['plan'];
    }>(`/api/roadmaps/generate/${profileId}/${roleId}`, { method: 'POST' }),
  listStudentRoadmaps: (profileId: string) =>
    apiRequest<{
      profile_id: string;
      student: string;
      total: number;
      roadmaps: BackendRoadmapSummary[];
    }>(`/api/roadmaps/profile/${profileId}`),
  getRoadmap: (roadmapId: string) =>
    apiRequest<BackendRoadmapDetail>(`/api/roadmaps/${roadmapId}`),
  updateRoadmapTask: (
    roadmapId: string,
    taskId: string,
    status: 'pending' | 'in_progress' | 'completed' | 'skipped',
    notes?: string
  ) =>
    apiRequest<{
      message: string;
      roadmap_id: string;
      roadmap_status: string;
      completion_percentage: number;
      task: BackendRoadmapTask;
    }>(`/api/roadmaps/${roadmapId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: { status, notes },
    }),

  // Student Workspace Persistence
  saveStudentProgress: (studentId: string, payload: unknown) =>
    apiRequest<{ saved: boolean; student_id: string }>(
      `/api/students/${encodeURIComponent(studentId)}/progress`,
      { method: 'PUT', body: payload }
    ),

  // Resume Intelligence & Document Extraction / OCR
  extractDocumentWithProgress: (
    file: File,
    studentId: string,
    onUploadProgress?: (pct: number) => void
  ): Promise<BackendDocumentExtractResponse> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}/api/documents/extract`, true);
      xhr.timeout = 90000;
      xhr.setRequestHeader('X-Student-Id', studentId || 'alex-johnson');

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onUploadProgress) {
          onUploadProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        let parsed: unknown = null;
        if (xhr.responseText) {
          try {
            parsed = JSON.parse(xhr.responseText);
          } catch {
            parsed = xhr.responseText;
          }
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed as BackendDocumentExtractResponse);
          return;
        }
        const detail =
          typeof parsed === 'object' && parsed !== null && 'detail' in parsed
            ? String((parsed as { detail: unknown }).detail)
            : typeof parsed === 'string' && parsed
            ? parsed
            : `Document extraction failed with HTTP ${xhr.status}`;
        reject(new ApiError(detail, xhr.status, detail, false));
      };

      xhr.onerror = () => {
        const msg = 'Unable to reach the SkillSight FastAPI backend. Ensure it is running.';
        reject(new ApiError(msg, 0, msg, true));
      };

      xhr.ontimeout = () => {
        const msg = 'Document extraction timed out while running text/OCR processing.';
        reject(new ApiError(msg, 0, msg, true));
      };

      const formData = new FormData();
      formData.append('file', file);
      xhr.send(formData);
    }),

  analyzeReviewedResumeText: (payload: {
    document_id?: string | null;
    file_name: string;
    extracted_text: string;
    extraction_method: string;
    page_count: number;
    ocr_pages: number[];
    target_role?: string;
  }) =>
    apiRequest<BackendResumeAnalyzeResponse>('/api/resume/analyze-text', {
      method: 'POST',
      body: payload,
      timeoutMs: 15000,
    }),

  analyzeResumeFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<BackendResumeAnalyzeResponse>('/api/resume/analyze', {
      method: 'POST',
      body: formData,
      timeoutMs: 60000,
    });
  },

  // Reverse Planner, Resources, Projects, Jobs
  generateReversePlan: (payload: {
    student_name: string;
    education: string;
    current_year: string;
    target_role: string;
    preferred_companies: string[];
    current_skills: string[];
    existing_projects_count: number;
    deadline_months: number;
    daily_study_hours: number;
  }) =>
    apiRequest<BackendReversePlanResponse>('/api/planner/reverse-plan', {
      method: 'POST',
      body: payload,
      timeoutMs: 15000,
    }),

  getResources: (params?: { skills?: string; difficulty?: string }) => {
    const qs = new URLSearchParams();
    if (params?.skills) qs.set('skills', params.skills);
    if (params?.difficulty && params.difficulty !== 'All') qs.set('difficulty', params.difficulty);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<BackendResourceItem[]>(`/api/resources${suffix}`);
  },

  getProjects: () => apiRequest<BackendProjectBrief[]>('/api/projects'),
  evaluateProject: (payload: {
    student_id: string;
    project_id: string;
    project_title: string;
    github_url: string;
    description: string;
    documentation_summary: string;
  }) =>
    apiRequest<BackendProjectEvaluationResponse>('/api/projects/evaluate', {
      method: 'POST',
      body: payload,
    }),
  getProjectSubmissions: (studentId: string) =>
    apiRequest<{
      student_id: string;
      submissions: Array<{
        id: number;
        project_id: string;
        github_url: string;
        evaluation: BackendProjectEvaluationResponse;
        created_at: string | null;
      }>;
    }>(`/api/projects/submissions/${encodeURIComponent(studentId)}`),

  getJobMatches: (params: {
    skills: string[];
    graduation_year: string;
    preferred_location: string;
  }) => {
    const qs = new URLSearchParams({
      skills: params.skills.join(','),
      graduation_year: params.graduation_year,
      preferred_location: params.preferred_location,
    });
    return apiRequest<BackendJobMatchAssessment[]>(`/api/jobs/matches?${qs.toString()}`);
  },

  // AI Career Mentor (Sheru Bhai)
  chatMentor: (payload: {
    message: string;
    student_name: string;
    target_role: string;
    current_skills: string[];
    matched_skills: string[];
    missing_skills: string[];
    resume_summary: string;
    recent_interview_summary: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) =>
    apiRequest<BackendMentorChatResponse>('/api/mentor/chat', {
      method: 'POST',
      body: payload,
      timeoutMs: 15000,
    }),

  // Real-Time Interview & Sessions
  getInterviewSessions: (studentId: string) =>
    apiRequest<{
      student_id: string;
      sessions: Array<{
        session_id: string;
        report: unknown;
        focus_events: unknown[];
      }>;
    }>(`/api/interview/sessions/${encodeURIComponent(studentId)}`),

  getAdaptiveInterviewPlan: (payload: {
    career_role: string;
    weak_topics: string[];
    overall_score: number;
  }) =>
    apiRequest<{
      identified_weak_topics: string[];
      recommended_resources: BackendResourceItem[];
      recommended_exercises: string[];
      roadmap_updates: string[];
      next_assessment_window: string;
    }>('/api/interview/adaptive-plan', { method: 'POST', body: payload }),
};
