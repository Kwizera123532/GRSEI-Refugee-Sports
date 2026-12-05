import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Pause, Play } from 'lucide-react';
import type { PartnerReference } from '../types';
import { isSafeHttpUrl } from '../lib/supabase';

interface PartnerLogoCarouselProps {
  partners: PartnerReference[];
  eyebrow?: string;
  heading?: string;
  description?: string;
}

function getPartnerMonogram(name: string): string {
  const cleaned = name.replace(/\./g, ' ').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 5).toUpperCase();
  }
  return words
    .filter((w) => !['for', 'of', 'the', 'and'].includes(w.toLowerCase()))
    .slice(0, 3)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

function getStatusLabel(partner: PartnerReference): string {
  if (partner.relationshipStatus === 'confirmed') return 'Confirmed Partner';
  if (
    partner.relationshipStatus === 'umbrella-history' ||
    partner.id === 'ref-aeoep'
  ) {
    return 'Former Umbrella Entity';
  }
  return 'Prospective Alignment';
}

export function PartnerLogoCarousel({
  partners,
  eyebrow,
  heading,
  description,
}: PartnerLogoCarouselProps) {
  const [userPaused, setUserPaused] = useState(false);
  const [touchActive, setTouchActive] = useState(false);
  const [failedLogoIds, setFailedLogoIds] = useState<Record<string, boolean>>({});
  const resumeTimerRef = useRef<number | null>(null);

  const safePartners = useMemo(() => partners.filter(Boolean), [partners]);

  // Repeat partners within each half-track when count is small so each 50% segment
  // exceeds ultrawide viewport widths with zero visible gaps or loop jumps.
  const cyclesPerHalf = useMemo(() => {
    if (safePartners.length === 0) return 1;
    if (safePartners.length <= 3) return 4;
    if (safePartners.length <= 6) return 2;
    return 1;
  }, [safePartners.length]);

  const halfCycleIndexes = useMemo(
    () => Array.from({ length: cyclesPerHalf }, (_, idx) => idx),
    [cyclesPerHalf]
  );

  // Comfortable pace scaled by total items in one half-track (~6.5s per partner card)
  const durationSeconds = Math.max(28, safePartners.length * cyclesPerHalf * 6.5);
  const isPaused = userPaused || touchActive;

  const handleTouchStart = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    setTouchActive(true);
  };

  const handleTouchEnd = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setTouchActive(false);
      resumeTimerRef.current = null;
    }, 1800);
  };

  const renderPartnerItem = (
    partner: PartnerReference,
    key: string,
    isDecorativeClone: boolean
  ) => {
    const safeLogo =
      partner.logoUrl &&
      !failedLogoIds[partner.id] &&
      (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/'))
        ? partner.logoUrl
        : null;
    const safeWebsite =
      partner.website && isSafeHttpUrl(partner.website) ? partner.website : null;
    const statusLabel = getStatusLabel(partner);

    const cardBody = (
      <>
        <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full bg-white/95 border border-white/25 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.65)] group-hover:shadow-[0_16px_34px_-6px_rgba(56,189,248,0.35)] group-hover:border-[#38BDF8] p-3 sm:p-3.5 flex items-center justify-center mx-auto transition-all duration-200 group-hover:-translate-y-1 overflow-hidden">
          {safeLogo ? (
            <img
              src={safeLogo}
              alt={isDecorativeClone ? '' : `${partner.name} official logo`}
              width={96}
              height={96}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedLogoIds((prev) =>
                  prev[partner.id] ? prev : { ...prev, [partner.id]: true }
                )
              }
              className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-[#0D1B33] border border-white/15 flex items-center justify-center px-1">
              <span className="font-serif text-sm sm:text-base font-semibold tracking-wide text-white select-none">
                {getPartnerMonogram(partner.name)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-3.5 text-center space-y-1 px-1">
          <div className="flex items-center justify-center gap-1">
            <h3 className="font-serif text-sm sm:text-base font-semibold text-white group-hover:text-[#38BDF8] transition-colors leading-snug line-clamp-1">
              {partner.name}
            </h3>
            {safeWebsite && (
              <ExternalLink
                className="w-3 h-3 text-slate-400 group-hover:text-[#38BDF8] shrink-0 transition-colors"
                aria-hidden="true"
              />
            )}
          </div>
          <p className="text-[11px] sm:text-xs font-medium text-slate-300 leading-snug line-clamp-1">
            {partner.sector}
          </p>
          <p className="text-[11px] text-slate-400 leading-snug line-clamp-1">
            {statusLabel}
          </p>
        </div>
      </>
    );

    return (
      <div
        key={key}
        className={`w-[180px] sm:w-[216px] lg:w-[244px] shrink-0 px-3 sm:px-4 ${
          isDecorativeClone ? 'grsei-partner-clone' : ''
        }`}
        aria-hidden={isDecorativeClone ? 'true' : undefined}
      >
        {safeWebsite ? (
          <a
            href={safeWebsite}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={isDecorativeClone ? -1 : undefined}
            aria-label={
              isDecorativeClone
                ? undefined
                : `${partner.name} — ${partner.sector} (${statusLabel})`
            }
            className="group block rounded-xl p-2 -m-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0072CE]"
          >
            {cardBody}
          </a>
        ) : (
          <Link
            to="/partner"
            tabIndex={isDecorativeClone ? -1 : undefined}
            aria-label={
              isDecorativeClone
                ? undefined
                : `${partner.name} — ${partner.sector} (${statusLabel}). View partnership details.`
            }
            className="group block rounded-xl p-2 -m-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0072CE]"
          >
            {cardBody}
          </Link>
        )}
      </div>
    );
  };

  return (
    <section
      className="py-16 sm:py-20 bg-[#071122] border-t border-white/10 overflow-x-clip"
      aria-labelledby="grsei-partnerships-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              {eyebrow || 'Collaboration & Alignment'}
            </p>
            <h2
              id="grsei-partnerships-heading"
              className="font-serif text-3xl sm:text-4xl font-semibold text-white tracking-tight"
            >
              {heading || 'Building Global Alliances for Refugee Youth'}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {description ||
                'GRSEI welcomes transparent, accountable partnerships with international NGOs, foundations, UN agencies, sports coalitions, and educational institutions. The networks shown below represent our institutional background and prospective sector alignment—we never claim formal endorsement without signed agreements.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setUserPaused((prev) => !prev)}
              aria-pressed={userPaused}
              aria-label={
                userPaused
                  ? 'Resume partner logo carousel animation'
                  : 'Pause partner logo carousel animation'
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-100 bg-[#0D1B33] hover:bg-[#132646] border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {userPaused ? (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{userPaused ? 'Resume Carousel' : 'Pause Carousel'}</span>
            </button>

            <Link
              to="/partner"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white border border-white/25 bg-white/5 hover:bg-[#0072CE] hover:border-[#0072CE] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Submit Partnership Inquiry</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Continuous Left-to-Right Logo Carousel Stage */}
        {safePartners.length > 0 && (
          <div
            className="grsei-partner-carousel relative overflow-hidden rounded-2xl bg-[#0B172C] border border-white/12 py-8 sm:py-10 shadow-[0_20px_50px_-15px_rgba(2,6,16,0.85)]"
            role="region"
            aria-roledescription="carousel"
            aria-label="GRSEI International Partnerships & Sector Networks"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
          >
            {/* Soft horizontal entry/exit edge fades matching container surface */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#0B172C] via-[#0B172C]/85 to-transparent z-10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#0B172C] via-[#0B172C]/85 to-transparent z-10"
              aria-hidden="true"
            />

            <div
              className="grsei-partner-track items-start"
              data-paused={isPaused ? 'true' : 'false'}
              style={
                {
                  '--grsei-marquee-duration': `${durationSeconds}s`,
                } as React.CSSProperties
              }
            >
              {/* Half 1: Primary accessible copy + optional width padding */}
              {halfCycleIndexes.map((cycleIdx) =>
                safePartners.map((partner) =>
                  renderPartnerItem(
                    partner,
                    `h1-c${cycleIdx}-${partner.id}`,
                    cycleIdx > 0
                  )
                )
              )}

              {/* Half 2: Exact mirror copy for seamless -50% -> 0% left-to-right loop */}
              {halfCycleIndexes.map((cycleIdx) =>
                safePartners.map((partner) =>
                  renderPartnerItem(
                    partner,
                    `h2-c${cycleIdx}-${partner.id}`,
                    true
                  )
                )
              )}
            </div>
          </div>
        )}

        {/* Quiet Transparency & Direct Partnership Link Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-400">
          <p>
            Shared commitment to refugee children, youth empowerment, education, sports, and humanitarian peacebuilding in Giharo, Burundi.
          </p>
          <Link
            to="/partner"
            className="inline-flex items-center gap-1.5 font-semibold text-[#38BDF8] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Explore full partner profiles &amp; transparency notes</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
