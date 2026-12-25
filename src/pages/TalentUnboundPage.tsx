import React from 'react';
import { SeoHead } from '../components/SeoHead';
import { TalentSocialApp } from '../components/TalentSocialApp';

export function TalentUnboundPage() {
  return (
    <>
      <SeoHead
        title="Talent Unbound – Official Creator App | GRSEI"
        description="Open Talent Unbound: short videos, creator profiles, LIVE rooms, artist sounds, monetization, messaging, and settings in a full-screen mobile app experience."
      />
      <div className="h-[100dvh] w-full bg-[#030106] flex items-center justify-center overflow-hidden relative">
        {/* Subtle ambient magenta/purple halo behind desktop app viewport */}
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(124,58,237,0.22)_0%,rgba(236,0,140,0.12)_32%,transparent_65%)]"
        />
        <div className="relative z-10 w-full h-full md:max-w-[440px] md:h-[100dvh] md:border-x md:border-white/10 md:shadow-[0_0_90px_rgba(124,58,237,0.28)] bg-[#06020A]">
          <TalentSocialApp />
        </div>
      </div>
    </>
  );
}
