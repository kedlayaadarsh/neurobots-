import React from 'react';

interface BrandMarkProps {
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-[#0284C7] to-[#0EA5E9] p-[1.5px] shadow-[0_4px_14px_rgba(2,132,199,0.28)]">
        <div className="w-full h-full rounded-[6.5px] bg-white flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 text-[#0284C7]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="6" cy="18" r="2.2" />
            <circle cx="18" cy="6" r="2.2" className="text-[#0EA5E9]" stroke="currentColor" />
            <circle cx="18" cy="18" r="2" />
            <path d="M8 16.5L16.2 7.8" />
            <path d="M8.2 18H16" />
          </svg>
        </div>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="font-semibold tracking-tight text-slate-900 text-base">
            Skill<span className="text-[#0284C7]">Sight</span>
          </span>
        </div>
      )}
    </div>
  );
};
