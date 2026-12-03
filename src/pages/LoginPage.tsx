import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { BrandMark } from '../components/common/BrandMark';
import { useSkillSight } from '../context/SkillSightContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setDemoMode, pushToast, switchProfile, createAndSwitchProfile } = useSkillSight();

  const [authMethod, setAuthMethod] = useState<'otp' | 'email'>('otp');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('482910');

  const [email, setEmail] = useState('alex.johnson@university.edu');
  const [password, setPassword] = useState('••••••••••••');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      if (phone.replace(/\D/g, '').length < 8) {
        setError('Please enter a valid mobile number (at least 8 digits).');
        return;
      }
      setError('');
      setOtpSent(true);
      pushToast({
        title: 'Demo OTP Generated',
        description: `Simulated verification code ready for ${countryCode} ${phone}.`,
        variant: 'info',
      });
      return;
    }

    if (otpCode.trim().length < 4) {
      setError('Enter the 4–6 digit simulated verification code.');
      return;
    }
    setError('');
    setDemoMode(true);
    pushToast({
      title: 'Verified & Signed In (Demo)',
      description: 'Welcome to your SkillSight workspace.',
      variant: 'success',
    });
    navigate('/dashboard');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 4) {
      setError('Please enter a valid email address and password (min 4 characters).');
      return;
    }
    setError('');
    if (emailMode === 'signup' || email.trim().toLowerCase() !== 'alex.johnson@university.edu') {
      await createAndSwitchProfile({
        fullName: fullName.trim() || email.split('@')[0],
        email: email.trim(),
      });
    } else {
      setDemoMode(true);
    }
    pushToast({
      title: emailMode === 'signin' ? 'Signed in to SkillSight' : 'Student Profile Saved',
      description: 'Synced student workspace with FastAPI backend.',
      variant: 'success',
    });
    navigate(emailMode === 'signup' ? '/onboarding' : '/dashboard');
  };

  const enterJuryDemo = () => {
    switchProfile('alex-johnson');
    setDemoMode(true);
    pushToast({
      title: 'Hackathon Jury Demo Active',
      description: 'Preloaded Alex Johnson with Resume, Career Explorer, Graph & Interview data.',
      variant: 'info',
    });
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F4F9FC] text-slate-900 flex flex-col lg:flex-row">
      {/* Left Hero Panel (Sea Blue EdTech Showcase with Tree-View Preview) */}
      <div className="lg:w-[48%] bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 -left-20 w-72 h-72 rounded-full bg-sky-300/20 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white text-[#0284C7] flex items-center justify-center shadow-md">
              <GitBranch className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-white">
              SkillSight
            </span>
          </Link>
          <Link
            to="/"
            className="text-xs font-medium text-sky-100 hover:text-white transition-colors"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="relative z-10 my-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-medium text-white">
            <Sparkles className="w-3.5 h-3.5" />
            Discover Your Potential. Engineer Your Future.
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            Don&apos;t just predict a career. Discover the path to becoming one.
          </h1>
          <p className="text-sm text-sky-100 leading-relaxed max-w-md">
            Structured career intelligence combining skill evidence trees, resume diagnostics,
            adaptive roadmaps, and AI mock interviews.
          </p>

          {/* Compact Tree-View Curriculum Preview Card */}
          <div className="rounded-2xl bg-white text-slate-900 p-5 shadow-xl max-w-md border border-sky-100">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <span className="text-xs font-semibold text-[#0284C7] uppercase tracking-wider">
                SkillSight Tree-View Preview
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-sky-50 text-[#0284C7] border border-sky-200">
                79% Match
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" />
                <span>AI/ML Engineer Track</span>
              </div>
              <div className="ml-3 pl-4 border-l-2 border-sky-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Python &amp; Programming Fundamentals
                  </span>
                  <span className="font-mono text-[11px] text-emerald-600">84%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Student Performance Prediction
                  </span>
                  <span className="font-mono text-[11px] text-[#0284C7]">Verified</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500 ml-0.5 mr-1" />
                    Deep Learning &amp; MLOps Sprint
                  </span>
                  <span className="font-mono text-[11px] text-amber-600">In Progress</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-sky-100">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Frontend Demo Ready
          </span>
          <span>7 Career Tracks · 12 Connected Modules</span>
        </div>
      </div>

      {/* Right Authentication Card */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 py-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-between mb-6">
            <Link to="/">
              <BrandMark />
            </Link>
            <Link to="/" className="text-xs font-medium text-slate-500 hover:text-[#0284C7]">
              ← Back to home
            </Link>
          </div>

          <div className="bg-white rounded-3xl border border-sky-100 shadow-[0_20px_50px_-15px_rgba(2,132,199,0.14)] p-7 sm:p-9">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">Login / Signup</h2>
              <p className="text-xs text-slate-500 mt-1">
                We&apos;ll continue with login or signup after quick verification.
              </p>
            </div>

            {/* Method Toggle: Mobile OTP (Primary) vs Email */}
            <div className="flex rounded-xl bg-[#F1F7FB] p-1 border border-sky-100 mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('otp');
                  setError('');
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                  authMethod === 'otp'
                    ? 'bg-white text-[#0284C7] shadow-sm border border-sky-100'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Continue with OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('email');
                  setError('');
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                  authMethod === 'email'
                    ? 'bg-white text-[#0284C7] shadow-sm border border-sky-100'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Login with Email
              </button>
            </div>

            {authMethod === 'otp' ? (
              <form onSubmit={handleOtpSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile Number
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="w-24 rounded-xl bg-[#F8FBFD] border border-slate-200 px-2.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-[#0284C7]"
                    >
                      <option value="+91">🇮🇳 +91</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+44">🇬🇧 +44</option>
                    </select>
                    <div className="relative flex-1">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9876543210"
                        className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    We&apos;ll send a simulated one-time password to verify you securely (demo mode).
                  </p>
                </div>

                {otpSent && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700">
                        Enter Verification Code (Demo)
                      </label>
                      <button
                        type="button"
                        onClick={() => setOtpSent(false)}
                        className="text-[11px] text-[#0284C7] hover:underline"
                      >
                        Change number
                      </button>
                    </div>
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      maxLength={6}
                      className="w-full rounded-xl bg-[#F8FBFD] border border-sky-300 px-3.5 py-2.5 text-center font-mono tracking-[0.35em] text-base font-semibold text-slate-900 focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                )}

                {error && <p className="text-xs text-red-600">{error}</p>}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(2,132,199,0.55)] hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2"
                >
                  <span>{otpSent ? 'Verify & Enter Workspace' : 'Continue with OTP'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div className="flex items-center justify-between text-xs pb-1">
                  <span className="font-semibold text-slate-700">
                    {emailMode === 'signin' ? 'Sign in with credentials' : 'Create student account'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEmailMode(emailMode === 'signin' ? 'signup' : 'signin')}
                    className="text-[#0284C7] font-medium hover:underline"
                  >
                    {emailMode === 'signin' ? 'New student? Sign up' : 'Already registered? Sign in'}
                  </button>
                </div>

                {emailMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Johnson"
                      className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    University or Personal Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl bg-[#F8FBFD] border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                    />
                  </div>
                </div>

                {error && <p className="text-xs text-red-600">{error}</p>}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(2,132,199,0.55)] hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2"
                >
                  <span>{emailMode === 'signin' ? 'Sign In' : 'Continue to Onboarding'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5">
              <button
                type="button"
                onClick={enterJuryDemo}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-50 border border-sky-200 hover:border-[#0284C7] text-xs font-semibold text-[#0369A1] transition-colors flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#0284C7]" />
                <span>1-Click Jury Demo Mode (Alex Johnson)</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/onboarding')}
                className="w-full py-2 px-4 rounded-xl text-xs font-medium text-slate-500 hover:text-[#0284C7] transition-colors flex items-center justify-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Or test Student Onboarding Wizard</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
