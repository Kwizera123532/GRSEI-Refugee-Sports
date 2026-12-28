import React, { useCallback, useEffect, useState } from 'react';
import { SeoHead } from '../components/SeoHead';
import { TalentSocialApp } from '../components/TalentSocialApp';
import { TalentSplashScreen } from '../components/talent-app/TalentSplashScreen';

export function TalentUnboundPage() {
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('tu_splash_seen') !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevTheme = meta?.getAttribute('content') || '#36213E';
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlScheme = html.style.colorScheme;
    const prevHtmlBg = html.style.backgroundColor;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevHtmlHeight = html.style.height;
    const prevBodyBg = body.style.backgroundColor;
    const prevBodyColor = body.style.color;
    const prevBodyOverflow = body.style.overflow;
    const prevOverscroll = body.style.overscrollBehavior;
    const prevBodyHeight = body.style.height;

    meta?.setAttribute('content', '#06020A');
    html.style.colorScheme = 'dark';
    html.style.backgroundColor = '#06020A';
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    html.style.height = '100dvh';
    body.style.backgroundColor = '#06020A';
    body.style.color = '#FFFFFF';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    body.style.height = '100dvh';

    return () => {
      meta?.setAttribute('content', prevTheme);
      html.style.colorScheme = prevHtmlScheme;
      html.style.backgroundColor = prevHtmlBg;
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      html.style.height = prevHtmlHeight;
      body.style.backgroundColor = prevBodyBg;
      body.style.color = prevBodyColor;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevOverscroll;
      body.style.height = prevBodyHeight;
    };
  }, []);

  const handleSplashDone = useCallback(() => {
    try {
      window.sessionStorage.setItem('tu_splash_seen', '1');
    } catch {
      // ignore storage errors
    }
    setShowSplash(false);
  }, []);

  return (
    <>
      <SeoHead
        title="Talent Unbound – Official Creator App | GRSEI"
        description="Open Talent Unbound: short videos, creator profiles, LIVE rooms, artist sounds, monetization, messaging, and settings in a full-screen mobile app experience."
      />

      {showSplash && <TalentSplashScreen onDone={handleSplashDone} />}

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
