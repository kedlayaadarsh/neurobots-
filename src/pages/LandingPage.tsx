import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  FileSearch,
  FlaskConical,
  GitBranch,
  Layers,
  Map,
  MessageSquareCode,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { BrandMark } from '../components/common/BrandMark';

const NETWORK_NODES = [
  { id: 'py', label: 'Python', x: 74, y: 82, group: 'skill', color: '#0284C7' },
  { id: 'ml', label: 'Machine Learning', x: 215, y: 58, group: 'skill', color: '#0284C7' },
  { id: 'proj', label: 'Student Predictor', x: 165, y: 158, group: 'evidence', color: '#0EA5E9' },
  { id: 'int', label: 'Mock Interview', x: 64, y: 220, group: 'evidence', color: '#16A34A' },
  { id: 'comm', label: 'Communication', x: 195, y: 255, group: 'skill', color: '#0284C7' },
  { id: 'aiml', label: 'AI/ML Engineer', x: 340, y: 112, group: 'career', color: '#0369A1' },
  { id: 'da', label: 'Data Scientist', x: 332, y: 222, group: 'career', color: '#0284C7' },
];

const NETWORK_EDGES = [
  ['py', 'ml'],
  ['py', 'proj'],
  ['ml', 'proj'],
  ['proj', 'aiml'],
  ['ml', 'aiml'],
  ['int', 'comm'],
  ['comm', 'da'],
  ['proj', 'da'],
  ['py', 'da'],
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeNodeId, setActiveNodeId] = useState<string>('aiml');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 4.5, ry: px * 5.5 });
  };

  return (
    <div className="min-h-screen bg-[#F4F9FC] text-slate-900 overflow-x-hidden">
      {/* Soft Sea-Blue Atmospheric Accent */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-44 left-[12%] w-[560px] h-[560px] rounded-full bg-[#0EA5E9]/12 blur-[130px]" />
        <div className="absolute top-[18%] right-[6%] w-[480px] h-[480px] rounded-full bg-[#0284C7]/10 blur-[140px]" />
      </div>

      {/* Crisp White Navbar */}
      <header className="relative z-20 border-b border-sky-100 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandMark />
          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-600">
            <a href="#platform" className="text-[#0284C7] font-medium border-b-2 border-[#0284C7] pb-0.5">
              Platform
            </a>
            <a href="#how-it-works" className="hover:text-[#0284C7] transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#0284C7] transition-colors">
              Capabilities
            </a>
            <Link to="/careers" className="hover:text-[#0284C7] transition-colors">
              Career Explorer
            </Link>
            <Link to="/simulator" className="hover:text-[#0284C7] transition-colors">
              Simulator
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-slate-600 hover:text-[#0284C7] px-3 py-1.5 transition-colors"
            >
              Sign In
            </Link>
            <button
              onClick={() => navigate('/dashboard')}
              className="glass-pill px-4 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#0369A1] inline-flex items-center gap-2 hover:border-[#0284C7] transition-all"
            >
              <span>Launch Demo</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#0284C7]" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Selective 3D Glassmorphism Focal Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            onMouseMove={handleCardMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            style={{
              transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 180ms ease-out',
            }}
            className="lg:col-span-7 glass-panel-3d rounded-3xl p-7 sm:p-10"
          >
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#0284C7] font-semibold">
              <span>AI Career Intelligence</span>
              <span className="h-[1px] w-10 bg-sky-200" />
              <span className="text-slate-500">Hackathon Demo Ready</span>
            </div>

            <h1 className="mt-5 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
              Your Skills Tell a Story.{' '}
              <span className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0EA5E9] bg-clip-text text-transparent">
                Let AI Discover Your Future.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Understand your strengths, explore personalized career paths, identify skill gaps, and
              build a roadmap designed around your potential.
            </p>

            <p className="mt-3 text-xs font-mono text-[#0369A1]">
              “Don&apos;t just predict a career. Discover the path to becoming one.”
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 rounded-full bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-sm font-semibold text-white shadow-[0_10px_25px_-8px_rgba(2,132,199,0.55)] hover:opacity-95 transition-opacity inline-flex items-center gap-2"
              >
                <span>Discover My Career</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  document.getElementById('platform')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-5 py-3 rounded-full border border-sky-200 bg-white text-sm font-medium text-slate-700 hover:border-[#0284C7] hover:text-[#0284C7] transition-colors inline-flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>Explore Platform</span>
              </button>
            </div>

            {/* Minimal 4-Pillar Strip */}
            <div className="mt-9 pt-6 border-t border-sky-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { icon: FileSearch, title: 'Resume Intel', sub: 'Gap extraction' },
                { icon: GitBranch, title: 'Evidence Graph', sub: 'Linked proof' },
                { icon: MessageSquareCode, title: 'AI Interview', sub: 'Structured coach' },
                { icon: FlaskConical, title: 'What-If Sim', sub: 'Scenario shifts' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#0284C7]" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                      <p className="text-[11px] text-slate-500">{item.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Right: Interactive Skill Network + Career Growth */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="lg:col-span-5 space-y-4"
          >
            <div className="matte-card-elevated rounded-3xl p-6 bg-subtle-grid relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#0284C7]">
                    Skill Evidence Network
                  </span>
                  <h2 className="text-sm font-semibold text-slate-900 mt-0.5">
                    Click any node to trace career proof
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-medium text-[#0284C7]">
                  Interactive
                </span>
              </div>

              <svg viewBox="0 0 420 300" className="w-full h-64">
                {NETWORK_EDGES.map(([fromId, toId]) => {
                  const a = NETWORK_NODES.find((n) => n.id === fromId)!;
                  const b = NETWORK_NODES.find((n) => n.id === toId)!;
                  const highlighted = activeNodeId === fromId || activeNodeId === toId;
                  return (
                    <line
                      key={`${fromId}-${toId}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={highlighted ? '#0284C7' : '#CBD5E1'}
                      strokeWidth={highlighted ? 2.2 : 1.3}
                      strokeDasharray={highlighted ? 'none' : '4 4'}
                      opacity={highlighted ? 0.95 : 0.75}
                    />
                  );
                })}

                {NETWORK_NODES.map((node) => {
                  const isActive = activeNodeId === node.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setActiveNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      {isActive && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={24}
                          fill={node.color}
                          opacity={0.14}
                        />
                      )}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.group === 'career' ? 14 : 10}
                        fill="#FFFFFF"
                        stroke={node.color}
                        strokeWidth={isActive ? 2.5 : 1.8}
                      />
                      <circle cx={node.x} cy={node.y} r={3.5} fill={node.color} />
                      <text
                        x={node.x}
                        y={node.y + (node.group === 'career' ? 28 : 23)}
                        textAnchor="middle"
                        className="fill-slate-800 text-[11px] font-semibold"
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="mt-2 pt-3 border-t border-sky-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Selected:{' '}
                  <strong className="text-slate-900">
                    {NETWORK_NODES.find((n) => n.id === activeNodeId)?.label}
                  </strong>
                </span>
                <Link
                  to="/skill-graph"
                  className="text-[#0284C7] font-medium hover:underline inline-flex items-center gap-1"
                >
                  Open full graph <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            <div className="matte-card rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Illustrative Readiness Trajectory</p>
                <p className="text-lg font-semibold text-slate-900 mt-0.5">
                  54% <span className="text-slate-400 text-sm">→</span>{' '}
                  <span className="text-emerald-600">79%</span>{' '}
                  <span className="text-xs font-normal text-slate-500">over 6 months</span>
                </p>
              </div>
              <div className="flex items-end gap-1.5 h-10">
                {[38, 48, 56, 65, 74, 88].map((h, idx) => (
                  <div
                    key={idx}
                    style={{ height: `${h}%` }}
                    className={`w-2.5 rounded-t ${
                      idx === 5
                        ? 'bg-gradient-to-t from-[#0284C7] to-[#0EA5E9]'
                        : 'bg-sky-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Product Dashboard Preview */}
      <section id="platform" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-mono uppercase tracking-widest text-[#0284C7]">
            Unified Workspace
          </span>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold text-slate-900">
            Every signal connected in one intelligence engine
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Instead of isolated quizzes or static PDFs, SkillSight links your projects, resume
            evidence, mock interview clarity, and career targets into one adaptive roadmap.
          </p>
        </div>

        <div className="matte-card-elevated rounded-3xl p-4 sm:p-6">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-sky-100">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-200" />
              <span className="w-2.5 h-2.5 rounded-full bg-sky-200" />
              <span className="w-2.5 h-2.5 rounded-full bg-sky-200" />
              <span className="ml-2 text-xs font-mono text-slate-500">
                skillsight.app/dashboard — Alex Johnson (Demo)
              </span>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1"
            >
              Open Live Workspace <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#F4F9FC] border border-sky-100 p-5">
              <p className="text-xs text-slate-500">Primary Recommended Career</p>
              <p className="text-xl font-bold text-slate-900 mt-1">AI/ML Engineer</p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-slate-500">Illustrative Suitability</span>
                <span className="font-mono font-semibold text-[#0284C7]">79%</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-sky-100 overflow-hidden">
                <div className="h-full w-[79%] bg-gradient-to-r from-[#0284C7] to-[#0EA5E9]" />
              </div>
            </div>

            <div className="rounded-2xl bg-[#F4F9FC] border border-sky-100 p-5">
              <p className="text-xs text-slate-500">Verified Evidence Signals</p>
              <p className="text-xl font-bold text-slate-900 mt-1">10 Skills · 2 Projects</p>
              <p className="mt-3 text-xs text-slate-600">
                Strongest: <span className="text-slate-900 font-medium">Python (84%), Problem Solving (81%)</span>
              </p>
              <p className="mt-1 text-xs text-amber-600 font-medium">
                Priority Gap: Deep Learning &amp; MLOps Deployment
              </p>
            </div>

            <div className="rounded-2xl bg-[#F4F9FC] border border-sky-100 p-5">
              <p className="text-xs text-slate-500">Latest Mock Interview</p>
              <p className="text-xl font-bold text-slate-900 mt-1">76% Overall Readiness</p>
              <p className="mt-3 text-xs text-slate-600">
                Answer Clarity <span className="text-emerald-600 font-mono font-semibold">79%</span> · Structure{' '}
                <span className="text-[#0284C7] font-mono font-semibold">72%</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">1-click roadmap sync available</p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Compass,
              title: 'Multi-Factor Career Explorer',
              desc: 'Compare up to three target roles side by side with transparent skill match breakdowns and rationale.',
            },
            {
              icon: GitBranch,
              title: 'Interactive Skill Evidence Graph',
              desc: 'Trace exactly how projects, certifications, and interviews substantiate each skill toward target careers.',
            },
            {
              icon: FileSearch,
              title: 'Resume Intelligence & Gap Check',
              desc: 'Simulated PDF/DOCX extraction highlighting quantified strengths, missing stack signals, and direct career comparison.',
            },
            {
              icon: Map,
              title: 'Adaptive Learning Roadmap',
              desc: 'Phase-by-phase learning plans filtered by Beginner, Intermediate, or Advanced levels with milestone tracking.',
            },
            {
              icon: MessageSquareCode,
              title: 'AI Mock Interview Studio',
              desc: 'Role-tailored technical, behavioral, and problem-solving rounds with separate answer-quality and cadence feedback.',
            },
            {
              icon: FlaskConical,
              title: 'What-If Career Simulator',
              desc: 'Test switching careers, adding weekly study hours, or completing new projects to preview readiness shifts instantly.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="matte-card rounded-2xl p-6 hover:border-[#0284C7]/45 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#0284C7]" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How SkillSight Works + Why It Matters */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-sky-100">
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[#0284C7]">
              How SkillSight Works
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              From scattered coursework to a verifiable career trajectory
            </h2>
            <div className="mt-8 space-y-5">
              {[
                {
                  step: '01',
                  title: 'Capture Profile & Resume Evidence',
                  desc: 'Onboard your academic background, projects, and resume to establish a grounded baseline.',
                },
                {
                  step: '02',
                  title: 'Visualize Career Fit & Evidence Gaps',
                  desc: 'Inspect side-by-side career comparisons and interactive skill dependency graphs.',
                },
                {
                  step: '03',
                  title: 'Practice Interviews & Adapt Your Roadmap',
                  desc: 'Complete mock interviews and feed identified gaps straight into your learning milestones.',
                },
              ].map((s) => (
                <div key={s.step} className="flex gap-4">
                  <span className="font-mono text-sm font-semibold text-[#0284C7] bg-white border border-sky-200 rounded-xl w-10 h-10 flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{s.title}</h3>
                    <p className="text-sm text-slate-600 mt-1">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="matte-card-elevated rounded-3xl p-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              Why Personalized Career Intelligence Matters
            </div>
            <h3 className="text-xl font-semibold text-slate-900">
              Generic career quizzes tell students <em>what</em> job titles exist — not <em>how</em> to earn them.
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Students graduate with fragmented projects and unclear readiness. SkillSight makes
              skill evidence transparent, separates illustrative suitability from hype, and empowers
              learners to simulate tradeoffs before investing months of study time.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <Target className="w-4 h-4 text-[#0284C7] mb-1.5" />
                <p className="text-xs font-semibold text-slate-900">Evidence-First</p>
                <p className="text-[11px] text-slate-600 mt-0.5">Every skill links to proof.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F4F9FC] border border-sky-100">
                <TrendingUp className="w-4 h-4 text-[#0EA5E9] mb-1.5" />
                <p className="text-xs font-semibold text-slate-900">Closed-Loop Learning</p>
                <p className="text-[11px] text-slate-600 mt-0.5">Interviews update roadmaps.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="glass-panel-3d rounded-3xl p-8 sm:p-12 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0284C7] mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Discover Your Potential. Engineer Your Future.
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-900">
            Experience Alex Johnson&apos;s Career Intelligence Workspace
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Jump straight into the preloaded Hackathon Jury Demo or run through the interactive
            student onboarding flow.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-sm font-semibold text-white hover:opacity-95 transition-opacity inline-flex items-center gap-2 shadow-md"
            >
              <span>Enter Demo Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/onboarding')}
              className="px-6 py-3 rounded-full border border-sky-200 bg-white text-sm font-medium text-slate-700 hover:text-[#0284C7] hover:border-[#0284C7] transition-colors inline-flex items-center gap-2"
            >
              <Layers className="w-4 h-4 text-[#0284C7]" />
              <span>Start Student Onboarding</span>
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-sky-100 bg-white py-8 text-center text-xs text-slate-500">
        SkillSight — Frontend Demo · Illustrative career intelligence &amp; smart learning platform
      </footer>
    </div>
  );
};
