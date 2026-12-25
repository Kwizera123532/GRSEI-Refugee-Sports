import React from 'react';

interface FestiveLightsProps {
  variant?: 'header' | 'section' | 'footer';
  className?: string;
}

/**
 * Replaced blinking bulb decorations with a clean, subtle institutional accent bar
 * matching the official GRSEI profile theme (#0A2A5E / #E67E22 / #27AE60).
 */
export function FestiveLights({ variant = 'header', className = '' }: FestiveLightsProps) {
  if (variant === 'header') {
    return (
      <div
        aria-hidden="true"
        className={`h-1 w-full bg-gradient-to-r from-[#0A2A5E] via-[#E67E22] to-[#27AE60] ${className}`}
      />
    );
  }
  return null;
}
