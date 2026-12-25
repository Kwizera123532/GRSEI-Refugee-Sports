import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Search,
  Users,
  X,
} from 'lucide-react';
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
        p.audience || '',
        ...(p.outcomes || []),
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
        title="Our Work – Six Integrated Programmes in Giharo | GRSEI"
        description="Discover GRSEI's six core programmes: Sport for Development, Talent Development & Creative Arts, Digital Skills & Technology, Education & Leadership, Women's Skills & Livelihoods, and Peacebuilding & Community Action."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#0A2A5E] to-[#1A4A8A] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4 grsei-reveal">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E67E22]">
              Our Work in Giharo
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Six Integrated Pillars of Empowerment
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              Every GRSEI initiative connects immediate safety and belonging with practical skills, leadership, women’s livelihoods, and lasting peace across refugee and host communities.
            </p>
          </div>
        </div>
      </section>

      {/* Filter & Inline Search Bar */}
      <section className="bg-[#F8FAFC] border-b border-slate-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setActiveSlug('all')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSlug === 'all'
                  ? 'bg-[#0A2A5E] text-white'
                  : 'bg-white text-slate-700 border border-slate-300 hover:border-[#0A2A5E]'
              }`}
            >
              All {cms.programmes.length} Pillars
            </button>
            {cms.programmes.map((prog) => (
              <button
                key={prog.id}
                type="button"
                onClick={() => {
                  setActiveSlug(prog.slug);
                  trackProgrammePageView(
                    `/our-work#${prog.slug}`,
                    `${prog.title} | GRSEI`,
                    prog.slug
                  );
                }}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeSlug === prog.slug
                    ? 'bg-[#0A2A5E] text-white'
                    : 'bg-white text-slate-700 border border-slate-300 hover:border-[#0A2A5E]'
                }`}
              >
                {prog.title}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              placeholder="Filter programmes..."
              aria-label="Filter GRSEI programmes"
              className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1A1A2E] placeholder:text-slate-400 focus:border-[#0A2A5E]"
            />
            {globalSearchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0A2A5E]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Programme Pillars */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          {visibleProgrammes.length === 0 ? (
            <div className="py-16 text-center border border-slate-200 rounded-2xl bg-[#F8FAFC] space-y-3">
              <p className="font-serif text-xl font-semibold text-[#0A2A5E]">
                No programmes matched your search
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveSlug('all');
                  clearSearch();
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0A2A5E] rounded-lg hover:bg-[#1A4A8A]"
              >
                Show All Programmes
              </button>
            </div>
          ) : (
            visibleProgrammes.map((prog, index) => {
              const isEven = index % 2 === 0;
              const pillarIdx = cms.programmes.findIndex((p) => p.id === prog.id) + 1;
              return (
                <article
                  key={prog.id}
                  id={prog.slug}
                  className="scroll-mt-36 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pb-16 border-b border-slate-200 last:border-b-0 last:pb-0"
                >
                  <div className={`lg:col-span-5 space-y-4 ${isEven ? '' : 'lg:order-2'}`}>
                    <div className="space-y-2">
                      <div className="aspect-[16/11] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
                        <ResilientImage
                          src={prog.image}
                          alt={prog.imageCaption || prog.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={prog.title}
                        />
                      </div>
                      <p className="text-xs font-serif italic text-slate-500">
                        {prog.imageCaption}
                      </p>
                    </div>

                    {prog.secondaryImage && (
                      <div className="space-y-2">
                        <div className="aspect-[16/11] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
                          <ResilientImage
                            src={prog.secondaryImage}
                            alt={prog.secondaryImageCaption || prog.title}
                            className="w-full h-full object-cover"
                            fallbackTitle={prog.title}
                          />
                        </div>
                        {prog.secondaryImageCaption && (
                          <p className="text-xs font-serif italic text-slate-500">
                            {prog.secondaryImageCaption}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className={`lg:col-span-7 space-y-6 ${isEven ? '' : 'lg:order-1'}`}>
                    <div className="space-y-3">
                      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#E67E22]">
                        Pillar {String(pillarIdx).padStart(2, '0')}
                      </p>
                      <h2 className="font-serif text-3xl font-semibold text-[#0A2A5E]">
                        {prog.title}
                      </h2>
                      <p className="text-base text-slate-600 leading-relaxed max-w-prose">
                        {prog.description}
                      </p>
                    </div>

                    {prog.audience && (
                      <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-start gap-3">
                        <Users className="w-4 h-4 text-[#27AE60] mt-0.5 shrink-0" aria-hidden="true" />
                        <p className="text-sm text-slate-700">
                          <strong className="text-[#0A2A5E]">Who Benefits:</strong> {prog.audience}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#0A2A5E]">
                          Objectives
                        </h3>
                        <ul className="space-y-2.5 text-sm text-slate-600">
                          {prog.objectives.map((obj) => (
                            <li key={obj} className="flex items-start gap-2">
                              <CheckCircle2
                                className="w-4 h-4 text-[#27AE60] mt-0.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#E67E22]">
                          Core Activities
                        </h3>
                        <ul className="space-y-2.5 text-sm text-slate-600">
                          {prog.activities.map((act) => (
                            <li key={act} className="flex items-start gap-2">
                              <span
                                className="font-mono text-xs text-[#E67E22] mt-0.5 shrink-0"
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

                    {prog.outcomes && prog.outcomes.length > 0 && (
                      <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-2.5">
                        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#27AE60]">
                          Intended Outcomes
                        </h3>
                        <ul className="grid grid-cols-1 gap-2 text-sm text-slate-700">
                          {prog.outcomes.map((out) => (
                            <li key={out} className="flex items-start gap-2">
                              <span className="text-[#27AE60] font-semibold" aria-hidden="true">·</span>
                              <span>{out}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <a
                        href={ORGANIZATION_INFO.globalGivingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackDonationCheckoutInitiated(cms.googleAds, {
                            source: `our_work_${prog.slug}`,
                          })
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg transition-colors"
                      >
                        <span>Support This Work</span>
                        <ExternalLink className="w-4 h-4 text-amber-200" aria-hidden="true" />
                      </a>
                      <Link
                        to="/news"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2A5E] hover:text-[#27AE60] transition-colors"
                      >
                        <span>Read Related Stories</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </>
  );
}
