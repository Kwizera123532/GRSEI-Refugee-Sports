import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calendar, Newspaper, Search, User, X, ExternalLink } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { isSafeHttpUrl } from '../lib/supabase';
import { ORGANIZATION_INFO } from '../data/defaults';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import type { StoryItem } from '../types';
import { SeoHead } from '../components/SeoHead';

export function NewsPage() {
  const { cms, globalSearchQuery, setGlobalSearchQuery } = useCms();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activePost, setActivePost] = useState<StoryItem | null>(null);

  const publishedPosts = useMemo(
    () => cms.stories.filter((s) => s.published),
    [cms.stories]
  );

  // Support deep link ?post=<id> or ?q=<query>
  useEffect(() => {
    const postId = searchParams.get('post');
    if (postId) {
      const found = publishedPosts.find((p) => p.id === postId);
      if (found) setActivePost(found);
    }
    const paramQ = searchParams.get('q');
    if (paramQ !== null && paramQ !== globalSearchQuery) {
      setGlobalSearchQuery(paramQ);
    }
  }, [searchParams, publishedPosts, globalSearchQuery, setGlobalSearchQuery]);

  const categories = useMemo(() => {
    const cats = publishedPosts
      .map((p) => p.category)
      .filter((c): c is string => Boolean(c && c.trim()));
    return ['All', ...Array.from(new Set(cats))];
  }, [publishedPosts]);

  const filteredPosts = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    return publishedPosts.filter((post) => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return `${post.title} ${post.category} ${post.summary} ${post.content} ${post.author || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [publishedPosts, selectedCategory, globalSearchQuery]);

  const featuredPost = filteredPosts[0] || null;
  const remainingPosts = filteredPosts.slice(1);

  const openArticle = (post: StoryItem) => {
    setActivePost(post);
    searchParams.set('post', post.id);
    setSearchParams(searchParams, { replace: true });
  };

  const closeArticle = () => {
    setActivePost(null);
    if (searchParams.has('post')) {
      searchParams.delete('post');
      setSearchParams(searchParams, { replace: true });
    }
  };

  useEffect(() => {
    if (!activePost) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePost(null);
        if (searchParams.has('post')) {
          searchParams.delete('post');
          setSearchParams(searchParams, { replace: true });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePost, searchParams, setSearchParams]);

  const resolveSafeImage = (img?: string) => {
    if (!img) return null;
    return isSafeHttpUrl(img) || img.startsWith('/') ? img : null;
  };

  return (
    <>
      <SeoHead
        title="Latest News & Field Blog – Stories from Giharo, Burundi | GRSEI"
        description="Read the latest news, youth sports highlights, community announcements, and field stories from GRSEI in Giharo, Burundi."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#062044] via-[#0A3161] to-[#005CA8] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              GRSEI Newsroom &amp; Field Blog
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
              Latest News &amp; Community Updates
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              Stories from the pitch, programme announcements, partnership milestones, and voices of resilience from Giharo, Burundi.
            </p>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="bg-[#F6F9FC] border-b border-slate-200 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#0A3161] text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-[#0072CE]'
                }`}
              >
                {cat === 'All' ? 'All News' : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              placeholder="Search news & blog posts..."
              aria-label="Search news and blog posts"
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#0072CE]"
            />
          </div>
        </div>
      </section>

      {/* Main Blog / News Feed */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {filteredPosts.length === 0 ? (
            <div className="py-16 text-center border border-slate-200 rounded-2xl bg-[#F6F9FC] space-y-3">
              <Newspaper className="w-8 h-8 text-[#0072CE] mx-auto" aria-hidden="true" />
              <p className="font-serif text-xl font-semibold text-[#0A3161]">
                No news articles matched your filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setGlobalSearchQuery('');
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg"
              >
                Show All News Posts
              </button>
            </div>
          ) : (
            <>
              {/* Featured Latest Post */}
              {featuredPost && (
                <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#F6F9FC] border border-slate-200 rounded-2xl overflow-hidden">
                  {resolveSafeImage(featuredPost.image) ? (
                    <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto lg:h-full bg-slate-100 overflow-hidden">
                      <img
                        src={resolveSafeImage(featuredPost.image)!}
                        alt={featuredPost.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="lg:col-span-5 bg-gradient-to-br from-[#0A3161] to-[#0072CE] text-white p-10 flex flex-col justify-between min-h-[260px]">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                        Featured Story
                      </p>
                      <img
                        src={ORGANIZATION_INFO.logoUrl}
                        alt="GRSEI Official Logo"
                        className="w-20 h-20 object-contain bg-white rounded-xl p-2 my-6"
                      />
                      <p className="text-xs text-slate-200">
                        {ORGANIZATION_INFO.fullName}
                      </p>
                    </div>
                  )}

                  <div
                    className={`${
                      resolveSafeImage(featuredPost.image) ? 'lg:col-span-6' : 'lg:col-span-7'
                    } p-6 sm:p-10 space-y-4`}
                  >
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="font-semibold text-[#0072CE] uppercase tracking-wider">
                        {featuredPost.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                        {featuredPost.date}
                      </span>
                      {featuredPost.author && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                            {featuredPost.author}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A3161] leading-snug">
                      {featuredPost.title}
                    </h2>

                    <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                      {featuredPost.summary}
                    </p>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => openArticle(featuredPost)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0061B0] hover:bg-[#004E8F] rounded-lg transition-colors"
                      >
                        <span>Read Full Article</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              )}

              {/* Remaining Articles Grid */}
              {remainingPosts.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {remainingPosts.map((post) => {
                    const safeImg = resolveSafeImage(post.image);
                    return (
                      <article
                        key={post.id}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#0072CE]/50 transition-colors"
                      >
                        <div>
                          {safeImg && (
                            <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                              <img
                                src={safeImg}
                                alt={post.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </div>
                          )}
                          <div className="p-6 space-y-3">
                            <p className="text-xs text-slate-500">
                              <span className="font-semibold text-[#0072CE]">{post.category}</span>{' '}
                              <span aria-hidden="true">·</span> {post.date}
                            </p>
                            <h3 className="font-serif text-xl font-semibold text-[#0A3161] leading-snug">
                              {post.title}
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                              {post.summary}
                            </p>
                          </div>
                        </div>

                        <div className="px-6 pb-6 pt-2">
                          <button
                            type="button"
                            onClick={() => openArticle(post)}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
                          >
                            <span>Read full story</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Full Article Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#062044]/85 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-modal-title"
          onClick={closeArticle}
        >
          <article
            className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            {resolveSafeImage(activePost.image) && (
              <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden">
                <img
                  src={resolveSafeImage(activePost.image)!}
                  alt={activePost.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-10 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                    {activePost.category} · {activePost.date}
                    {activePost.author ? ` · By ${activePost.author}` : ''}
                  </p>
                  <h2
                    id="news-modal-title"
                    className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A3161]"
                  >
                    {activePost.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeArticle}
                  aria-label="Close article"
                  className="p-2 text-slate-500 hover:text-[#0A3161] rounded-lg hover:bg-slate-100 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-base font-medium text-slate-800 leading-relaxed">
                {activePost.summary}
              </p>

              <div className="pt-2 border-t border-slate-200 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {activePost.content}
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={ORGANIZATION_INFO.globalGivingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'news_modal' })
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                >
                  <span>Support Our Youth Programmes (Donate)</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={closeArticle}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
