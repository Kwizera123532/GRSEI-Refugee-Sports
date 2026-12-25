import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Play, RefreshCw, Image as ImageIcon, Film } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO, PROGRAMME_CATEGORIES } from '../data/defaults';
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

const CURATED_ARCHIVE_PHOTOS: GrseiMedia[] = [
  {
    id: 'curated-hero-unity',
    title: 'Youth United Through Sport and Peace in Giharo',
    description: 'Young athletes gathering at the centre of the community pitch in Giharo during peacebuilding sports outreach.',
    media_type: 'photo',
    file_path: GENERATED_IMAGES.heroPitchUnity,
    youtube_url: null,
    category: 'Sport for Development',
    published: true,
    created_at: '2025-03-01T00:00:00Z',
  },
  {
    id: 'curated-notebooks',
    title: 'Notebook & School Supply Distribution With Community Elders',
    description: 'Refugee and host-community children displaying distributed school notebooks alongside community elders.',
    media_type: 'photo',
    file_path: GENERATED_IMAGES.childrenNotebooks,
    youtube_url: null,
    category: 'Education and Leadership',
    published: true,
    created_at: '2025-02-20T00:00:00Z',
  },
  {
    id: 'curated-mentorship',
    title: 'Executive Director Kwizera Sebastien Mentoring Academy Youth',
    description: 'Community mentorship conversation with young participants at the GRSEI Academy in Giharo.',
    media_type: 'photo',
    file_path: GENERATED_IMAGES.educationLeadership,
    youtube_url: null,
    category: 'Peacebuilding and Community Action',
    published: true,
    created_at: '2025-02-12T00:00:00Z',
  },
  {
    id: 'curated-arts',
    title: 'Traditional Youth Dance & Cultural Expression',
    description: 'Young performers leading community cultural expression and celebration in Giharo.',
    media_type: 'photo',
    file_path: GENERATED_IMAGES.culturalDance,
    youtube_url: null,
    category: 'Talent Development and Creative Arts',
    published: true,
    created_at: '2025-02-05T00:00:00Z',
  },
  {
    id: 'curated-women-tailoring',
    title: 'Women-Led Tailoring & Livelihood Skills Workshop',
    description: 'Refugee and host-community women building vocational tailoring skills for household resilience.',
    media_type: 'photo',
    file_path: GENERATED_IMAGES.womensLivelihoods,
    youtube_url: null,
    category: "Women's Skills and Livelihoods",
    published: true,
    created_at: '2025-01-25T00:00:00Z',
  },
  {
    id: 'curated-youth-pitch',
    title: 'Weekly Football Coaching & Teamwork Session',
    description: 'Coaches and young players building confidence and teamwork through regular sport sessions.',
    media_type: 'photo',
    file_path: GENERATED_IMAGES.sportTraining,
    youtube_url: null,
    category: 'Sport for Development',
    published: true,
    created_at: '2025-01-18T00:00:00Z',
  },
];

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
    const base = hasOfficialAlready ? media : [OFFICIAL_VIDEO_ENTRY, ...media];
    return [...base, ...CURATED_ARCHIVE_PHOTOS];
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
          (targetCat.includes('sport') && itemCat.includes('sport')) ||
          (targetCat.includes('talent') && itemCat.includes('talent')) ||
          (targetCat.includes('education') && itemCat.includes('education')) ||
          (targetCat.includes('peacebuilding') && itemCat.includes('community')) ||
          (targetCat.includes('women') && itemCat.includes('women'));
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
        description="Browse field photographs and videos from GRSEI's community sports, creative arts, education, women's livelihoods, and peacebuilding initiatives in Burundi."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#0A2A5E] to-[#1A4A8A] text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E67E22]">
              Visual Field Archive
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              GRSEI Media Gallery
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              Field photographs, community clips, and official documentaries from Giharo, Burundi.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Official Video */}
      <section className="grsei-wash-warm border-b border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            <div className="lg:col-span-7">
              <div className="aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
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
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#27AE60]">
                Featured Documentary
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2A5E]">
                {OFFICIAL_VIDEO_ENTRY.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {OFFICIAL_VIDEO_ENTRY.description}
              </p>
              <a
                href={ORGANIZATION_INFO.officialYoutubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1A4A8A] hover:text-[#0A2A5E] underline underline-offset-4"
              >
                Watch directly on YouTube
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar + Grid */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === 'all'
                      ? 'bg-[#0A2A5E] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0A2A5E]'
                  }`}
                >
                  All Media
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter('photo')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === 'photo'
                      ? 'bg-[#0A2A5E] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0A2A5E]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Photos</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter('video')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === 'video'
                      ? 'bg-[#0A2A5E] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0A2A5E]'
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
                className="px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0A2A5E] focus:border-[#1A4A8A]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Programme Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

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
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0A2A5E] placeholder:text-slate-400 focus:border-[#1A4A8A]"
              />
            </div>
          </div>

          {mediaError && (
            <div className="p-4 rounded-xl border border-amber-200 bg-[#F8FAFC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[#0A2A5E]">
              <span>
                Unable to load additional archive entries right now ({mediaError}). Showing curated field archive.
              </span>
              <button
                type="button"
                onClick={() => void refreshMedia()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-[#0A2A5E] hover:bg-slate-50 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {mediaLoading && media.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-72 bg-slate-100 border border-slate-200 rounded-2xl" />
              ))}
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="py-16 text-center border border-slate-200 rounded-2xl bg-[#F8FAFC] space-y-3">
              <p className="font-serif text-xl font-semibold text-[#0A2A5E]">
                No matching media found
              </p>
              <p className="text-sm text-slate-600">
                Try clearing your search or switching back to all programme categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  handleCategoryChange('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0A2A5E] rounded-lg hover:bg-[#1A4A8A]"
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
                    className="grsei-card-editorial group text-left rounded-2xl overflow-hidden flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                      {kind === 'video' ? (
                        <div className="w-full h-full bg-[#0A2A5E] relative flex flex-col items-center justify-center text-white">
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
                              <Play className="w-10 h-10 text-[#E67E22] mb-2" aria-hidden="true" />
                              <span className="text-xs font-medium text-slate-200">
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
                          className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#0A2A5E]/90 border border-white/25 text-white flex items-center justify-center shadow"
                          aria-hidden="true"
                        >
                          <Play className="w-4 h-4 ml-0.5" />
                        </span>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-2">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {item.category || 'Community Media'} <span aria-hidden="true">·</span>{' '}
                          {kind === 'youtube' ? 'YouTube' : kind === 'video' ? 'Video' : 'Photo'}
                        </p>
                        <h3 className="font-serif text-lg font-semibold text-[#0A2A5E] line-clamp-2">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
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
