import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Plus, Sparkles, X } from 'lucide-react';
import { CAREERS } from '../data/mockCareers';
import { useSkillSight } from '../context/SkillSightContext';
import { CareerId } from '../types';
import { BrandMark } from '../components/common/BrandMark';

const TECH_PRESETS = [
  'Python',
  'SQL',
  'JavaScript',
  'TypeScript',
  'Machine Learning',
  'Deep Learning',
  'Statistics & Linear Algebra',
  'Data Visualization',
  'React & Frontend Architecture',
  'Docker & Kubernetes',
  'AWS / GCP / Azure',
  'Linux & Networking',
];

const SOFT_PRESETS = [
  'Communication',
  'Problem Solving',
  'Stakeholder Storytelling',
  'Technical Documentation',
  'Code Review Collaboration',
  'Analytical Rigor',
];

const DOMAIN_PRESETS = [
  'Artificial Intelligence',
  'Data & Decision Science',
  'Business Intelligence & Analytics',
  'Full-Stack & Product Engineering',
  'Cloud Infrastructure & DevOps',
  'Security Operations & Defense',
  'Autonomous Systems & Embodied AI',
];

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, updateProfile, pushToast, setPrimaryCareer } = useSkillSight();

  const [step, setStep] = useState(1);
  const [completedScreen, setCompletedScreen] = useState(false);

  const [fullName, setFullName] = useState(profile.fullName);
  const [educationLevel, setEducationLevel] = useState(profile.educationLevel);
  const [degree, setDegree] = useState(profile.degree);
  const [specialization, setSpecialization] = useState(profile.specialization);
  const [semesterOrYear, setSemesterOrYear] = useState(profile.semesterOrYear);

  const [selectedTech, setSelectedTech] = useState<string[]>(
    profile.skills.filter((s) => s.category === 'technical').map((s) => s.name)
  );
  const [selectedSoft, setSelectedSoft] = useState<string[]>(
    profile.skills.filter((s) => s.category === 'soft').map((s) => s.name)
  );
  const [customSkill, setCustomSkill] = useState('');

  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [newInterest, setNewInterest] = useState('');
  const [projectTitle, setProjectTitle] = useState(profile.projects[0]?.title ?? '');
  const [projectDesc, setProjectDesc] = useState(profile.projects[0]?.description ?? '');
  const [certTitle, setCertTitle] = useState(profile.certifications[0]?.title ?? '');

  const [preferredDomains, setPreferredDomains] = useState<string[]>(profile.preferredDomains);
  const [primaryCareerId, setPrimaryCareerId] = useState<CareerId>(profile.primaryCareerId);
  const [careerGoal, setCareerGoal] = useState(profile.careerGoal);
  const [error, setError] = useState('');

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleNext = () => {
    if (step === 1 && (!fullName.trim() || !degree.trim())) {
      setError('Full name and degree are required to personalize your workspace.');
      return;
    }
    setError('');
    if (step < 4) {
      setStep((s) => s + 1);
    } else {
      finishOnboarding();
    }
  };

  const finishOnboarding = () => {
    const initials = fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');

    updateProfile((prev) => {
      const existingMap = new Map(prev.skills.map((s) => [s.name.toLowerCase(), s]));
      const mergedTech = selectedTech.map((name) => {
        const existing = existingMap.get(name.toLowerCase());
        return (
          existing ?? {
            id: `sk-${name.toLowerCase().replace(/\W+/g, '-')}`,
            name,
            category: 'technical' as const,
            proficiency: 65,
            verifiedBy: ['resume' as const],
            lastUpdated: 'Just now',
          }
        );
      });
      const mergedSoft = selectedSoft.map((name) => {
        const existing = existingMap.get(name.toLowerCase());
        return (
          existing ?? {
            id: `sk-${name.toLowerCase().replace(/\W+/g, '-')}`,
            name,
            category: 'soft' as const,
            proficiency: 72,
            verifiedBy: ['interview' as const],
            lastUpdated: 'Just now',
          }
        );
      });

      const updatedProjects = [...prev.projects];
      if (projectTitle.trim()) {
        const exists = updatedProjects.some(
          (p) => p.title.toLowerCase() === projectTitle.trim().toLowerCase()
        );
        if (!exists) {
          updatedProjects.unshift({
            id: `proj-${Date.now()}`,
            title: projectTitle.trim(),
            description: projectDesc.trim() || 'Student portfolio project added during onboarding.',
            skillsUsed: selectedTech.slice(0, 3),
            impact: 'Added to Skill Evidence Graph.',
            status: 'Completed',
            date: 'Mar 2026',
          });
        }
      }

      const updatedCerts = [...prev.certifications];
      if (certTitle.trim()) {
        const exists = updatedCerts.some(
          (c) => c.title.toLowerCase() === certTitle.trim().toLowerCase()
        );
        if (!exists) {
          updatedCerts.unshift({
            id: `cert-${Date.now()}`,
            title: certTitle.trim(),
            issuer: 'Verified Self-Reported Credential',
            year: '2026',
            skills: selectedTech.slice(0, 2),
          });
        }
      }

      return {
        ...prev,
        fullName: fullName.trim(),
        avatarInitials: initials || 'SS',
        educationLevel,
        degree,
        specialization,
        semesterOrYear,
        skills: [...mergedTech, ...mergedSoft],
        interests,
        projects: updatedProjects,
        certifications: updatedCerts,
        preferredDomains,
        primaryCareerId,
        careerGoal,
        onboardingCompleted: true,
      };
    });

    setPrimaryCareer(primaryCareerId);
    setCompletedScreen(true);
    pushToast({
      title: 'Onboarding Complete',
      description: `Personalized dashboard & roadmap calibrated for ${fullName}.`,
      variant: 'success',
    });
  };

  if (completedScreen) {
    return (
      <div className="min-h-screen bg-[#F4F9FC] flex items-center justify-center p-4">
        <div className="glass-panel-3d rounded-3xl max-w-lg w-full p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-7 h-7 text-emerald-600" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Welcome to SkillSight, {fullName.split(' ')[0]}!
          </h1>
          <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
            Your profile ({degree}, {selectedTech.length + selectedSoft.length} skills) is now
            connected to Career Explorer, Skill Evidence Graph, and your personalized{' '}
            <strong className="text-[#0284C7]">
              {CAREERS.find((c) => c.id === primaryCareerId)?.title}
            </strong>{' '}
            roadmap.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/careers')}
              className="px-5 py-3 rounded-xl bg-white border border-sky-200 text-sm font-medium text-slate-700 hover:text-[#0284C7]"
            >
              Explore Career Matches
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F9FC] py-10 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <BrandMark />
          <button
            onClick={() => navigate('/dashboard')}
            className="text-xs font-medium text-slate-500 hover:text-[#0284C7]"
          >
            Skip to Dashboard →
          </button>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Step {step} of 4</span>
            <span>{Math.round((step / 4) * 100)}% complete</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`h-1.5 rounded-full transition-colors ${
                  n <= step ? 'bg-gradient-to-r from-[#0284C7] to-[#0EA5E9]' : 'bg-sky-100'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="matte-card-elevated rounded-3xl p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Academic Identity</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Tell SkillSight about your current education stage.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Education Level
                  </label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  >
                    <option>Bachelor&apos;s Degree (B.Tech / B.S.)</option>
                    <option>Master&apos;s Degree (M.S. / M.Tech)</option>
                    <option>Associate / Diploma</option>
                    <option>Bootcamp / Self-Directed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Degree / Major *
                  </label>
                  <input
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Specialization (Optional)
                  </label>
                  <input
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Current Semester / Year
                  </label>
                  <input
                    value={semesterOrYear}
                    onChange={(e) => setSemesterOrYear(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Technical &amp; Soft Skills</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Select skills you already use in coursework or projects.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2.5">Technical Skills</p>
                <div className="flex flex-wrap gap-2">
                  {TECH_PRESETS.map((sk) => {
                    const active = selectedTech.includes(sk);
                    return (
                      <button
                        type="button"
                        key={sk}
                        onClick={() => toggleItem(selectedTech, setSelectedTech, sk)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    placeholder="Add custom technical skill (e.g., PyTorch)"
                    className="flex-1 rounded-xl bg-[#F8FBFD] border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customSkill.trim()) {
                        toggleItem(selectedTech, setSelectedTech, customSkill.trim());
                        setCustomSkill('');
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0284C7] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2.5">Soft Skills</p>
                <div className="flex flex-wrap gap-2">
                  {SOFT_PRESETS.map((sk) => {
                    const active = selectedSoft.includes(sk);
                    return (
                      <button
                        type="button"
                        key={sk}
                        onClick={() => toggleItem(selectedSoft, setSelectedSoft, sk)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-sky-50 border-[#0EA5E9] text-[#0369A1]'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Interests, Projects &amp; Certifications
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Optional — enrich your Skill Evidence Graph with proof points.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="text-xs font-medium text-[#0284C7] hover:underline"
                >
                  Skip optional step
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Interests
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {interests.map((int) => (
                    <span
                      key={int}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs text-slate-800"
                    >
                      {int}
                      <button
                        type="button"
                        onClick={() => setInterests(interests.filter((i) => i !== int))}
                      >
                        <X className="w-3 h-3 text-slate-500 hover:text-slate-900" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={newInterest}
                    onChange={(e) => setNewInterest(e.target.value)}
                    placeholder="Add interest (e.g., Computer Vision)"
                    className="flex-1 rounded-xl bg-[#F8FBFD] border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newInterest.trim()) {
                        setInterests([...interests, newInterest.trim()]);
                        setNewInterest('');
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0284C7]"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Featured Project Title (Optional)
                  </label>
                  <input
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Certification (Optional)
                  </label>
                  <input
                    value={certTitle}
                    onChange={(e) => setCertTitle(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Project Summary (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={projectDesc}
                    onChange={(e) => setProjectDesc(e.target.value)}
                    className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Career Domains &amp; Goals</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Pick your preferred domains and primary career focus.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Preferred Domains</p>
                <div className="flex flex-wrap gap-2">
                  {DOMAIN_PRESETS.map((dom) => {
                    const active = preferredDomains.includes(dom);
                    return (
                      <button
                        type="button"
                        key={dom}
                        onClick={() => toggleItem(preferredDomains, setPreferredDomains, dom)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                          active
                            ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        {dom}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Primary Target Career
                </label>
                <select
                  value={primaryCareerId}
                  onChange={(e) => setPrimaryCareerId(e.target.value as CareerId)}
                  className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                >
                  {CAREERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.domain})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Career Goal Statement
                </label>
                <textarea
                  rows={2}
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            </div>
          )}

          {error && <p className="mt-4 text-xs text-red-600">{error}</p>}

          <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 hover:opacity-95"
            >
              <span>{step === 4 ? 'Complete Setup' : 'Continue'}</span>
              {step === 4 ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
