import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Image as ImageIcon, X, ExternalLink } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import {
  trackDonationCheckoutInitiated,
  trackProgrammePageView,
} from '../lib/googleAds';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function ProgrammesPage() {
  const { cms, globalSearchQuery, setGlobalSearchQuery } = useCms();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSlug, setActiveSlug] = useState<string>('all');

  useEffect(() => {
    const paramQ = searchParams.get('q');
    if (paramQ !== null && paramQ !== globalSearchQuery) {
      setGlobalSearchQuery(paramQ);
    }
  }, [searchParams, globalSearchQuery, setGlobalSearchQuery]);

  const visibleProgrammes = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    return cms.programmes.filter((p) => {
      if (activeSlug !== 'all' && p.slug !== activeSlug) return false;
      if (!q) return true;
      const hay = [
        p.title,
        p.shortSummary,
        p.description,
        ...p.objectives,
        ...p.activities,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [cms.programmes, activeSlug, globalSearchQuery]);

  const clearSearch = () => {
    setGlobalSearchQuery('');
    if (searchParams.has('q')) {
      searchParams.delete('q');
      setSearchParams(searchParams, { replace: true });
    }
  };

  return (
    <>
      <SeoHead
        title="Our Programmes – Sports, Creative Arts, Digital Skills & Peacebuilding"
        description="Explore GRSEI's six community programmes in Giharo, Burundi: Sport for Development, Creative Arts, Digital Skills, Education & Leadership, Women's Livelihoods, and Peacebuilding."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#040914] via-[#071429] to-[#0D2140] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Programmatic Pillars
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Our Programmes
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              Every initiative at GRSEI connects immediate youth engagement with long-term personal growth, women&apos;s self-reliance, and community peacebuilding.
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="bg-[#071122] border-b border-white/10 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            <button
              type="button"
              onClick={() => setActiveSlug('all')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSlug === 'all'
                  ? 'bg-[#0072CE] text-white shadow-sm'
                  : 'bg-[#0D1B33] text-slate-300 border border-white/12 hover:border-[#38BDF8]/60 hover:text-white'
              }`}
            >
              All {cms.programmes.length} Programmes
            </button>
            {cms.programmes.map((prog) => (
              <button
                key={prog.id}
                type="button"
                onClick={() => {
                  setActiveSlug(prog.slug);
                  trackProgrammePageView(
                    `/programmes#${prog.slug}`,
                    `${prog.title} | GRSEI Programmes`,
                    prog.slug
                  );
                }}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeSlug === prog.slug
                    ? 'bg-[#0072CE] text-white shadow-sm'
                    : 'bg-[#0D1B33] text-slate-300 border border-white/12 hover:border-[#38BDF8]/60 hover:text-white'
                }`}
              >
                {prog.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Programme Detailed Sections */}
      <section className="py-16 sm:py-20 bg-[#050B14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {globalSearchQuery.trim() && (
            <div className="p-4 rounded-xl bg-[#0B172C] border border-white/12 flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="text-slate-300">
                Showing <strong className="text-white">{visibleProgrammes.length}</strong>{' '}
                {visibleProgrammes.length === 1 ? 'programme' : 'programmes'} matching{' '}
                <strong className="text-[#38BDF8]">&ldquo;{globalSearchQuery}&rdquo;</strong>
              </p>
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#132646] border border-white/15 rounded-lg hover:bg-[#19325C]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Search</span>
              </button>
            </div>
          )}

          {visibleProgrammes.length === 0 ? (
            <div className="py-16 text-center border border-white/12 rounded-xl bg-[#0B172C] space-y-3">
              <p className="font-serif text-xl font-semibold text-white">
                No programmes matched your search
              </p>
              <p className="text-sm text-slate-300">
                Try searching for football, music, digital, women, leadership, or peacebuilding.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveSlug('all');
                  clearSearch();
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0072CE] rounded-lg hover:bg-[#005CA8]"
              >
                Show All Programmes
              </button>
            </div>
          ) : (
            <div className="space-y-20">
              {visibleProgrammes.map((prog, index) => {
            const isEven = index % 2 === 0;
            return (
              <article
                key={prog.id}
                id={prog.slug}
                className="scroll-mt-32 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pb-16 border-b border-white/10 last:border-b-0 last:pb-0"
              >
                <div className={`lg:col-span-5 space-y-4 ${isEven ? '' : 'lg:order-2'}`}>
                  <div className="space-y-2">
                    <div className="aspect-[4/3] rounded-xl overflow-hidden border border-white/15 bg-[#081224] shadow-xl">
                      <ResilientImage
                        src={prog.image}
                        alt={prog.imageCaption || prog.title}
                        className="w-full h-full object-cover"
                        fallbackTitle={prog.title}
                      />
                    </div>
                    <p className="text-xs text-slate-400 italic">
                      {prog.imageCaption}
                    </p>
                  </div>

                  {prog.secondaryImage && (
                    <div className="space-y-2">
                      <div className="aspect-[4/3] rounded-xl overflow-hidden border border-white/15 bg-[#081224] shadow-xl">
                        <ResilientImage
                          src={prog.secondaryImage}
                          alt={prog.secondaryImageCaption || prog.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={prog.title}
                        />
                      </div>
                      {prog.secondaryImageCaption && (
                        <p className="text-xs text-slate-400 italic">
                          {prog.secondaryImageCaption}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className={`lg:col-span-7 space-y-6 ${isEven ? '' : 'lg:order-1'}`}>
                  <div className="space-y-3">
                    <p className="font-mono text-xs text-[#F59E0B]">
                      Programme {String(cms.programmes.findIndex((p) => p.id === prog.id) + 1).padStart(2, '0')}
                    </p>
                    <h2 className="font-serif text-3xl font-semibold text-white">
                      {prog.title}
                    </h2>
                    <p className="text-base text-slate-300 leading-relaxed">
                      {prog.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                    <div className="grsei-card-3d rounded-xl p-5 space-y-3">
                      <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                        Core Objectives
                      </h3>
                      <ul className="space-y-2.5 text-sm text-slate-200">
                        {prog.objectives.map((obj) => (
                          <li key={obj} className="flex items-start gap-2">
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="grsei-card-3d rounded-xl p-5 space-y-3">
                      <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                        Key Activities
                      </h3>
                      <ul className="space-y-2.5 text-sm text-slate-200">
                        {prog.activities.map((act) => (
                          <li key={act} className="flex items-start gap-2">
                            <span
                              className="font-mono text-xs text-[#F59E0B] mt-0.5 shrink-0"
                              aria-hidden="true"
                            >
                              —
                            </span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    {prog.slug === 'talent-development-creative-arts' && (
                      <Link
                        to="/talent-unbound#content-creators"
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
                      >
                        <span>Explore Talent Unbound &amp; Creators</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    )}
                    <Link
                      to={`/gallery?category=${encodeURIComponent(prog.title)}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white border border-white/25 bg-white/5 hover:border-[#38BDF8] hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <ImageIcon className="w-4 h-4" aria-hidden="true" />
                      <span>Browse Related Media</span>
                    </Link>
                    <a
                      href={ORGANIZATION_INFO.globalGivingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackDonationCheckoutInitiated(cms.googleAds, {
                          source: `programme_${prog.slug}`,
                        })
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                    >
                      <span>Support This Work (Donate)</span>
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
