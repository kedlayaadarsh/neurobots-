import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_INTERVIEW_REPORT } from '../data/mockInterviews';
import { DEFAULT_RESUME_ANALYSIS, DEMO_PROFILES } from '../data/mockStudents';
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
}

const SkillSightContext = createContext<SkillSightContextValue | null>(null);

export const SkillSightProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SkillSightState>(loadState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota issues
    }
  }, [state]);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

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
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === prev.activeProfileId ? updater(p) : p)),
    }));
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
                  detail: `${res.fileName} scored ${res.compatibilityScore}/100 illustrative role alignment.`,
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
      gapSkills.length > 0 ? gapSkills : ['MLOps & Model Deployment', 'Answer Structure'];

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
