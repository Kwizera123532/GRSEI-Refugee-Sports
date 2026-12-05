import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Play, RefreshCw, Image as ImageIcon, Film } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO, PROGRAMME_CATEGORIES } from '../data/defaults';
import {
  extractYouTubeId,
  getMediaPublicUrl,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  normalizeMediaType,
} from '../lib/supabase';
import type { GrseiMedia } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { MediaModal } from '../components/MediaModal';
import { SeoHead } from '../components/SeoHead';

const OFFICIAL_VIDEO_ENTRY: GrseiMedia = {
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

export function GalleryPage() {
  const { media, mediaLoading, mediaError, refreshMedia, globalSearchQuery, setGlobalSearchQuery } = useCms();
  const [searchParams, setSearchParams] = useSearchParams();

  const [typeFilter, setTypeFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(
    searchParams.get('category') || 'All'
  );
  const [selectedMedia, setSelectedMedia] = useState<GrseiMedia | null>(null);

  const searchQuery = globalSearchQuery;
  const setSearchQuery = (val: string) => {
    setGlobalSearchQuery(val);
    if (!val.trim() && searchParams.has('q')) {
      searchParams.delete('q');
      setSearchParams(searchParams, { replace: true });
    }
  };

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) {
      setCategoryFilter(paramCat);
    }
    const paramQ = searchParams.get('q');
    if (paramQ !== null && paramQ !== globalSearchQuery) {
      setGlobalSearchQuery(paramQ);
    }
  }, [searchParams, globalSearchQuery, setGlobalSearchQuery]);

  const combinedMedia = useMemo(() => {
    const officialId = extractYouTubeId(ORGANIZATION_INFO.officialYoutubeUrl);
    const hasOfficialAlready = media.some(
      (item) => extractYouTubeId(item.youtube_url) === officialId
    );
    return hasOfficialAlready ? media : [OFFICIAL_VIDEO_ENTRY, ...media];
  }, [media]);

  const categories = useMemo(() => {
    const dynamicCats = combinedMedia
      .map((m) => m.category)
      .filter((c): c is string => Boolean(c && c.trim()));
    return ['All', ...Array.from(new Set([...PROGRAMME_CATEGORIES, ...dynamicCats]))];
  }, [combinedMedia]);

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedMedia.filter((item) => {
      const kind = normalizeMediaType(item);
      if (typeFilter === 'photo' && kind !== 'photo') return false;
      if (typeFilter === 'video' && kind !== 'video' && kind !== 'youtube') return false;

      if (categoryFilter !== 'All') {
        const itemCat = (item.category || '').toLowerCase();
        const targetCat = categoryFilter.toLowerCase();
        const matchesDirect = itemCat === targetCat;
        const matchesAlias =
          (targetCat.includes('sport') && itemCat === 'sports') ||
          (targetCat.includes('talent') && itemCat === 'talent development') ||
          (targetCat.includes('education') && itemCat === 'education') ||
          (targetCat.includes('peacebuilding') && itemCat === 'community');
        if (!matchesDirect && !matchesAlias) {
          return false;
        }
      }

      if (q) {
        const haystack = `${item.title} ${item.description || ''} ${item.category || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [combinedMedia, typeFilter, categoryFilter, searchQuery]);

  const handleCategoryChange = (cat: string) => {
    setCategoryFilter(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const officialEmbed = getYouTubeEmbedUrl(ORGANIZATION_INFO.officialYoutubeUrl);

  return (
    <>
      <SeoHead
        title="Media Gallery – Photos & Videos | GRSEI"
        description="Browse published photos and YouTube videos from GRSEI's community sports, creative arts, digital skills, and peacebuilding initiatives in Burundi."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#040914] via-[#071429] to-[#0D2140] text-white py-16 sm:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Visual Archive
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              GRSEI Media Gallery
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              Published photographs, field clips, and official videos showcasing community activities across Giharo, Burundi.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Official Video */}
      <section className="bg-[#071122] border-b border-white/10 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center grsei-card-3d rounded-2xl p-6 sm:p-8">
            <div className="lg:col-span-7">
              <div className="aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
                {officialEmbed && (
                  <iframe
                    src={officialEmbed}
                    title={OFFICIAL_VIDEO_ENTRY.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
              </div>
            </div>
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Featured Official Video
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                {OFFICIAL_VIDEO_ENTRY.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {OFFICIAL_VIDEO_ENTRY.description}
              </p>
              <a
                href={ORGANIZATION_INFO.officialYoutubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:text-white underline underline-offset-4"
              >
                Watch directly on YouTube
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="py-12 sm:py-16 bg-[#050B14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/10">
            {/* Media Type Segmented Filter */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center p-1 bg-[#0B172C] border border-white/12 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    typeFilter === 'all'
                      ? 'bg-[#0072CE] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  All Media
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter('photo')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    typeFilter === 'photo'
                      ? 'bg-[#0072CE] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Photos</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter('video')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    typeFilter === 'video'
                      ? 'bg-[#0072CE] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Videos</span>
                </button>
              </div>

              <select
                aria-label="Filter gallery by programme category"
                value={categoryFilter}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="px-3.5 py-2.5 text-sm bg-[#0D1B33] border border-white/15 rounded-lg text-slate-100 focus:border-[#38BDF8]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Programme Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, description, or topic..."
                aria-label="Search media gallery"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#0D1B33] border border-white/15 rounded-lg text-slate-100 placeholder:text-slate-400 focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {/* Connection Error Banner (if Supabase query returns an error) */}
          {mediaError && (
            <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-950/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-amber-200">
              <span>
                Unable to load additional archive entries right now ({mediaError}). Showing featured official media.
              </span>
              <button
                type="button"
                onClick={() => void refreshMedia()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0D1B33] border border-amber-400/40 rounded-lg text-xs font-semibold text-amber-200 hover:bg-amber-900/40 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Media Grid */}
          {mediaLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-72 bg-[#0D1B33] border border-white/10 rounded-xl" />
              ))}
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="py-16 text-center border border-white/12 rounded-xl bg-[#0B172C] space-y-3">
              <p className="font-serif text-xl font-semibold text-white">
                No matching media found
              </p>
              <p className="text-sm text-slate-300">
                Try clearing your search or switching back to all programme categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  handleCategoryChange('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0072CE] rounded-lg hover:bg-[#005CA8]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMedia.map((item) => {
                const kind = normalizeMediaType(item);
                const thumbUrl =
                  kind === 'youtube'
                    ? getYouTubeThumbnailUrl(item.youtube_url)
                    : getMediaPublicUrl(item.file_path);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedMedia(item)}
                    className="grsei-card-3d group text-left rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="relative aspect-[4/3] w-full bg-[#081224] overflow-hidden">
                      {kind === 'video' ? (
                        <div className="w-full h-full bg-[#061326] relative flex flex-col items-center justify-center text-white">
                          {thumbUrl ? (
                            <video
                              src={`${thumbUrl}#t=0.5`}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <>
                              <Play className="w-10 h-10 text-[#F59E0B] mb-2" aria-hidden="true" />
                              <span className="text-xs font-medium text-slate-300">
                                Uploaded Video Clip
                              </span>
                            </>
                          )}
                        </div>
                      ) : (
                        <ResilientImage
                          src={thumbUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          fallbackTitle={item.title}
                        />
                      )}

                      {(kind === 'youtube' || kind === 'video') && (
                        <span
                          className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#040914]/90 border border-white/25 text-white flex items-center justify-center shadow"
                          aria-hidden="true"
                        >
                          <Play className="w-4 h-4 ml-0.5" />
                        </span>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-2">
                      <div className="space-y-1.5">
                        <p className="text-xs text-slate-400">
                          {item.category || 'Community Media'} <span aria-hidden="true">·</span>{' '}
                          {kind === 'youtube' ? 'YouTube' : kind === 'video' ? 'Video' : 'Photo'}
                        </p>
                        <h3 className="font-serif text-lg font-semibold text-white line-clamp-2">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="text-sm text-slate-300 line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <MediaModal item={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </>
  );
}
