import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_INTERVIEW_REPORT } from '../data/mockInterviews';
import { DEFAULT_RESUME_ANALYSIS, DEMO_PROFILES } from '../data/mockStudents';
import {
  BackendProfile,
  BackendRoadmapDetail,
  BackendRole,
  BackendSkillGapResponse,
  skillSightApi,
} from '../services/apiClient';
import { getAllCareerEvaluations } from '../services/careerService';
import { generateRoadmapForCareer, injectInterviewGapPhase } from '../services/roadmapService';
import {
  CareerId,
  CareerMatchEvaluation,
  InterviewReport,
  ResumeAnalysisResult,
  RoadmapPhase,
  StudentProfile,
  ToastMessage,
} from '../types';

export interface BackendConnectionStatus {
  checked: boolean;
  connected: boolean;
  databaseBackend?: 'postgresql' | 'sqlite';
  mockMode?: boolean;
  liveLlmEnabled?: boolean;
  publicJobFeedsEnabled?: boolean;
  error?: string;
}

interface SkillSightState {
  profiles: StudentProfile[];
  activeProfileId: string;
  demoMode: boolean;
  resumeAnalysis: ResumeAnalysisResult;
  resumeTransferredToExplorer: boolean;
  roadmapsByCareer: Record<string, RoadmapPhase[]>;
  interviewReports: InterviewReport[];
  activeReportId: string;
  comparedCareerIds: CareerId[];
}

const STORAGE_KEY = 'skillsight_state_v1';

const CAREER_ID_TO_ROLE_NAME: Record<CareerId, string> = {
  'ai-ml-engineer': 'AI/ML Engineer',
  'software-developer': 'Software Development Engineer',
  'data-scientist': 'Data Scientist',
  'data-analyst': 'Data Analyst',
  'cloud-engineer': 'Cloud Engineer',
  'cybersecurity-analyst': 'Software Development Engineer',
  'robotics-developer': 'AI/ML Engineer',
};

function parseGradYear(semesterOrYear: string): number {
  const m = semesterOrYear.match(/\b(20\d{2})\b/);
  if (m) return Number(m[1]);
  if (semesterOrYear.toLowerCase().includes('final') || semesterOrYear.includes('8')) return 2026;
  if (semesterOrYear.toLowerCase().includes('second') || semesterOrYear.includes('4')) return 2028;
  return 2027;
}

function buildInitialState(): SkillSightState {
  const alex = DEMO_PROFILES[0];
  return {
    profiles: DEMO_PROFILES,
    activeProfileId: alex.id,
    demoMode: true,
    resumeAnalysis: DEFAULT_RESUME_ANALYSIS,
    resumeTransferredToExplorer: false,
    roadmapsByCareer: {
      [alex.primaryCareerId]: generateRoadmapForCareer(alex.primaryCareerId, alex),
    },
    interviewReports: [INITIAL_INTERVIEW_REPORT],
    activeReportId: INITIAL_INTERVIEW_REPORT.id,
    comparedCareerIds: ['ai-ml-engineer', 'data-analyst', 'software-developer'],
  };
}

function loadState(): SkillSightState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as SkillSightState;
    if (!parsed.profiles || parsed.profiles.length === 0) return buildInitialState();
    return parsed;
  } catch {
    return buildInitialState();
  }
}

