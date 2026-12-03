import React from 'react';
import { Bot } from 'lucide-react';

export type InterviewLiveStatus =
  | 'Listening'
  | 'Thinking'
  | 'Speaking'
  | 'Recording'
  | 'Paused'
  | 'Ready';

interface AiInterviewerAvatarProps {
  status: InterviewLiveStatus;
  engineLabel: string;
}

export const AiInterviewerAvatar: React.FC<AiInterviewerAvatarProps> = ({
  status,
  engineLabel,
}) => {
  const isSpeaking = status === 'Speaking';
  const isListening = status === 'Listening' || status === 'Recording';
  const isThinking = status === 'Thinking';

  return (
    <div className="relative w-full h-full min-h-[260px] rounded-2xl bg-gradient-to-br from-[#F0F9FF] via-[#FFFFFF] to-[#E0F2FE] border border-sky-200 flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Top Status & Transparency Label */}
      <div className="absolute top-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-sky-200 text-[11px] font-semibold text-[#0369A1]">
          <Bot className="w-3.5 h-3.5 text-[#0284C7]" />
          Animated AI Interviewer · {engineLabel}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${
            isSpeaking
              ? 'bg-sky-100 border-[#0284C7] text-[#0369A1]'
              : isListening
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
              : isThinking
              ? 'bg-amber-50 border-amber-300 text-amber-700'
              : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isSpeaking
                ? 'bg-[#0284C7] animate-ping'
                : isListening
                ? 'bg-emerald-500 animate-pulse'
                : isThinking
                ? 'bg-amber-500 animate-pulse'
                : 'bg-slate-400'
            }`}
          />
          {status}
        </span>
      </div>

      {/* Animated SVG Interviewer Bust */}
      <div className="relative mt-4 flex items-center justify-center">
        <div
          className={`absolute w-36 h-36 rounded-full transition-all duration-300 ${
            isSpeaking
              ? 'bg-[#0EA5E9]/20 scale-110'
              : isListening
              ? 'bg-emerald-400/15 scale-105'
              : 'bg-sky-200/20 scale-100'
          }`}
        />

        <svg
          viewBox="0 0 140 140"
          className="relative w-32 h-32 drop-shadow-sm"
          aria-label="Animated AI Interviewer Avatar"
        >
          <circle cx="70" cy="70" r="64" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          {/* Shoulders / Suit */}
          <path
            d="M28 124C34 102 50 96 70 96C90 96 106 102 112 124"
            fill="#0369A1"
          />
          <path d="M62 96L70 116L78 96Z" fill="#E0F2FE" />
          {/* Neck */}
          <rect x="62" y="83" width="16" height="16" rx="6" fill="#BAE6FD" />
          {/* Head */}
          <rect
            x="43"
            y="34"
            width="54"
            height="54"
            rx="24"
            fill="#F8FBFD"
            stroke="#0284C7"
            strokeWidth="2.2"
          />
          {/* Eyes */}
          <circle cx="58" cy="57" r="3.5" fill="#0F172A" />
          <circle cx="82" cy="57" r="3.5" fill="#0F172A" />
          <circle cx="59.2" cy="55.8" r="1.1" fill="#FFFFFF" />
          <circle cx="83.2" cy="55.8" r="1.1" fill="#FFFFFF" />
          {/* Animated Mouth */}
          {isSpeaking ? (
            <ellipse cx="70" cy="73" rx="8" ry="4.5" fill="#0284C7">
              <animate
                attributeName="ry"
                values="2;5.5;2.5;5;2"
                dur="0.45s"
                repeatCount="indefinite"
              />
            </ellipse>
          ) : (
            <path
              d="M61 72C64 76 76 76 79 72"
              stroke="#0284C7"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </svg>
      </div>

      {/* Audio Waveform Bars */}
      <div className="mt-4 flex items-end gap-1.5 h-6">
        {[12, 22, 16, 26, 18, 24, 14].map((baseH, idx) => (
          <div
            key={idx}
            style={{
              height: isSpeaking
                ? `${baseH}px`
                : isListening
                ? `${Math.max(6, Math.round(baseH * 0.65))}px`
                : '5px',
              animationDelay: `${idx * 90}ms`,
            }}
            className={`w-1.5 rounded-full transition-all duration-200 ${
              isSpeaking
                ? 'bg-[#0284C7] animate-pulse'
                : isListening
                ? 'bg-emerald-500 animate-pulse'
                : 'bg-sky-200'
            }`}
          />
        ))}
      </div>

      <p className="mt-2 text-[11px] text-slate-500 text-center">
        {isSpeaking
          ? 'Speaking question aloud via browser text-to-speech…'
          : isListening
          ? 'Listening to your microphone answer…'
          : isThinking
          ? 'Analyzing response & selecting next adaptive question…'
          : 'Ready'}
      </p>
    </div>
  );
};
