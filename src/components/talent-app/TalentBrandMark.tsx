import React from 'react';

export const TALENT_OFFICIAL_ICON_URL = '/talent-unbound-icon.png';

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
      className={`rounded-2xl flex items-center justify-center shrink-0 select-none overflow-hidden ${
        ring
          ? 'p-[2px] bg-gradient-to-tr from-[#EC008C] via-[#A855F7] to-[#7C3AED] shadow-[0_0_24px_rgba(236,0,140,0.48)]'
          : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={TALENT_OFFICIAL_ICON_URL}
        alt="Talent Unbound Official Logo"
        className="w-full h-full object-cover rounded-[inherit]"
        loading="eager"
        decoding="async"
      />
    </div>
  );
}

export function TalentWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <TalentEmblem size={compact ? 26 : 30} ring={false} className="rounded-lg shadow-[0_0_14px_rgba(236,0,140,0.45)]" />
      <span className="inline-flex flex-col leading-[0.95] font-extrabold tracking-tight">
        <span className={`${compact ? 'text-[13px]' : 'text-[15px]'} text-white`}>Talent</span>
        <span className={`${compact ? 'text-[12px]' : 'text-[14px]'} text-[#EC008C]`}>Unbound</span>
      </span>
    </span>
  );
}
