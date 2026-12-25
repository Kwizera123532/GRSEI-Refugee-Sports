import React, { useEffect, useState } from 'react';
import { TalentEmblem } from './TalentBrandMark';

interface TalentSplashScreenProps {
  onDone: () => void;
}

function getNetworkAdaptiveDurationMs(): number {
  try {
    const nav = navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean };
    };
    const conn = nav.connection;
    if (!conn) return 1250;
    if (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') {
      return 900;
    }
    if (conn.effectiveType === '3g') {
      return 1200;
    }
    return 1450;
  } catch {
    return 1250;
  }
}

export function TalentSplashScreen({ onDone }: TalentSplashScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const totalMs = getNetworkAdaptiveDurationMs();
    const fadeTimer = window.setTimeout(() => setFading(true), Math.max(550, totalMs - 320));
    const doneTimer = window.setTimeout(() => onDone(), totalMs);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      role="presentation"
      onClick={() => {
        setFading(true);
        window.setTimeout(onDone, 180);
      }}
      className={`fixed inset-0 z-[100] bg-[#06020A] flex flex-col justify-between overflow-hidden transition-opacity duration-300 cursor-pointer ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Female Dance Crew Artwork with Magenta/Purple Lights */}
      <img
        src="/talent-unbound-splash.jpg"
        alt="Talent Unbound dance crew"
        loading="eager"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Gradient Scrim matching App Colors (#06020A / #7C3AED / #EC008C) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#06020A]/75 via-[#2E0B52]/30 to-[#06020A]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_75%,rgba(236,0,140,0.22)_0%,transparent_58%)]"
      />

      {/* Top Emblem + Wordmark */}
      <div
        className="relative z-10 flex items-center justify-center gap-2.5 px-6"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 28px)' }}
      >
        <TalentEmblem size={42} />
        <span className="text-2xl font-extrabold tracking-tight">
          <span className="text-white">Talent </span>
          <span className="text-[#EC008C]">Unbound</span>
        </span>
      </div>

      {/* Bottom Branding: DESIGNED BY GRSEI */}
      <div
        className="relative z-10 px-6 text-center space-y-3"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 34px)' }}
      >
        <div className="mx-auto w-28 h-1 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-full bg-gradient-to-r from-[#7C3AED] via-[#EC008C] to-[#FF2E93] animate-pulse" />
        </div>
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-purple-100/80">
            Worldwide Creator Stage
          </p>
          <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-white drop-shadow">
            DESIGNED BY <span className="text-[#EC008C]">GRSEI</span>
          </p>
        </div>
      </div>
    </div>
  );
}
