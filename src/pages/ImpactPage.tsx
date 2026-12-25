import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Download,
  ArrowRight,
  Play,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';
import {
  GENERATED_IMAGES,
  ORGANIZATION_INFO,
  VERIFIED_IMPACT_STATS,
} from '../data/defaults';
import {
  getMediaPublicUrl,
  getYouTubeThumbnailUrl,
  normalizeMediaType,
} from '../lib/supabase';
import type { GrseiMedia } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { MediaModal } from '../components/MediaModal';
import { SeoHead } from '../components/SeoHead';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';

const CURATED_FIELD_GALLERY = [
  {
    id: 'curated-pitch',
    src: GENERATED_IMAGES.heroPitchUnity,
    title: 'Youth Unity Circle on the Pitch',
    category: 'Sport for Development',
  },
  {
    id: 'curated-academy',
    src: GENERATED_IMAGES.educationLeadership,
    title: 'GRSEI Academy Goal & Mentoring Session',
    category: 'Education & Leadership',
  },
  {
    id: 'curated-notebooks',
    src: GENERATED_IMAGES.childrenNotebooks,
    title: 'School Notebooks & Community Celebration',
    category: 'Education & Care',
  },
  {
    id: 'curated-hall',
    src: GENERATED_IMAGES.communityGathering,
    title: 'Community Youth Gathering in Giharo',
    category: 'Community Action',
  },
  {
    id: 'curated-jerseys',
    src: GENERATED_IMAGES.jerseysUnpack,
    title: 'Preparing Youth Sports Kits & Jerseys',
    category: 'Sport for Development',
  },
  {
    id: 'curated-womens',
    src: GENERATED_IMAGES.womensSkills,
    title: "Women's Tailoring & Livelihoods Circle",
    category: "Women's Livelihoods",
  },
];

