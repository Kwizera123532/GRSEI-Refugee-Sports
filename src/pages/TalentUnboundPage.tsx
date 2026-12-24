import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  HeartHandshake,
  Play,
  X,
} from 'lucide-react';
import { fetchTalentFeedFromSupabase } from '../lib/talentSupabase';
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '../lib/supabase';
import { useCms } from '../context/CmsContext';
import { DEFAULT_CMS_STATE, GENERATED_IMAGES, ORGANIZATION_INFO } from '../data/defaults';
import type { TalentPost } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { TalentUnboundHistory } from '../components/TalentUnboundHistory';
import { TalentCreatorPortal } from '../components/TalentCreatorPortal';
import { FestiveLights } from '../components/FestiveLights';

export function TalentUnboundPage() {
  const { cms } = useCms();
  const [feedPosts, setFeedPosts] = useState<TalentPost[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedFilter, setFeedFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [selectedShowcasePost, setSelectedShowcasePost] = useState<TalentPost | null>(null);

  const loadPublicFeed = useCallback(async () => {
    setFeedLoading(true);
    try {
      const supaFeed = await fetchTalentFeedFromSupabase();
      if (supaFeed && supaFeed.posts.length > 0) {
        setFeedPosts(supaFeed.posts);
        return;
      }
      const res = await fetch('/api/talent/feed');
      if (res.ok) {
        const data = await res.json();
        setFeedPosts(Array.isArray(data.posts) ? data.posts : []);
      }
    } catch {
      // Clean empty fallback
    } finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicFeed();
  }, [loadPublicFeed]);

  useEffect(() => {
    if (!selectedShowcasePost) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedShowcasePost(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedShowcasePost]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const visibleFeedPosts = useMemo(() => {
    if (feedFilter === 'all') return feedPosts;
    if (feedFilter === 'photo') return feedPosts.filter((p) => p.mediaType === 'photo');
    return feedPosts.filter((p) => p.mediaType === 'video' || p.mediaType === 'youtube');
  }, [feedPosts, feedFilter]);

  const talentConfig = cms.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;

  return (
    <>
      <SeoHead
        title="Talent Unbound Creative Showcase – Youth Storytelling & Arts | GRSEI"
        description="Discover GRSEI's creative youth showcase within our Talent Development & Creative Arts pillar, featuring Milcash, Black Comedy, and community dance and art in Giharo, Burundi."
      />

      {/* Editorial Hero with Subtle Festive Lights */}
      <section className="relative overflow-hidden grsei-wash-seasonal text-white">
        <div className="grsei-light-bokeh pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grsei-3d-stage">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FDE68A]">
                GRSEI Talent Development &amp; Creative Arts · {talentConfig.slogan}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white">
                Talent Unbound Creative Showcase
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                Celebrating music, traditional dance, visual arts, and storytelling created by refugee and host-community youth in Giharo, Burundi.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('creator-portal')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#041022] bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706] hover:brightness-105 rounded-xl transition-all cursor-pointer"
                >
                  <span>Join / Login · Post Shorts</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <Link
                  to="/our-work#talent-development-creative-arts"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] border border-[#FDE68A]/35 rounded-xl transition-colors"
                >
                  <span>Explore Our Work Pillar</span>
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

      {/* Open Creator Registration, Login, 15s-60s Shorts Dashboard & Live Team Chat */}
      <TalentCreatorPortal onFeedUpdated={() => void loadPublicFeed()} />

      {/* Editorial Creative Showcase History */}
      <TalentUnboundHistory
        config={talentConfig}
        onScrollToSection={scrollToSection}
      />

      {/* Community Media Showcase */}
      <section id="creator-showcase" className="scroll-mt-36 py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0072CE]">
                Community Creative Archive
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A2240] mt-1">
                Creative Works &amp; Performances
              </h2>
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start sm:self-auto">
              {(['all', 'photo', 'video'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setFeedFilter(filter)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer ${
                    feedFilter === filter
                      ? 'bg-[#0A2240] text-white'
                      : 'text-slate-600 hover:text-[#0A2240]'
                  }`}
                >
                  {filter === 'all' ? 'All Works' : `${filter}s`}
                </button>
              ))}
            </div>
          </div>

          {feedLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-64 rounded-2xl bg-slate-100 border border-slate-200" />
              ))}
            </div>
          ) : visibleFeedPosts.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF8F5] border border-slate-200 p-8 sm:p-10 text-center space-y-4">
              <p className="font-serif text-xl font-semibold text-[#0A2240]">
                Explore More Performances in Our Photo &amp; Video Gallery
              </p>
              <p className="text-sm text-slate-600 max-w-xl mx-auto">
                Visit the GRSEI Media Gallery to view community dance performances, football tournaments, and creative workshops.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] rounded-lg"
                >
                  <span>Open Media Gallery</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href={ORGANIZATION_INFO.globalGivingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                >
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  <span>Support Youth Talent</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleFeedPosts.map((post) => {
                const isYoutube = post.mediaType === 'youtube';
                const isVideo = post.mediaType === 'video';
                const thumbUrl = isYoutube
                  ? getYouTubeThumbnailUrl(post.youtubeUrl)
                  : post.mediaUrl;

                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setSelectedShowcasePost(post)}
                    className="grsei-card-editorial group text-left rounded-2xl overflow-hidden flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                      {isVideo ? (
                        <video
                          src={`${post.mediaUrl}#t=0.5`}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ResilientImage
                          src={thumbUrl}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          fallbackTitle={post.title}
                        />
                      )}
                      {(isYoutube || isVideo) && (
                        <span
                          className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#0A2240]/90 border border-white/25 text-white flex items-center justify-center shadow"
                          aria-hidden="true"
                        >
                          <Play className="w-4 h-4 ml-0.5" />
                        </span>
                      )}
                    </div>

                    <div className="p-5 space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                        {post.creatorName || 'Community Creative'} · {post.creatorCategory || 'Creative Arts'}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-[#0A2240] line-clamp-2">
                        {post.title}
                      </h3>
                      {post.caption && (
                        <p className="text-sm text-slate-600 line-clamp-2">{post.caption}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Showcase Viewer Modal */}
      {selectedShowcasePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#06152B]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={selectedShowcasePost.title}
          onClick={() => setSelectedShowcasePost(null)}
        >
          <div
            className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-[#F8FAFC]">
              <h3 className="font-serif text-lg font-semibold text-[#0A2240] truncate">
                {selectedShowcasePost.title}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedShowcasePost(null)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center">
              {selectedShowcasePost.mediaType === 'youtube' &&
              getYouTubeEmbedUrl(selectedShowcasePost.youtubeUrl) ? (
                <div className="w-full aspect-video">
                  <iframe
                    src={getYouTubeEmbedUrl(selectedShowcasePost.youtubeUrl)!}
                    title={selectedShowcasePost.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : selectedShowcasePost.mediaType === 'video' ? (
                <video
                  src={selectedShowcasePost.mediaUrl}
                  controls
                  playsInline
                  className="w-full max-h-[60vh] bg-black"
                />
              ) : (
                <ResilientImage
                  src={selectedShowcasePost.mediaUrl}
                  alt={selectedShowcasePost.title}
                  className="max-h-[60vh] w-auto max-w-full object-contain"
                  fallbackTitle={selectedShowcasePost.title}
                />
              )}
            </div>
            {selectedShowcasePost.caption && (
              <div className="p-6 text-sm text-slate-700 leading-relaxed overflow-y-auto">
                {selectedShowcasePost.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
