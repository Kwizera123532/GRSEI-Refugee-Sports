import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, Download, ArrowRight, Play, ShieldCheck, X } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import {
  getMediaPublicUrl,
  getYouTubeThumbnailUrl,
  isSafeHttpUrl,
  normalizeMediaType,
} from '../lib/supabase';
import type { GrseiMedia } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { MediaModal } from '../components/MediaModal';
import { SeoHead } from '../components/SeoHead';

export function ImpactPage() {
  const { cms, media, mediaLoading, globalSearchQuery, setGlobalSearchQuery } = useCms();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedMedia, setSelectedMedia] = useState<GrseiMedia | null>(null);

  useEffect(() => {
    const paramQ = searchParams.get('q');
    if (paramQ !== null && paramQ !== globalSearchQuery) {
      setGlobalSearchQuery(paramQ);
    }
  }, [searchParams, globalSearchQuery, setGlobalSearchQuery]);

  const q = globalSearchQuery.trim().toLowerCase();

  const publishedStories = useMemo(() => {
    const base = cms.stories.filter((s) => s.published);
    if (!q) return base;
    return base.filter((s) =>
      `${s.title} ${s.category} ${s.summary} ${s.content}`.toLowerCase().includes(q)
    );
  }, [cms.stories, q]);

  const filteredMedia = useMemo(() => {
    if (!q) return media;
    return media.filter((m) =>
      `${m.title} ${m.description || ''} ${m.category || ''}`.toLowerCase().includes(q)
    );
  }, [media, q]);

  const filteredReports = useMemo(() => {
    if (!q) return cms.reports;
    return cms.reports.filter((r) =>
      `${r.title} ${r.period} ${r.summary}`.toLowerCase().includes(q)
    );
  }, [cms.reports, q]);

  const clearSearch = () => {
    setGlobalSearchQuery('');
    if (searchParams.has('q')) {
      searchParams.delete('q');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleDownloadBrief = () => {
    const briefContent = [
      'GRSEI – GIHARO REFUGEE SPORTS & ENTERTAINMENT INITIATIVE',
      '=========================================================',
      `Registration Number: ${ORGANIZATION_INFO.registrationNumber}`,
      `Founder: ${ORGANIZATION_INFO.founder}`,
      `Location: ${ORGANIZATION_INFO.location}`,
      `Website: ${ORGANIZATION_INFO.domain}`,
      `Email: ${ORGANIZATION_INFO.generalEmail}`,
      `WhatsApp: ${ORGANIZATION_INFO.whatsappDisplay}`,
      '',
      'MISSION',
      ORGANIZATION_INFO.mission,
      '',
      'CORE PROGRAMMES',
      ...cms.programmes.map((p, idx) => `${idx + 1}. ${p.title}: ${p.shortSummary}`),
      '',
      'TRANSPARENCY & REPORTING COMMITMENT',
      'GRSEI publishes only verified field documentation and audited beneficiary metrics.',
      'Annual activity reports are archived upon completion of each community monitoring cycle.',
    ].join('\n');

    const blob = new Blob([briefContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'GRSEI-Organizational-Profile-2025.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <SeoHead
        title="Our Impact – Community Stories, Photo Stories & Reports"
        description="Read verified community updates, youth stories, field photo documentation, and transparency reports from GRSEI in Giharo, Burundi."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#062044] via-[#0A3161] to-[#114686] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Accountability &amp; Field Documentation
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
              Our Impact
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              We believe trust is built through honesty. GRSEI shares documented community stories, published field photography, and transparent governance updates—without ever inflating or inventing numbers.
            </p>
          </div>
        </div>
      </section>

      {/* Integrity & Measurement Standard */}
      <section className="bg-[#F6F9FC] border-b border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-3xl">
            <ShieldCheck className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-sm text-slate-700 leading-relaxed">
              <strong className="text-[#0A3161]">Verified Reporting Policy:</strong> All quantitative attendance and outcome figures are compiled exclusively through field attendance logs and partner monitoring cycles before publication.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to="/transparency"
              className="text-sm font-semibold text-[#15803D] hover:underline whitespace-nowrap"
            >
              Safeguarding &amp; Transparency
            </Link>
            <Link
              to="/partner"
              className="text-sm font-semibold text-[#0A3161] hover:text-[#0072CE] whitespace-nowrap"
            >
              Request M&amp;E Partnership Brief
            </Link>
          </div>
        </div>
      </section>

      {/* Active Search Filter Banner */}
      {q && (
        <section className="bg-white pt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="text-slate-700">
                Filtering Impact stories, photo stories, and reports for{' '}
                <strong className="text-[#0A3161]">&ldquo;{globalSearchQuery}&rdquo;</strong>{' '}
                ({publishedStories.length + filteredMedia.length + filteredReports.length} matches)
              </p>
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A3161] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Search</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Community Stories & Project Activities */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                Community Stories &amp; Updates
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A3161]">
                Project Activities &amp; Youth Perspectives
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3161] hover:text-[#0072CE] whitespace-nowrap"
            >
              <span>Open full News &amp; Blog</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {publishedStories.length === 0 ? (
            <p className="text-sm text-slate-600 py-4">
              No community stories matched &ldquo;{globalSearchQuery}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {publishedStories.map((story) => {
                const safeCover =
                  story.image && (isSafeHttpUrl(story.image) || story.image.startsWith('/'))
                    ? story.image
                    : null;

                return (
                  <article
                    key={story.id}
                    className="border border-slate-200 rounded-xl overflow-hidden bg-[#F6F9FC] flex flex-col justify-between"
                  >
                    <div>
                      {safeCover && (
                        <div className="aspect-[16/9] overflow-hidden bg-slate-100">
                          <ResilientImage
                            src={safeCover}
                            alt={story.title}
                            className="w-full h-full object-cover"
                            fallbackTitle={story.title}
                          />
                        </div>
                      )}
                      <div className="p-6 sm:p-8 space-y-3">
                        <p className="text-xs font-medium text-[#0072CE]">
                          {story.category} <span aria-hidden="true" className="text-slate-400">·</span>{' '}
                          <span className="text-slate-500">{story.date}</span>
                        </p>
                        <h3 className="font-serif text-xl font-semibold text-[#0A3161] leading-snug">
                          {story.title}
                        </h3>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {story.summary}
                        </p>
                      </div>
                    </div>
                    <div className="px-6 sm:px-8 pb-6">
                      <Link
                        to={`/news?post=${encodeURIComponent(story.id)}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
                      >
                        <span>Read full story</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Photo Stories (Live from Supabase grsei_media) */}
      <section className="py-16 sm:py-24 bg-[#F6F9FC] border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                Documented Field Archive
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A3161]">
                Photo Stories &amp; Media Highlights
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3161] hover:text-[#0072CE]"
            >
              <span>View full media gallery</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {mediaLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 rounded-xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : filteredMedia.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMedia.slice(0, 6).map((item) => {
                const kind = normalizeMediaType(item);
                const thumb =
                  kind === 'youtube'
                    ? getYouTubeThumbnailUrl(item.youtube_url)
                    : getMediaPublicUrl(item.file_path);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedMedia(item)}
                    className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#0072CE]/50 transition-colors"
                  >
                    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                      {kind === 'video' && thumb ? (
                        <div className="w-full h-full bg-[#0A3161] relative flex items-center justify-center text-white">
                          <video
                            src={`${thumb}#t=0.5`}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <ResilientImage
                          src={thumb}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          fallbackTitle={item.title}
                        />
                      )}
                      {(kind === 'youtube' || kind === 'video') && (
                        <span className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#0A3161]/90 text-white flex items-center justify-center">
                          <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-5 space-y-1.5">
                      <p className="text-xs text-slate-500">
                        {item.category || 'Field Activity'}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-[#0A3161] line-clamp-1">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="text-sm text-slate-600 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : q ? (
            <p className="text-sm text-slate-600 py-4">
              No photo stories matched &ldquo;{globalSearchQuery}&rdquo;.
            </p>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <p className="font-serif text-xl font-semibold text-[#0A3161]">
                Published Photo Stories Appear Here Automatically
              </p>
              <p className="text-sm text-slate-600 max-w-xl mx-auto">
                Authorized GRSEI administrators can upload and publish field photos and YouTube stories directly from the Admin Dashboard.
              </p>
              <div className="pt-2">
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg"
                >
                  <span>Watch Official GRSEI Video</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Impact Reports & Downloadable Documents */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                Publications &amp; Governance
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A3161]">
                Impact Reports &amp; Downloadable Documents
              </h2>
            </div>
            <Link
              to="/transparency"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3161] hover:text-[#0072CE] whitespace-nowrap"
            >
              <span>View Policies &amp; Safeguarding</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {filteredReports.length === 0 ? (
            <p className="text-sm text-slate-600 py-4">
              No reports matched &ldquo;{globalSearchQuery}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredReports.map((rep) => (
                <div
                  key={rep.id}
                  className="border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-5 bg-white"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <FileText className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                      <span>{rep.period}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rep.status}</span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
                      {rep.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {rep.summary}
                    </p>
                  </div>

                  <div className="pt-2">
                    {rep.id === 'rep-org-profile' ? (
                      <button
                        type="button"
                        onClick={handleDownloadBrief}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0A3161] border border-slate-300 hover:border-[#0A3161] rounded-lg transition-colors"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        <span>Download Organizational Brief</span>
                      </button>
                    ) : rep.downloadUrl ? (
                      <a
                        href={rep.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0A3161] border border-slate-300 hover:border-[#0A3161] rounded-lg transition-colors"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        <span>Download Report</span>
                      </a>
                    ) : (
                      <Link
                        to="/contact"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
                      >
                        <span>Request institutional update via email</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <MediaModal item={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </>
  );
}