interface SkillSightContextValue {
  profile: StudentProfile;
  allProfiles: StudentProfile[];
  demoMode: boolean;
  setDemoMode: (v: boolean) => void;
  switchProfile: (profileId: string) => void;
  updateProfile: (updater: (prev: StudentProfile) => StudentProfile) => void;
  createAndSwitchProfile: (input: {
    fullName: string;
    email: string;
    degree?: string;
    branch?: string;
    graduationYear?: number;
    targetRole?: string;
  }) => Promise<string | null>;
  careerEvaluations: CareerMatchEvaluation[];
  primaryEvaluation: CareerMatchEvaluation;
  resumeAnalysis: ResumeAnalysisResult;
  setResumeAnalysis: (res: ResumeAnalysisResult) => void;
  resumeTransferredToExplorer: boolean;
  setResumeTransferredToExplorer: (v: boolean) => void;
  comparedCareerIds: CareerId[];
  toggleComparedCareer: (id: CareerId) => void;
  setPrimaryCareer: (id: CareerId) => void;
  roadmapPhases: RoadmapPhase[];
  toggleMilestone: (phaseId: string, milestoneId: string) => void;
  interviewReports: InterviewReport[];
  activeReport: InterviewReport;
  setActiveReportId: (id: string) => void;
  addInterviewReport: (report: InterviewReport) => void;
  applyInterviewFeedbackToRoadmap: (reportId: string) => void;
  resetDemoData: () => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  // Backend-connected state & actions
  backendStatus: BackendConnectionStatus;
  backendProfileId: string | null;
  backendRoles: BackendRole[];
  matchedBackendRoleId: string | null;
  backendSkillGap: BackendSkillGapResponse | null;
  backendRoadmap: BackendRoadmapDetail | null;
  syncActiveProfileToBackend: (overrideProfile?: StudentProfile) => Promise<string | null>;
  refreshBackendSkillGap: () => Promise<void>;
  generateBackendRoadmap: (roleId?: string) => Promise<void>;
  toggleBackendTaskStatus: (
    roadmapId: string,
    taskId: string,
    status: 'pending' | 'in_progress' | 'completed' | 'skipped'
  ) => Promise<void>;
}

const SkillSightContext = createContext<SkillSightContextValue | null>(null);

