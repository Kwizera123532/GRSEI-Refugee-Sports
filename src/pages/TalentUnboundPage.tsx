import React, { useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { DEFAULT_CMS_STATE, GENERATED_IMAGES } from '../data/defaults';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { TalentUnboundHistory } from '../components/TalentUnboundHistory';
import { TalentSocialApp } from '../components/TalentSocialApp';
import { FestiveLights } from '../components/FestiveLights';
import { PWAInstallButton } from '../components/PWAInstallButton';

export function TalentUnboundPage() {
  const { cms } = useCms();
  const isNativeApp = Capacitor.isNativePlatform();

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const talentConfig = cms.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;

  return (
    <>
      <SeoHead
        title="Talent Unbound Creative Showcase – Youth Storytelling & Arts | GRSEI"
        description="Discover GRSEI's creative youth showcase within our Talent Development & Creative Arts pillar, featuring Milcash, Black Comedy, and community dance and art in Giharo, Burundi."
      />

      {!isNativeApp && <>
      {/* Editorial Hero with Subtle Festive Lights */}
      <section className="relative overflow-hidden grsei-wash-seasonal text-white">
        <div
          className="grsei-light-bokeh pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grsei-3d-stage">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/talent-unbound-icon.png"
                  alt="Talent Unbound app icon"
                  className="w-14 h-14 rounded-2xl shadow-lg border border-amber-300/40 shrink-0"
                />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FDE68A]">
                  GRSEI Talent Development &amp; Creative Arts · {talentConfig.slogan}
                </p>
              </div>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white">
                Talent Unbound
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                Music, dance, comedy, visual arts, LIVE streams, artist sounds, and creator rewards built for youth in Giharo and beyond.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('creator-portal')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#041022] bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706] hover:brightness-105 rounded-xl transition-all cursor-pointer"
                >
                  <span>Explore Creators &amp; Feed</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <PWAInstallButton variant="primary" />
                <Link
                  to="/our-work#talent-development-creative-arts"
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] border border-[#FDE68A]/35 rounded-xl transition-colors"
                >
                  <span>Our Work Pillar</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grsei-3d-media rounded-2xl overflow-hidden border border-white/15 aspect-[4/3]">
                <ResilientImage
                  src={GENERATED_IMAGES.creativeArts}
                  alt="Youth traditional dance and creative expression in Giharo"
                  className="w-full h-full object-cover"
                  fallbackTitle="Youth Creative Arts"
                />
              </div>
            </div>
          </div>
        </div>
        <FestiveLights variant="section" className="relative z-10 pb-1" />
      </section>

      </>}
      {/* Native Android launches directly into the social application; the public website keeps its editorial showcase. */}
      <TalentSocialApp />

      {/* Editorial Creative Showcase History */}
      {!isNativeApp && <TalentUnboundHistory
        config={talentConfig}
        onScrollToSection={scrollToSection}
      />}
    </>
  );
}