export function ImpactPage() {
  const { cms, media, mediaLoading } = useCms();
  const [selectedMedia, setSelectedMedia] = useState<GrseiMedia | null>(null);

  const publishedStories = useMemo(
    () => cms.stories.filter((s) => s.published).slice(0, 3),
    [cms.stories]
  );

  const handleDownloadBrief = () => {
    const briefContent = [
      'GRSEI – GIHARO REFUGEE SPORTS & ENTERTAINMENT INITIATIVE',
      '=========================================================',
      `Founder: ${ORGANIZATION_INFO.founder}`,
      `Location: ${ORGANIZATION_INFO.location}`,
      `Website: ${ORGANIZATION_INFO.domain}`,
      `Email: ${ORGANIZATION_INFO.generalEmail}`,
      `WhatsApp: ${ORGANIZATION_INFO.whatsappDisplay}`,
      '',
      'MISSION',
      ORGANIZATION_INFO.mission,
      '',
      'VERIFIED REACH SUMMARY',
      ...VERIFIED_IMPACT_STATS.map((s) => `- ${s.value} (${s.label}): ${s.subtitle}`),
      '',
      'CORE PROGRAMMES',
      ...cms.programmes.map((p, idx) => `${idx + 1}. ${p.title}: ${p.shortSummary}`),
      '',
      'REPORTING INTEGRITY',
      'GRSEI publishes only verified field documentation and honest beneficiary reach metrics.',
    ].join('\n');

    const blob = new Blob([briefContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'GRSEI-Programme-Impact-Summary.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <SeoHead
        title="Our Impact – Verified Reach, Evidence & Reports | GRSEI"
        description="View verified impact figures (350+ children reached, 150+ receiving direct support, 1,000+ every 3 months through events), authentic field photography, and transparent reports from GRSEI in Giharo, Burundi."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#0A2A5E] to-[#1A4A8A] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4 grsei-reveal">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E67E22]">
              Our Impact
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Transparent Progress Rooted in Real Presence
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              Trust is earned through honest reporting. Below we share verified reach figures—clearly distinguishing direct ongoing support from broader seasonal event participation—alongside photographic field evidence.
            </p>
          </div>
        </div>
      </section>

      {/* Verified Statistics */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {VERIFIED_IMPACT_STATS.map((stat) => (
              <div
                key={stat.id}
                className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-8 space-y-3"
              >
                <p className="text-xs font-semibold uppercase tracking-widest text-[#27AE60]">
                  {stat.category}
                </p>
                <p className="font-serif text-5xl font-semibold text-[#0A2A5E] tabular-nums">
                  {stat.value}
                </p>
                <h2 className="font-serif text-xl font-semibold text-[#0A2A5E]">
                  {stat.label}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {stat.subtitle}
                </p>
              </div>
            ))}
          </div>

          <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#27AE60] mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-sm text-slate-700 leading-relaxed">
              <strong className="text-[#0A2A5E]">Honest Metric Distinction:</strong>{' '}
              The <span className="font-semibold">150+</span> figure reflects children receiving consistent, direct support in ongoing programmes, <span className="font-semibold">350+</span> represents total children reached across GRSEI activities, and <span className="font-semibold">1,000+</span> reflects broader youth and child participation across three-month community event cycles. GRSEI does not invent projected financial percentages or artificial charts.
            </p>
          </div>
        </div>
      </section>

      {/* Programme Achievements */}
      <section className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E67E22]">
                Programme Evidence
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A2A5E]">
                Activities &amp; Community Highlights
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2A5E] hover:text-[#27AE60]"
            >
              <span>Read All Stories</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {publishedStories.map((story) => (
              <article
                key={story.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#27AE60]">
                    {story.category} <span aria-hidden="true">·</span> {story.date}
                  </p>
                  <h3 className="font-serif text-xl font-semibold text-[#0A2A5E] leading-snug">
                    {story.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {story.summary}
                  </p>
                </div>
                <Link
                  to={`/news?post=${encodeURIComponent(story.id)}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2A5E] hover:text-[#27AE60]"
                >
                  <span>Read Story</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Photographic Field Evidence */}
      <section className="py-16 sm:py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#27AE60]">
                Photographic Documentation
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A2A5E]">
                On the Ground in Giharo
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2A5E] hover:text-[#27AE60]"
            >
              <span>Open Media Gallery</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {!mediaLoading && media.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {media.slice(0, 6).map((item) => {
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
                    className="grsei-card-editorial group text-left rounded-xl overflow-hidden"
                  >
                    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                      {kind === 'video' && thumb ? (
                        <video
                          src={`${thumb}#t=0.5`}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ResilientImage
                          src={thumb}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          fallbackTitle={item.title}
                        />
                      )}
                      {(kind === 'youtube' || kind === 'video') && (
                        <span className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#0A2A5E]/90 text-white flex items-center justify-center shadow">
                          <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-5 space-y-1">
                      <p className="text-xs font-medium text-[#27AE60]">
                        {item.category || 'Field Activity'}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-[#0A2A5E] line-clamp-1">
                        {item.title}
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {CURATED_FIELD_GALLERY.map((photo) => (
                <figure
                  key={photo.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <ResilientImage
                      src={photo.src}
                      alt={photo.title}
                      className="w-full h-full object-cover"
                      fallbackTitle={photo.title}
                    />
                  </div>
                  <figcaption className="p-4 space-y-1">
                    <p className="text-xs font-medium text-[#27AE60]">{photo.category}</p>
                    <p className="font-serif text-base font-semibold text-[#0A2A5E]">
                      {photo.title}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Donor-Friendly Reporting Framework */}
      <section className="py-16 sm:py-24 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E67E22]">
                Donor Accountability
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A2A5E]">
                Progress &amp; Annual Reporting
              </h2>
            </div>
            <Link
              to="/transparency"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2A5E] hover:text-[#27AE60]"
            >
              <span>Safeguarding &amp; Governance Policies</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {cms.reports.map((rep) => (
              <div
                key={rep.id}
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <FileText className="w-4 h-4 text-[#E67E22]" aria-hidden="true" />
                    <span>{rep.period}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rep.status}</span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#0A2A5E]">
                    {rep.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{rep.summary}</p>
                </div>

                <div className="pt-2">
                  {rep.id === 'rep-org-profile' ? (
                    <button
                      type="button"
                      onClick={handleDownloadBrief}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0A2A5E] border border-slate-300 bg-white hover:border-[#0A2A5E] rounded-lg transition-colors"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Download Programme Summary</span>
                    </button>
                  ) : (
                    <Link
                      to="/contact"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#27AE60] hover:underline"
                    >
                      <span>Request Partner Impact Brief</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#0A2A5E] text-white rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl font-semibold text-white">
                Help Sustain Direct Care &amp; Youth Activities
              </h2>
              <p className="text-sm text-slate-200">
                Support children in Giharo securely through our official GlobalGiving campaign.
              </p>
            </div>
            <a
              href={ORGANIZATION_INFO.globalGivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackDonationCheckoutInitiated(cms.googleAds, { source: 'impact_bottom' })
              }
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Donate Now</span>
              <ExternalLink className="w-4 h-4 text-amber-200" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <MediaModal item={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </>
  );
}
