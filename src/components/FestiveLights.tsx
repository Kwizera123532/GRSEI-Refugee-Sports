import React from 'react';

interface FestiveLightsProps {
  variant?: 'header' | 'section' | 'footer';
  className?: string;
}

const BULB_PALETTE = [
  { color: '#FDE68A', glow: 'rgba(253, 230, 138, 0.85)' }, // warm champagne
  { color: '#F59E0B', glow: 'rgba(245, 158, 11, 0.8)' },   // warm gold
  { color: '#4ADE80', glow: 'rgba(74, 222, 128, 0.75)' },  // festive emerald
  { color: '#FFFFFF', glow: 'rgba(255, 255, 255, 0.85)' }, // soft crystal
  { color: '#FB7185', glow: 'rgba(251, 113, 133, 0.7)' },  // refined ruby rose
];

export function FestiveLights({ variant = 'header', className = '' }: FestiveLightsProps) {
  const count = variant === 'header' ? 28 : 22;
  const wireColor = variant === 'section' ? 'rgba(253, 230, 138, 0.25)' : 'rgba(253, 230, 138, 0.35)';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none relative w-full overflow-hidden ${
        variant === 'header' ? 'h-3 bg-gradient-to-r from-[#041022] via-[#0A2240] to-[#041022]' : 'h-3.5'
      } ${className}`}
    >
      {/* Delicate light wire */}
      <div
        className="absolute inset-x-0 top-1 h-px"
        style={{ background: wireColor }}
      />
      {/* Evenly spaced warm micro-lights */}
      <div className="relative flex items-start justify-around w-full h-full px-2">
        {Array.from({ length: count }).map((_, idx) => {
          const bulb = BULB_PALETTE[idx % BULB_PALETTE.length];
          const delay = ((idx * 0.37) % 3.2).toFixed(2);
          const duration = (2.6 + (idx % 4) * 0.55).toFixed(2);
          return (
            <span
              key={idx}
              className="grsei-light-bulb inline-block rounded-full mt-[2px] shrink-0"
              style={{
                width: variant === 'header' ? '5px' : '6px',
                height: variant === 'header' ? '5px' : '6px',
                backgroundColor: bulb.color,
                boxShadow: `0 0 8px 2px ${bulb.glow}`,
                animationDelay: `${delay}s`,
                animationDuration: `${duration}s`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
