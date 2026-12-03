import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import sheruLionAvatar from '../../assets/sheru-bhai-lion.jpg';
import { useSkillSight } from '../../context/SkillSightContext';
import { skillSightApi } from '../../services/apiClient';

interface ChatMessage {
  id: string;
  sender: 'sheru' | 'user';
  text: string;
  modeBadge?: 'Live AI' | 'Backend Mentor' | 'Offline Fallback';
  actionLabel?: string;
  actionRoute?: string;
}

const QUICK_PROMPTS = [
  'What career fits me best?',
  'What should I learn next?',
  'Review my resume gaps',
  'How was my mock interview?',
];

export const SheruBhaiChatbot: React.FC = () => {
  const {
    profile,
    careerEvaluations,
    primaryEvaluation,
    resumeAnalysis,
    roadmapPhases,
    activeReport,
  } = useSkillSight();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const hasGreetedByVoiceRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const firstName = profile.fullName.split(' ')[0];

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'sheru-welcome',
      sender: 'sheru',
      text: `Namaste ${firstName}! I am Sheru Bhai, your SkillSight AI career mentor. Ask me about your career fit, resume gaps, roadmap milestones, or mock interview feedback.`,
      actionLabel: 'Open Career Explorer',
      actionRoute: '/careers',
    },
  ]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMsgId(null);
  }, []);

  const speakText = useCallback(
    (text: string, msgId?: string) => {
      if (!voiceEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices();
      const preferredVoice =
        voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            /david|mark|daniel|rishi|google uk english male|microsoft/i.test(v.name)
        ) ?? voices.find((v) => v.lang.startsWith('en'));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      utterance.rate = 0.98;
      utterance.pitch = 0.92;
      utterance.volume = 1;

      utterance.onstart = () => {
        setIsSpeaking(true);
        if (msgId) setSpeakingMsgId(msgId);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setSpeakingMsgId(null);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeakingMsgId(null);
      };

      synth.speak(utterance);
    },
    [voiceEnabled]
  );

  // Preload speech synthesis voices & clean up on unmount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  const buildReply = (query: string): Omit<ChatMessage, 'id' | 'sender'> => {
    const q = query.toLowerCase();

    if (q.includes('resume') || q.includes('cv') || q.includes('ats')) {
      return {
        text: `Your latest resume (${resumeAnalysis.fileName}) has an illustrative alignment score of ${resumeAnalysis.compatibilityScore}% and completeness of ${resumeAnalysis.completenessScore}%. Top gap to add: ${resumeAnalysis.missingInformation[0]}`,
        actionLabel: 'Open Resume Intelligence',
        actionRoute: '/resume',
      };
    }

    if (q.includes('interview') || q.includes('mock') || q.includes('score')) {
      const weak = activeReport.weakestResponses[0];
      return {
        text: `In your ${activeReport.careerTitle} mock interview (${activeReport.overallScore}% overall), Communication Clarity scored ${activeReport.communicationClarityScore}%. Focus next on: "${weak?.question ?? 'structured answers'}".`,
        actionLabel: 'View Interview Report',
        actionRoute: '/interview-report',
      };
    }

    if (q.includes('learn') || q.includes('roadmap') || q.includes('next') || q.includes('skill')) {
      const nextMilestone = roadmapPhases
        .flatMap((p) => p.milestones)
        .find((m) => !m.completed);
      const gap = primaryEvaluation.missingSkills[0] ?? 'MLOps & Model Deployment';
      return {
        text: `For ${primaryEvaluation.career.title}, your priority skill gap is ${gap}. Next recommended milestone on your roadmap: "${nextMilestone?.title ?? 'Deep Learning & Deployment'}".`,
        actionLabel: 'Open Learning Roadmap',
        actionRoute: '/roadmap',
      };
    }

    if (q.includes('career') || q.includes('fit') || q.includes('job') || q.includes('role')) {
      const top2 = careerEvaluations.slice(0, 2);
      return {
        text: `Based on your ${profile.skills.length} skills and ${profile.projects.length} project(s), your top illustrative match is ${top2[0].career.title} (${top2[0].suitabilityScore}%), followed by ${top2[1].career.title} (${top2[1].suitabilityScore}%).`,
        actionLabel: 'Compare in Career Explorer',
        actionRoute: '/careers',
      };
    }

    if (q.includes('what-if') || q.includes('simulat') || q.includes('switch')) {
      return {
        text: `Want to test switching targets or increasing study hours? Use the What-If Career Simulator to preview before-and-after readiness scores instantly.`,
        actionLabel: 'Launch What-If Simulator',
        actionRoute: '/simulator',
      };
    }

    return {
      text: `Sheru Bhai here! Right now your primary target is ${primaryEvaluation.career.title} (${primaryEvaluation.suitabilityScore}% illustrative fit). You can ask me about your resume, next roadmap milestone, career comparisons, or mock interview feedback.`,
      actionLabel: 'Go to Dashboard',
      actionRoute: '/dashboard',
    };
  };

  const [mentorModeLabel, setMentorModeLabel] = useState<string>('FastAPI Mentor · Voice On');

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || typing) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const nextHistory = messages.slice(-6).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    try {
      const res = await skillSightApi.chatMentor({
        message: trimmed,
        student_name: profile.fullName,
        target_role: primaryEvaluation.career.title,
        current_skills: profile.skills.map((s) => s.name),
        matched_skills: primaryEvaluation.matchedSkills,
        missing_skills: primaryEvaluation.missingSkills,
        resume_summary: resumeAnalysis.experienceSummary,
        recent_interview_summary: `${activeReport.careerTitle} (${activeReport.overallScore}% overall, Clarity ${activeReport.communicationClarityScore}%)`,
        history: nextHistory,
      });

      const modeBadge: ChatMessage['modeBadge'] =
        res.mode === 'live_llm' ? 'Live AI' : 'Backend Mentor';
      setMentorModeLabel(
        res.mode === 'live_llm' ? 'Live LLM · Voice On' : 'Backend Mentor · Voice On'
      );

      const replyId = `s-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          sender: 'sheru',
          text: res.reply,
          modeBadge,
          actionLabel: res.action_label ?? undefined,
          actionRoute: res.action_route ?? undefined,
        },
      ]);
      setTyping(false);
      speakText(res.reply, replyId);
    } catch {
      setMentorModeLabel('Offline Fallback · Voice On');
      const reply = buildReply(trimmed);
      const replyId = `s-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          sender: 'sheru',
          modeBadge: 'Offline Fallback',
          ...reply,
        },
      ]);
      setTyping(false);
      speakText(reply.text, replyId);
    }
  };

  const handleToggleOpen = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && !hasGreetedByVoiceRef.current && messages[0]) {
      hasGreetedByVoiceRef.current = true;
      speakText(messages[0].text, messages[0].id);
    } else if (!nextOpen) {
      stopSpeech();
    }
  };

  const toggleVoice = () => {
    if (voiceEnabled) {
      stopSpeech();
      setVoiceEnabled(false);
    } else {
      setVoiceEnabled(true);
    }
  };

  const resetChat = () => {
    stopSpeech();
    const freshText = `Fresh start, ${firstName}! Ask Sheru Bhai anything about your ${primaryEvaluation.career.title} journey.`;
    const freshId = `sheru-reset-${Date.now()}`;
    setMessages([
      {
        id: freshId,
        sender: 'sheru',
        text: freshText,
        actionLabel: 'Open Skill Graph',
        actionRoute: '/skill-graph',
      },
    ]);
    speakText(freshText, freshId);
  };

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="w-[calc(100vw-2.5rem)] sm:w-[390px] rounded-3xl bg-white border border-sky-200 shadow-[0_24px_60px_-15px_rgba(2,132,199,0.28)] overflow-hidden flex flex-col max-h-[540px]"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0EA5E9] px-4 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-full ring-2 overflow-hidden bg-white shrink-0 transition-all ${
                    isSpeaking ? 'ring-emerald-300 ring-4' : 'ring-white/85'
                  }`}
                >
                  <img
                    src={sheruLionAvatar}
                    alt="Sheru Bhai"
                    className="w-full h-full object-cover scale-[1.06]"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold leading-none">Sheru Bhai</h3>
                    <span className="w-2 h-2 rounded-full bg-emerald-300" />
                  </div>
                  <p className="text-[11px] text-sky-100 mt-1">
                    {isSpeaking ? 'Speaking reply…' : mentorModeLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleVoice}
                  className="p-1.5 rounded-lg text-sky-100 hover:text-white hover:bg-white/15 transition-colors"
                  title={voiceEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                  aria-label={voiceEnabled ? 'Mute voice' : 'Unmute voice'}
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={resetChat}
                  className="p-1.5 rounded-lg text-sky-100 hover:text-white hover:bg-white/15 transition-colors"
                  title="Clear chat"
                  aria-label="Reset Sheru Bhai chat"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setOpen(false);
                  }}
                  className="p-1.5 rounded-lg text-sky-100 hover:text-white hover:bg-white/15 transition-colors"
                  aria-label="Close Sheru Bhai chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F9FC] min-h-[240px]"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#0284C7] text-white rounded-br-sm'
                        : 'bg-white border border-sky-100 text-slate-800 rounded-bl-sm shadow-xs'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.sender === 'sheru' && msg.modeBadge && (
                      <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-100 text-[10px] font-mono text-[#0369A1]">
                        {msg.modeBadge}
                      </span>
                    )}
                    {msg.sender === 'sheru' && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                        {msg.actionLabel && msg.actionRoute ? (
                          <button
                            type="button"
                            onClick={() => {
                              stopSpeech();
                              navigate(msg.actionRoute!);
                              setOpen(false);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] hover:underline"
                          >
                            <span>{msg.actionLabel}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={() => speakText(msg.text, msg.id)}
                          className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border transition-colors ${
                            speakingMsgId === msg.id
                              ? 'bg-sky-50 border-[#0284C7] text-[#0284C7]'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-[#0284C7]'
                          }`}
                          title="Play voice reply"
                        >
                          <Volume2 className="w-3 h-3" />
                          {speakingMsgId === msg.id ? 'Speaking' : 'Speak'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {typing && (
                <div className="flex justify-start">
                  <div className="bg-white border border-sky-100 rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs text-slate-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#0284C7] animate-pulse" />
                    <span>Sheru Bhai is thinking…</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 pt-2.5 pb-1.5 bg-white border-t border-sky-100 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 hover:border-[#0284C7] text-[10px] font-medium text-[#0369A1] transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-3 bg-white border-t border-sky-100 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Sheru Bhai anything..."
                className="flex-1 rounded-xl bg-[#F4F9FC] border border-sky-100 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7]"
              />
              <button
                type="submit"
                disabled={!input.trim() || typing}
                className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] text-white flex items-center justify-center disabled:opacity-40 shrink-0"
                aria-label="Send message to Sheru Bhai"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Circular Floating Launcher with Realistic Suited Adult Lion */}
      <button
        type="button"
        onClick={handleToggleOpen}
        className="group flex items-center gap-2.5 focus:outline-none"
        aria-label="Open Sheru Bhai AI Chatbot"
      >
        {!open && (
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-sky-200 shadow-md text-xs font-semibold text-slate-800 group-hover:border-[#0284C7] group-hover:text-[#0284C7] transition-colors">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Ask Sheru Bhai
          </span>
        )}
        <div
          className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full p-[3px] bg-gradient-to-br from-[#0284C7] to-[#0EA5E9] shadow-[0_12px_30px_-6px_rgba(2,132,199,0.55)] group-hover:scale-105 transition-transform ${
            isSpeaking ? 'ring-4 ring-sky-300/70' : ''
          }`}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-white">
            <img
              src={sheruLionAvatar}
              alt="Sheru Bhai"
              className="w-full h-full object-cover scale-[1.06]"
            />
          </div>
          <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white" />
        </div>
      </button>
    </div>
  );
};
