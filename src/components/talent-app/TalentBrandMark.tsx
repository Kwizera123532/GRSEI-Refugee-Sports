import React from 'react';

export function formatCompactCount(n: number): string {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function TalentEmblem({
  size = 44,
  ring = true,
  className = '',
}: {
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-full flex items-center justify-center shrink-0 select-none ${
        ring
          ? 'p-[2px] bg-gradient-to-tr from-[#EC008C] via-[#A855F7] to-[#7C3AED] shadow-[0_0_22px_rgba(236,0,140,0.45)]'
          : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <div className="w-full h-full rounded-full bg-[#09030F] flex items-center justify-center overflow-hidden">
        <svg
          viewBox="0 0 100 100"
          className="w-[74%] h-[74%]"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="tuStarGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EC008C" />
              <stop offset="55%" stopColor="#D946EF" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          {/* Rising stylized star-figure inspired by Talent Unbound emblem */}
          <path
            d="M22 76 L46 42 L18 36 L52 30 L64 14 L68 32 L86 30 L64 46 L72 78 L50 56 Z"
            fill="url(#tuStarGrad)"
          />
          <circle cx="57" cy="24" r="6" fill="#FF3BA7" />
        </svg>
      </div>
    </div>
  );
}

export function TalentWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex flex-col leading-[0.95] font-extrabold tracking-tight select-none">
      <span className={`${compact ? 'text-[14px]' : 'text-[16px]'} text-white`}>Talent</span>
      <span className={`${compact ? 'text-[13px]' : 'text-[15px]'} text-[#EC008C]`}>Unbound</span>
    </span>
  );
}
