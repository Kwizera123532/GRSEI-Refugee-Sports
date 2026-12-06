import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ArrowRight, BookOpen, Image as ImageIcon, FileText, ExternalLink, Sparkles } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import { extractYouTubeId, normalizeMediaType } from '../lib/supabase';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import type { GrseiMedia } from '../types';

const NAV_ITEMS = [
  { label: 'About', to: '/about' },
  { label: 'Programmes', to: '/programmes' },
  { label: 'Impact', to: '/impact' },
  { label: 'News', to: '/news' },
  { label: 'Talent Unbound', to: '/talent-unbound' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Partner', to: '/partner' },
  { label: 'Contact', to: '/contact' },
];

const OFFICIAL_VIDEO_SEARCH_ENTRY: GrseiMedia = {
  id: 'official-grsei-youtube-video',
  title: 'GRSEI Official Feature: Empowering Young Lives Through Sports & Community',
  description:
    'Official GRSEI documentary video showcasing community sports, youth talent, and solidarity in Giharo, Burundi.',
  media_type: 'youtube',
  file_path: null,
  youtube_url: ORGANIZATION_INFO.officialYoutubeUrl,
  category: 'Sport for Development',
  published: true,
  created_at: '2025-01-01T00:00:00Z',
};

export function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { cms, media, globalSearchQuery, setGlobalSearchQuery } = useCms();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  // Close search results dropdown on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) {
      return { programmes: [], gallery: [], impact: [], talent: [], total: 0 };
    }

    const programmes = cms.programmes.filter((p) => {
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

    const officialId = extractYouTubeId(ORGANIZATION_INFO.officialYoutubeUrl);
    const hasOfficial = media.some((m) => extractYouTubeId(m.youtube_url) === officialId);
    const allMedia = hasOfficial ? media : [OFFICIAL_VIDEO_SEARCH_ENTRY, ...media];

    const gallery = allMedia.filter((m) => {
      const hay = `${m.title} ${m.description || ''} ${m.category || ''} ${m.media_type}`.toLowerCase();
      return hay.includes(q);
    });

    const storyMatches = cms.stories
      .filter((s) => s.published)
      .filter((s) =>
        `${s.title} ${s.category} ${s.summary} ${s.content}`.toLowerCase().includes(q)
      )
      .map((s) => ({
        id: s.id,
        title: s.title,
        meta: `${s.category} · ${s.date}`,
        snippet: s.summary,
      }));

    const reportMatches = cms.reports
      .filter((r) => `${r.title} ${r.period} ${r.summary}`.toLowerCase().includes(q))
      .map((r) => ({
        id: r.id,
        title: r.title,
        meta: `${r.period} · Report`,
        snippet: r.summary,
      }));

    const impact = [...storyMatches, ...reportMatches];

    const tu = cms.talentUnbound;
    const creatorMatches = (tu?.creatorStories || [])
      .filter((c) => c.isPioneer || c.featured !== false)
      .filter((c) =>
        `${c.name} ${c.storyLabel} ${c.programme} ${c.achievementSummary} ${c.reportedMilestoneValue} ${c.highlights.join(' ')}`
          .toLowerCase()
          .includes(q)
      )
      .map((c) => ({
        id: c.id,
        title: `${c.name} – ${c.storyLabel}`,
        meta: `${c.isPioneer ? 'Pioneering Creator' : 'Featured Creator'} · ${c.reportedMilestoneValue}`,
        hash: 'content-creators',
      }));

    const talentTopics = [
      {
        id: 'tu-about',
        title: 'About Talent Unbound – How Our Journey Began',
        meta: tu?.slogan || 'TALENT HAS NO BORDERS.',
        keywords: `${tu?.slogan || ''} ${tu?.aboutHeading || ''} ${(tu?.aboutStoryParagraphs || []).join(' ')} talent unbound grsei burundi`,
        hash: 'about-talent-unbound',
      },
      {
        id: 'tu-activities',
        title: 'Talent Competitions, Events & Question of the Moments',
        meta: 'Talent Unbound Programme Activities',
        keywords: 'content creators talent competitions talent unbound events question of the moments football mental health confidence',
        hash: 'talent-activities',
      },
    ]
      .filter((t) => `${t.title} ${t.meta} ${t.keywords}`.toLowerCase().includes(q))
      .map(({ id, title, meta, hash }) => ({ id, title, meta, hash }));

    const talent = [...creatorMatches, ...talentTopics];

    return {
      programmes,
      gallery,
      impact,
      talent,
      total: programmes.length + gallery.length + impact.length + talent.length,
    };
  }, [globalSearchQuery, cms, media]);

  const handleNavigateFiltered = (
    targetPath: '/programmes' | '/gallery' | '/impact' | '/news' | '/talent-unbound',
    hash?: string
  ) => {
    const q = globalSearchQuery.trim();
    const querySuffix = q && targetPath !== '/talent-unbound' ? `?q=${encodeURIComponent(q)}` : '';
    const hashSuffix = hash ? `#${hash}` : '';
    setDropdownOpen(false);
    setMobileOpen(false);
    navigate(`${targetPath}${querySuffix}${hashSuffix}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearchQuery.trim();
    if (!q) return;

    if (
      pathname === '/programmes' ||
      pathname === '/gallery' ||
      pathname === '/impact' ||
      pathname === '/news'
    ) {
      setDropdownOpen(false);
      setMobileOpen(false);
      return;
    }

    if (searchResults.talent.length > 0 && searchResults.programmes.length === 0) {
      handleNavigateFiltered('/talent-unbound', searchResults.talent[0].hash);
    } else if (searchResults.programmes.length > 0) {
      handleNavigateFiltered('/programmes');
    } else if (searchResults.gallery.length > 0) {
      handleNavigateFiltered('/gallery');
    } else if (searchResults.talent.length > 0) {
      handleNavigateFiltered('/talent-unbound', searchResults.talent[0].hash);
    } else {
      handleNavigateFiltered('/news');
    }
  };

  const showResultsPanel = dropdownOpen && globalSearchQuery.trim().length > 0;

  return (
    <header className="sticky top-0 z-40 bg-[#060E1C]/95 backdrop-blur-md border-b border-white/10 shadow-[0_8px_30px_rgba(2,6,16,0.55)]">
      <div
        className="h-1 w-full bg-gradient-to-r from-[#0A3161] via-[#0072CE] via-[#15803D] to-[#F59E0B]"
        aria-hidden="true"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 xl:gap-5">
        {/* Zone 1: Single-line Brand Lockup */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          aria-label="GRSEI Home"
        >
          <span className="inline-flex items-center justify-center rounded-lg bg-white/95 p-1 shadow-sm shrink-0">
            <img
              src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
              alt="GRSEI Official Logo"
              className="h-8 w-8 object-contain"
            />
          </span>
          <span className="font-serif text-2xl font-bold tracking-tight text-white">
            GRSEI
          </span>
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          className="hidden lg:flex items-center gap-3 xl:gap-5 text-sm font-medium text-slate-300"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                  active
                    ? 'text-white border-[#38BDF8] font-semibold'
                    : 'border-transparent hover:text-white hover:border-white/30'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Real-Time Search Bar + Primary Donate CTA + Mobile Drawer Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Desktop Search Bar & Real-Time Results Dropdown */}
          <div ref={searchContainerRef} className="relative hidden md:block">
            <form onSubmit={handleSearchSubmit} role="search" aria-label="Site content search">
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={globalSearchQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setGlobalSearchQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Search programmes, news, media..."
                  aria-label="Search across Programmes, News, Gallery, and Impact"
                  className="w-36 lg:w-36 xl:w-48 pl-9 pr-8 py-1.5 text-sm bg-[#0D1B33] border border-white/15 rounded-lg text-slate-100 placeholder:text-slate-400 focus:bg-[#112340] focus:border-[#38BDF8] transition-colors"
                />
                {globalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearchQuery('');
                      setDropdownOpen(false);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 p-1 text-slate-400 hover:text-white rounded"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </form>

            {/* Real-Time Cross-Page Results Dropdown */}
            {showResultsPanel && (
              <div
                className="absolute right-0 mt-2 w-[360px] sm:w-[420px] max-h-[75vh] overflow-y-auto bg-[#0B172C] border border-white/15 rounded-xl shadow-2xl p-4 space-y-4 z-50"
                role="region"
                aria-label="Real-time search results"
              >
                <div className="flex items-center justify-between text-xs text-slate-400 pb-2 border-b border-white/10">
                  <span>
                    {searchResults.total} {searchResults.total === 1 ? 'result' : 'results'} across Programmes, Talent Unbound, Gallery &amp; Impact
                  </span>
                  {(pathname === '/programmes' || pathname === '/gallery' || pathname === '/impact') && (
                    <span className="font-medium text-emerald-400">Filtering page live</span>
                  )}
                </div>

                {searchResults.total === 0 ? (
                  <p className="text-sm text-slate-300 py-4 text-center">
                    No matching items found for &ldquo;{globalSearchQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {/* Programmes Group */}
                    {searchResults.programmes.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-200">
                            <BookOpen className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                            <span>Programmes ({searchResults.programmes.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigateFiltered('/programmes')}
                            className="text-xs font-medium text-emerald-400 hover:underline"
                          >
                            Filter Programmes
                          </button>
                        </div>
                        <div className="divide-y divide-white/10">
                          {searchResults.programmes.slice(0, 3).map((prog) => (
                            <button
                              key={prog.id}
                              type="button"
                              onClick={() => handleNavigateFiltered('/programmes', prog.slug)}
                              className="w-full text-left py-2 px-2 rounded-lg hover:bg-white/5 transition-colors flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate">
                                  {prog.title}
                                </p>
                                <p className="text-xs text-slate-400 line-clamp-1">
                                  {prog.shortSummary}
                                </p>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 mt-1 shrink-0" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Gallery Group */}
                    {searchResults.gallery.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-white/10 first:border-t-0 first:pt-0">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-200">
                            <ImageIcon className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                            <span>Gallery ({searchResults.gallery.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigateFiltered('/gallery')}
                            className="text-xs font-medium text-emerald-400 hover:underline"
                          >
                            Filter Gallery
                          </button>
                        </div>
                        <div className="divide-y divide-white/10">
                          {searchResults.gallery.slice(0, 3).map((item) => {
                            const kind = normalizeMediaType(item);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleNavigateFiltered('/gallery')}
                                className="w-full text-left py-2 px-2 rounded-lg hover:bg-white/5 transition-colors flex items-start justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-white truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-xs text-slate-400 truncate">
                                    {item.category || 'Media'} · {kind}
                                  </p>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 text-slate-400 mt-1 shrink-0" aria-hidden="true" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Impact & News Group */}
                    {searchResults.impact.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-white/10 first:border-t-0 first:pt-0">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-200">
                            <FileText className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                            <span>News &amp; Impact ({searchResults.impact.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigateFiltered('/news')}
                            className="text-xs font-medium text-emerald-400 hover:underline"
                          >
                            Filter News
                          </button>
                        </div>
                        <div className="divide-y divide-white/10">
                          {searchResults.impact.slice(0, 3).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => handleNavigateFiltered('/news')}
                              className="w-full text-left py-2 px-2 rounded-lg hover:bg-white/5 transition-colors flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate">
                                  {entry.title}
                                </p>
                                <p className="text-xs text-slate-400 truncate">
                                  {entry.meta}
                                </p>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 mt-1 shrink-0" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Talent Unbound Creators & Programme Group */}
                    {searchResults.talent.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-white/10 first:border-t-0 first:pt-0">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-200">
                            <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                            <span>Talent Unbound ({searchResults.talent.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigateFiltered('/talent-unbound', 'content-creators')}
                            className="text-xs font-medium text-emerald-400 hover:underline"
                          >
                            View Creators
                          </button>
                        </div>
                        <div className="divide-y divide-white/10">
                          {searchResults.talent.slice(0, 4).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => handleNavigateFiltered('/talent-unbound', entry.hash)}
                              className="w-full text-left py-2 px-2 rounded-lg hover:bg-white/5 transition-colors flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate">
                                  {entry.title}
                                </p>
                                <p className="text-xs text-slate-400 truncate">
                                  {entry.meta}
                                </p>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 mt-1 shrink-0" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <a
            href={ORGANIZATION_INFO.globalGivingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackDonationCheckoutInitiated(cms.googleAds, { source: 'header_desktop' })
            }
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg shadow-[0_6px_18px_-4px_rgba(21,128,61,0.6)] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <span>Donate Now</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation & Search Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="lg:hidden bg-[#071225] border-t border-white/10 px-4 sm:px-6 py-5 space-y-3 shadow-2xl max-h-[82vh] overflow-y-auto"
          aria-label="Mobile navigation"
        >
          {/* Mobile Search Bar */}
          <form onSubmit={handleSearchSubmit} role="search" className="space-y-2">
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                placeholder="Search Programmes, Gallery, News..."
                aria-label="Mobile search across Programmes, Gallery, and News"
                className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#0D1B33] border border-white/15 rounded-lg text-slate-100 placeholder:text-slate-400 focus:border-[#38BDF8]"
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
                  aria-label="Clear mobile search"
                  className="absolute right-2.5 p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {globalSearchQuery.trim().length > 0 && (
              <div className="p-3 rounded-lg bg-[#0D1B33] border border-white/10 space-y-2 text-xs">
                <p className="font-medium text-slate-300">
                  {searchResults.total} matching items:
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateFiltered('/programmes')}
                    className="px-2.5 py-1.5 bg-[#122444] border border-white/15 rounded-md font-medium text-slate-100"
                  >
                    Programmes ({searchResults.programmes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateFiltered('/gallery')}
                    className="px-2.5 py-1.5 bg-[#122444] border border-white/15 rounded-md font-medium text-slate-100"
                  >
                    Gallery ({searchResults.gallery.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateFiltered('/news')}
                    className="px-2.5 py-1.5 bg-[#122444] border border-white/15 rounded-md font-medium text-slate-100"
                  >
                    News &amp; Impact ({searchResults.impact.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateFiltered('/talent-unbound', 'content-creators')}
                    className="px-2.5 py-1.5 bg-[#122444] border border-white/15 rounded-md font-medium text-slate-100"
                  >
                    Talent Unbound ({searchResults.talent.length})
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="space-y-1">
            <Link
              to="/"
              className={`block px-3 py-2.5 rounded-lg text-base font-medium ${
                pathname === '/' ? 'bg-white/10 text-white font-semibold' : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              Home
            </Link>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`block px-3 py-2.5 rounded-lg text-base font-medium ${
                  pathname === item.to
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 mt-3 border-t border-white/10 flex flex-col gap-2">
            <a
              href={ORGANIZATION_INFO.globalGivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setMobileOpen(false);
                trackDonationCheckoutInitiated(cms.googleAds, { source: 'header_mobile' });
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
            >
              <span>Donate Now</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
            <Link
              to="/admin"
              className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white border border-white/15 rounded-lg"
            >
              Administrator Sign In
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
