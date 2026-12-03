import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SkillSightProvider } from './context/SkillSightContext';
import { ToastContainer } from './components/common/ToastContainer';
import { SheruBhaiChatbot } from './components/common/SheruBhaiChatbot';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ResumePage } from './pages/ResumePage';
import { CareerExplorerPage } from './pages/CareerExplorerPage';
import { SkillGraphPage } from './pages/SkillGraphPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { MockInterviewPage } from './pages/MockInterviewPage';
import { InterviewReportPage } from './pages/InterviewReportPage';
import { CareerSimulatorPage } from './pages/CareerSimulatorPage';
import { CareerPlannerPage } from './pages/CareerPlannerPage';
import { LearningResourcesPage } from './pages/LearningResourcesPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { JobsPage } from './pages/JobsPage';
import { ProfilePage } from './pages/ProfilePage';

export const App: React.FC = () => {
  return (
    <SkillSightProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />

          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/resume" element={<ResumePage />} />
            <Route path="/careers" element={<CareerExplorerPage />} />
            <Route path="/skill-graph" element={<SkillGraphPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/interview" element={<MockInterviewPage />} />
            <Route path="/interview-report" element={<InterviewReportPage />} />
            <Route path="/simulator" element={<CareerSimulatorPage />} />
            <Route path="/planner" element={<CareerPlannerPage />} />
            <Route path="/resources" element={<LearningResourcesPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <SheruBhaiChatbot />
        <ToastContainer />
      </BrowserRouter>
    </SkillSightProvider>
  );
};

export default App;
