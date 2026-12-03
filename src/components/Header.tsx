import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ArrowRight, BookOpen, Image as ImageIcon, FileText, ExternalLink } from 'lucide-react';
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
      return { programmes: [], gallery: [], impact: [], total: 0 };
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

    return {
      programmes,
      gallery,
      impact,
      total: programmes.length + gallery.length + impact.length,
    };
  }, [globalSearchQuery, cms, media]);

  const handleNavigateFiltered = (targetPath: '/programmes' | '/gallery' | '/impact' | '/news', hash?: string) => {
    const q = globalSearchQuery.trim();
    const querySuffix = q ? `?q=${encodeURIComponent(q)}` : '';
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

    if (searchResults.programmes.length > 0) {
      handleNavigateFiltered('/programmes');
    } else if (searchResults.gallery.length > 0) {
      handleNavigateFiltered('/gallery');
    } else {
      handleNavigateFiltered('/news');
    }
  };

  const showResultsPanel = dropdownOpen && globalSearchQuery.trim().length > 0;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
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
          <img
            src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
            alt="GRSEI Official Logo"
            className="h-10 w-10 object-contain shrink-0"
          />
          <span className="font-serif text-2xl font-bold tracking-tight text-[#0A3161]">
            GRSEI
          </span>
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          className="hidden lg:flex items-center gap-3 xl:gap-5 text-sm font-medium text-slate-600"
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
                    ? 'text-[#0A3161] border-[#0072CE] font-semibold'
                    : 'border-transparent hover:text-[#0A3161] hover:border-slate-300'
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
                  className="w-36 lg:w-36 xl:w-48 pl-9 pr-8 py-1.5 text-sm bg-[#F6F9FC] border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0072CE] transition-colors"
                />
                {globalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearchQuery('');
                      setDropdownOpen(false);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 p-1 text-slate-400 hover:text-slate-700 rounded"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </form>

            {/* Real-Time Cross-Page Results Dropdown */}
            {showResultsPanel && (
              <div
                className="absolute right-0 mt-2 w-[360px] sm:w-[420px] max-h-[75vh] overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl p-4 space-y-4 z-50"
                role="region"
                aria-label="Real-time search results"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                  <span>
                    {searchResults.total} {searchResults.total === 1 ? 'result' : 'results'} across Programmes, Gallery &amp; Impact
                  </span>
                  {(pathname === '/programmes' || pathname === '/gallery' || pathname === '/impact') && (
                    <span className="font-medium text-[#15803D]">Filtering page live</span>
                  )}
                </div>

                {searchResults.total === 0 ? (
                  <p className="text-sm text-slate-600 py-4 text-center">
                    No matching items found for &ldquo;{globalSearchQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {/* Programmes Group */}
                    {searchResults.programmes.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A3161]">
                            <BookOpen className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                            <span>Programmes ({searchResults.programmes.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigateFiltered('/programmes')}
                            className="text-xs font-medium text-[#15803D] hover:underline"
                          >
                            Filter Programmes
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {searchResults.programmes.slice(0, 3).map((prog) => (
                            <button
                              key={prog.id}
                              type="button"
                              onClick={() => handleNavigateFiltered('/programmes', prog.slug)}
                              className="w-full text-left py-2 px-2 rounded-lg hover:bg-[#F6F9FC] transition-colors flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#0A3161] truncate">
                                  {prog.title}
                                </p>
                                <p className="text-xs text-slate-600 line-clamp-1">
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
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 first:border-t-0 first:pt-0">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A3161]">
                            <ImageIcon className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                            <span>Gallery ({searchResults.gallery.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigateFiltered('/gallery')}
                            className="text-xs font-medium text-[#15803D] hover:underline"
                          >
                            Filter Gallery
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {searchResults.gallery.slice(0, 3).map((item) => {
                            const kind = normalizeMediaType(item);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleNavigateFiltered('/gallery')}
                                className="w-full text-left py-2 px-2 rounded-lg hover:bg-[#F6F9FC] transition-colors flex items-start justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#0A3161] truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-xs text-slate-500 truncate">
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
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 first:border-t-0 first:pt-0">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A3161]">
                            <FileText className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                            <span>News &amp; Impact ({searchResults.impact.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigateFiltered('/news')}
                            className="text-xs font-medium text-[#15803D] hover:underline"
                          >
                            Filter News
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {searchResults.impact.slice(0, 3).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => handleNavigateFiltered('/news')}
                              className="w-full text-left py-2 px-2 rounded-lg hover:bg-[#F6F9FC] transition-colors flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#0A3161] truncate">
                                  {entry.title}
                                </p>
                                <p className="text-xs text-slate-500 truncate">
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
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <span>Donate Now</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0A3161] hover:bg-slate-100 transition-colors"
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
          className="lg:hidden bg-white border-t border-slate-200 px-4 sm:px-6 py-5 space-y-3 shadow-lg max-h-[82vh] overflow-y-auto"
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
                className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#F6F9FC] border border-slate-300 rounded-lg text-slate-900"
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
                  aria-label="Clear mobile search"
                  className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {globalSearchQuery.trim().length > 0 && (
              <div className="p-3 rounded-lg bg-[#F6F9FC] border border-slate-200 space-y-2 text-xs">
                <p className="font-medium text-slate-600">
                  {searchResults.total} matching items:
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateFiltered('/programmes')}
                    className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-medium text-[#0A3161]"
                  >
                    Programmes ({searchResults.programmes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateFiltered('/gallery')}
                    className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-medium text-[#0A3161]"
                  >
                    Gallery ({searchResults.gallery.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateFiltered('/news')}
                    className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-medium text-[#0A3161]"
                  >
                    News &amp; Impact ({searchResults.impact.length})
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="space-y-1">
            <Link
              to="/"
              className={`block px-3 py-2.5 rounded-lg text-base font-medium ${
                pathname === '/' ? 'bg-[#F6F9FC] text-[#0A3161] font-semibold' : 'text-slate-700 hover:bg-slate-50'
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
                    ? 'bg-[#F6F9FC] text-[#0A3161] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 mt-3 border-t border-slate-200 flex flex-col gap-2">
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
              className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-[#0A3161] border border-slate-200 rounded-lg"
            >
              Administrator Sign In
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