export const SkillSightProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SkillSightState>(loadState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [backendStatus, setBackendStatus] = useState<BackendConnectionStatus>({
    checked: false,
    connected: false,
  });
  const [backendProfileId, setBackendProfileId] = useState<string | null>(null);
  const [backendRoles, setBackendRoles] = useState<BackendRole[]>([]);
  const [backendSkillGap, setBackendSkillGap] = useState<BackendSkillGapResponse | null>(null);
  const [backendRoadmap, setBackendRoadmap] = useState<BackendRoadmapDetail | null>(null);
  const syncingRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota issues
    }
  }, [state]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const profile = useMemo(
    () => state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0],
    [state.profiles, state.activeProfileId]
  );

  const careerEvaluations = useMemo(() => getAllCareerEvaluations(profile), [profile]);
  const primaryEvaluation = useMemo(
    () =>
      careerEvaluations.find((e) => e.career.id === profile.primaryCareerId) ??
      careerEvaluations[0],
    [careerEvaluations, profile.primaryCareerId]
  );

  const matchedBackendRoleId = useMemo(() => {
    if (backendRoles.length === 0) return null;
    const expectedName = CAREER_ID_TO_ROLE_NAME[profile.primaryCareerId] ?? primaryEvaluation.career.title;
    const exact = backendRoles.find((r) => r.name.toLowerCase() === expectedName.toLowerCase());
    if (exact) return exact.id;
    const partial = backendRoles.find(
      (r) =>
        r.name.toLowerCase().includes(expectedName.toLowerCase().split(' ')[0]) ||
        expectedName.toLowerCase().includes(r.name.toLowerCase().split(' ')[0])
    );
    return partial?.id ?? backendRoles[0].id;
  }, [backendRoles, profile.primaryCareerId, primaryEvaluation.career.title]);

  const roadmapPhases = useMemo(() => {
    const key = `${profile.id}:${profile.primaryCareerId}`;
    return (
      state.roadmapsByCareer[key] ??
      state.roadmapsByCareer[profile.primaryCareerId] ??
      generateRoadmapForCareer(profile.primaryCareerId, profile)
    );
  }, [state.roadmapsByCareer, profile]);

  const activeReport = useMemo(
    () =>
      state.interviewReports.find((r) => r.id === state.activeReportId) ??
      state.interviewReports[0],
    [state.interviewReports, state.activeReportId]
  );

  const syncActiveProfileToBackend = useCallback(
    async (overrideProfile?: StudentProfile): Promise<string | null> => {
      const target = overrideProfile ?? profile;
      if (!target) return null;
      try {
        let remoteProfile: BackendProfile | null = null;
        if (target.email) {
          try {
            remoteProfile = await skillSightApi.getProfileByEmail(target.email);
          } catch {
            remoteProfile = null;
          }
        }

        const roleName = CAREER_ID_TO_ROLE_NAME[target.primaryCareerId] ?? target.primaryCareerId;
        if (!remoteProfile) {
          remoteProfile = await skillSightApi.createProfile({
            name: target.fullName,
            email: target.email,
            degree: target.degree,
            branch: target.specialization,
            graduation_year: parseGradYear(target.semesterOrYear),
            target_role: roleName,
          });
        } else {
          remoteProfile = await skillSightApi.updateProfile(remoteProfile.id, {
            name: target.fullName,
            degree: target.degree,
            branch: target.specialization,
            graduation_year: parseGradYear(target.semesterOrYear),
            target_role: roleName,
          });
        }

        setBackendProfileId(remoteProfile.id);

        if (target.skills.length > 0) {
          await skillSightApi.syncStudentSkills(
            remoteProfile.id,
            target.skills.map((s) => ({
              name: s.name,
              category: s.category,
              proficiency: s.proficiency,
            }))
          );
        }

        await skillSightApi.saveStudentProgress(target.id, {
          profile: target,
          primaryCareerId: target.primaryCareerId,
          updatedAt: new Date().toISOString(),
        });

        return remoteProfile.id;
      } catch {
        return null;
      }
    },
    [profile]
  );

  useEffect(() => {
    let cancelled = false;

    async function bootstrapBackend() {
      try {
        const status = await skillSightApi.getSystemStatus();
        if (cancelled) return;
        setBackendStatus({
          checked: true,
          connected: true,
          databaseBackend: status.database_backend,
          mockMode: status.mock_mode,
          liveLlmEnabled: status.live_llm_enabled,
          publicJobFeedsEnabled: status.public_job_feeds_enabled,
        });

        const roles = await skillSightApi.listRoles().catch(() => [] as BackendRole[]);
        if (!cancelled && roles.length > 0) {
          setBackendRoles(roles);
        }
      } catch (err) {
        if (cancelled) return;
        setBackendStatus({
          checked: true,
          connected: false,
          error: err instanceof Error ? err.message : 'Backend unavailable',
        });
      }
    }

    bootstrapBackend();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!backendStatus.connected || syncingRef.current) return;
    let cancelled = false;
    syncingRef.current = true;

    async function syncForActiveProfile() {
      try {
        const resolvedId = await syncActiveProfileToBackend(profile);
        if (cancelled) return;

        const sessResp = await skillSightApi
          .getInterviewSessions(profile.id)
          .catch(() => null);
        if (!cancelled && sessResp && Array.isArray(sessResp.sessions) && sessResp.sessions.length > 0) {
          setState((prev) => {
            const existingIds = new Set(prev.interviewReports.map((r) => r.id));
            const remoteReports = sessResp.sessions
              .map((s) => s.report as InterviewReport)
              .filter((r) => r && r.id && !existingIds.has(r.id));
            if (remoteReports.length === 0) return prev;
            return {
              ...prev,
              interviewReports: [...remoteReports, ...prev.interviewReports],
            };
          });
        }

        if (resolvedId && !cancelled) {
          const list = await skillSightApi.listStudentRoadmaps(resolvedId).catch(() => null);
          if (!cancelled && list && list.roadmaps.length > 0) {
            const detail = await skillSightApi
              .getRoadmap(list.roadmaps[0].roadmap_id)
              .catch(() => null);
            if (!cancelled && detail) {
              setBackendRoadmap(detail);
            }
          } else if (!cancelled) {
            setBackendRoadmap(null);
          }
        }
      } finally {
        syncingRef.current = false;
      }
    }

    syncForActiveProfile();
    return () => {
      cancelled = true;
    };
  }, [backendStatus.connected, profile.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshBackendSkillGap = useCallback(async () => {
    if (!backendStatus.connected || !backendProfileId || !matchedBackendRoleId) {
      setBackendSkillGap(null);
      return;
    }
    try {
      const gap = await skillSightApi.getSkillGaps(backendProfileId, matchedBackendRoleId);
      setBackendSkillGap(gap);
    } catch {
      setBackendSkillGap(null);
    }
  }, [backendStatus.connected, backendProfileId, matchedBackendRoleId]);

  useEffect(() => {
    refreshBackendSkillGap();
  }, [refreshBackendSkillGap]);

  const generateBackendRoadmap = useCallback(
    async (roleIdOverride?: string) => {
      const targetRoleId = roleIdOverride || matchedBackendRoleId;
      if (!backendProfileId || !targetRoleId) return;
      const generated = await skillSightApi.generateRoadmap(backendProfileId, targetRoleId);
      const detail = await skillSightApi.getRoadmap(generated.roadmap_id);
      setBackendRoadmap(detail);
    },
    [backendProfileId, matchedBackendRoleId]
  );

  const toggleBackendTaskStatus = useCallback(
    async (
      roadmapId: string,
      taskId: string,
      status: 'pending' | 'in_progress' | 'completed' | 'skipped'
    ) => {
      await skillSightApi.updateRoadmapTask(roadmapId, taskId, status);
      const updated = await skillSightApi.getRoadmap(roadmapId);
      setBackendRoadmap(updated);
    },
    []
  );

  const setDemoMode = (v: boolean) => {
    setState((prev) => ({ ...prev, demoMode: v }));
  };

  const switchProfile = (profileId: string) => {
    const target = state.profiles.find((p) => p.id === profileId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      activeProfileId: profileId,
      comparedCareerIds: target.targetCareerIds,
    }));
    pushToast({
      title: `Switched profile to ${target.fullName}`,
      description: `Career recommendations and skill graph updated for ${target.degree}.`,
      variant: 'info',
    });
  };

  const updateProfile = (updater: (prev: StudentProfile) => StudentProfile) => {
    let nextUpdated: StudentProfile | null = null;
    setState((prev) => {
      const updatedProfiles = prev.profiles.map((p) => {
        if (p.id !== prev.activeProfileId) return p;
        nextUpdated = updater(p);
        return nextUpdated;
      });
      return {
        ...prev,
        profiles: updatedProfiles,
      };
    });
    if (backendStatus.connected && nextUpdated) {
      void syncActiveProfileToBackend(nextUpdated).then(() => {
        void refreshBackendSkillGap();
      });
    }
  };

  const createAndSwitchProfile = async (input: {
    fullName: string;
    email: string;
    degree?: string;
    branch?: string;
    graduationYear?: number;
    targetRole?: string;
  }): Promise<string | null> => {
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanName = input.fullName.trim() || 'Student User';
    const existingLocal = state.profiles.find(
      (p) => p.email.toLowerCase() === cleanEmail
    );

    if (existingLocal) {
      switchProfile(existingLocal.id);
      return backendProfileId;
    }

    const initials = cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');

    const newLocalProfile: StudentProfile = {
      ...DEMO_PROFILES[0],
      id: `student-${Date.now().toString(36)}`,
      fullName: cleanName,
      email: cleanEmail,
      avatarInitials: initials || 'ST',
      degree: input.degree || 'B.Tech Computer Science Engineering',
      specialization: input.branch || 'Software & AI Systems',
      semesterOrYear: input.graduationYear
        ? `Class of ${input.graduationYear}`
        : '4th Semester (Second Year)',
      skills: DEMO_PROFILES[0].skills.slice(0, 5),
      projects: [],
      certifications: [],
      onboardingCompleted: false,
      recentActivity: [
        {
          id: `act-${Date.now()}`,
          type: 'skill',
          title: 'Account Created',
          detail: `Initialized SkillSight profile for ${cleanName}.`,
          timestamp: 'Just now',
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      profiles: [newLocalProfile, ...prev.profiles],
      activeProfileId: newLocalProfile.id,
      demoMode: false,
    }));

    return await syncActiveProfileToBackend(newLocalProfile);
  };

  const setResumeAnalysis = (res: ResumeAnalysisResult) => {
    setState((prev) => ({
      ...prev,
      resumeAnalysis: res,
      profiles: prev.profiles.map((p) =>
        p.id === prev.activeProfileId
          ? {
              ...p,
              recentActivity: [
                {
                  id: `act-${Date.now()}`,
                  type: 'resume',
                  title: 'Resume Analyzed',
                  detail: `${res.fileName} scored ${res.compatibilityScore}/100 (${res.extractorUsed || 'parsed'}).`,
                  timestamp: 'Just now',
                },
                ...p.recentActivity.slice(0, 5),
              ],
            }
          : p
      ),
    }));
  };

  const setResumeTransferredToExplorer = (v: boolean) => {
    setState((prev) => ({ ...prev, resumeTransferredToExplorer: v }));
  };

  const toggleComparedCareer = (id: CareerId) => {
    setState((prev) => {
      const exists = prev.comparedCareerIds.includes(id);
      if (exists && prev.comparedCareerIds.length <= 1) return prev;
      if (!exists && prev.comparedCareerIds.length >= 3) {
        return { ...prev, comparedCareerIds: [...prev.comparedCareerIds.slice(1), id] };
      }
      return {
        ...prev,
        comparedCareerIds: exists
          ? prev.comparedCareerIds.filter((c) => c !== id)
          : [...prev.comparedCareerIds, id],
      };
    });
  };

  const setPrimaryCareer = (id: CareerId) => {
    setState((prev) => {
      const currentProfile =
        prev.profiles.find((p) => p.id === prev.activeProfileId) ?? prev.profiles[0];
      const key = `${currentProfile.id}:${id}`;
      const existingRoadmap = prev.roadmapsByCareer[key];
      return {
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId
            ? {
                ...p,
                primaryCareerId: id,
                recentActivity: [
                  {
                    id: `act-${Date.now()}`,
                    type: 'milestone',
                    title: 'Primary Career Updated',
                    detail: `Learning roadmap tailored to ${id.replace(/-/g, ' ')}.`,
                    timestamp: 'Just now',
                  },
                  ...p.recentActivity.slice(0, 5),
                ],
              }
            : p
        ),
        roadmapsByCareer: existingRoadmap
          ? prev.roadmapsByCareer
          : {
              ...prev.roadmapsByCareer,
              [key]: generateRoadmapForCareer(id, currentProfile),
            },
      };
    });

    if (backendStatus.connected && backendProfileId) {
      const roleName = CAREER_ID_TO_ROLE_NAME[id] ?? id;
      void skillSightApi.updateProfile(backendProfileId, { target_role: roleName });
    }
  };

  const toggleMilestone = (phaseId: string, milestoneId: string) => {
    setState((prev) => {
      const key = `${profile.id}:${profile.primaryCareerId}`;
      const base =
        prev.roadmapsByCareer[key] ??
        prev.roadmapsByCareer[profile.primaryCareerId] ??
        generateRoadmapForCareer(profile.primaryCareerId, profile);

      const updated = base.map((phase) =>
        phase.id === phaseId
          ? {
              ...phase,
              milestones: phase.milestones.map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
            }
          : phase
      );

      if (backendStatus.connected) {
        const doneCount = updated.flatMap((p) => p.milestones).filter((m) => m.completed).length;
        void skillSightApi.saveStudentProgress(profile.id, {
          primaryCareerId: profile.primaryCareerId,
          completed_milestones: doneCount,
          updatedAt: new Date().toISOString(),
        });
      }

      return {
        ...prev,
        roadmapsByCareer: {
          ...prev.roadmapsByCareer,
          [key]: updated,
        },
      };
    });
  };

  const addInterviewReport = (report: InterviewReport) => {
    setState((prev) => ({
      ...prev,
      interviewReports: [report, ...prev.interviewReports],
      activeReportId: report.id,
      profiles: prev.profiles.map((p) =>
        p.id === prev.activeProfileId
          ? {
              ...p,
              recentActivity: [
                {
                  id: `act-${Date.now()}`,
                  type: 'interview',
                  title: 'Mock Interview Completed',
                  detail: `${report.careerTitle} (${report.difficulty}) — ${report.overallScore}% overall score.`,
                  timestamp: 'Just now',
                },
                ...p.recentActivity.slice(0, 5),
              ],
            }
          : p
      ),
    }));
  };

  const applyInterviewFeedbackToRoadmap = (reportId: string) => {
    const targetReport = state.interviewReports.find((r) => r.id === reportId);
    if (!targetReport) return;

    const gapSkills = Array.from(
      new Set(
        targetReport.turns
          .map((t) => t.identifiedGapSkill)
          .filter((s): s is string => Boolean(s))
      )
    );
    const effectiveGaps =
      gapSkills.length > 0 ? gapSkills : ['DBMS & SQL', 'Answer Structure'];

    if (backendStatus.connected) {
      void skillSightApi
        .getAdaptiveInterviewPlan({
          career_role: targetReport.careerTitle,
          weak_topics: effectiveGaps,
          overall_score: targetReport.overallScore,
        })
        .catch(() => null);
    }

    setState((prev) => {
      const key = `${profile.id}:${profile.primaryCareerId}`;
      const current =
        prev.roadmapsByCareer[key] ??
        prev.roadmapsByCareer[profile.primaryCareerId] ??
        generateRoadmapForCareer(profile.primaryCareerId, profile);

      return {
        ...prev,
        roadmapsByCareer: {
          ...prev.roadmapsByCareer,
          [key]: injectInterviewGapPhase(current, effectiveGaps),
        },
        interviewReports: prev.interviewReports.map((r) =>
          r.id === reportId ? { ...r, roadmapUpdated: true } : r
        ),
      };
    });

    pushToast({
      title: 'Learning Roadmap Updated',
      description: `Added targeted sprint for ${effectiveGaps[0]} based on interview evaluation.`,
      variant: 'success',
    });
  };

  const resetDemoData = () => {
    const fresh = buildInitialState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    pushToast({
      title: 'Jury Demo State Restored',
      description: 'Alex Johnson profile and preloaded intelligence data reset cleanly.',
      variant: 'info',
    });
  };

  const value: SkillSightContextValue = {
    profile,
    allProfiles: state.profiles,
    demoMode: state.demoMode,
    setDemoMode,
    switchProfile,
    updateProfile,
    createAndSwitchProfile,
    careerEvaluations,
    primaryEvaluation,
    resumeAnalysis: state.resumeAnalysis,
    setResumeAnalysis,
    resumeTransferredToExplorer: state.resumeTransferredToExplorer,
    setResumeTransferredToExplorer,
    comparedCareerIds: state.comparedCareerIds,
    toggleComparedCareer,
    setPrimaryCareer,
    roadmapPhases,
    toggleMilestone,
    interviewReports: state.interviewReports,
    activeReport,
    setActiveReportId: (id) => setState((prev) => ({ ...prev, activeReportId: id })),
    addInterviewReport,
    applyInterviewFeedbackToRoadmap,
    resetDemoData,
    toasts,
    pushToast,
    dismissToast,
    backendStatus,
    backendProfileId,
    backendRoles,
    matchedBackendRoleId,
    backendSkillGap,
    backendRoadmap,
    syncActiveProfileToBackend,
    refreshBackendSkillGap,
    generateBackendRoadmap,
    toggleBackendTaskStatus,
  };

  return <SkillSightContext.Provider value={value}>{children}</SkillSightContext.Provider>;
};

export function useSkillSight(): SkillSightContextValue {
  const ctx = useContext(SkillSightContext);
  if (!ctx) {
    throw new Error('useSkillSight must be used inside SkillSightProvider');
  }
  return ctx;
}
