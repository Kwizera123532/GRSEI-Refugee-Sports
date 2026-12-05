import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Play,
  HeartHandshake,
  ShieldCheck,
  Globe2,
  Users,
  UserPlus,
  Award,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO } from '../data/defaults';
import {
  getMediaPublicUrl,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  isSafeHttpUrl,
  normalizeMediaType,
} from '../lib/supabase';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import type { GrseiMedia } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { MediaModal } from '../components/MediaModal';
import { SeoHead } from '../components/SeoHead';
import { GlobalGivingDonationForm } from '../components/GlobalGivingDonationForm';
import { GlobalGivingBadgesShowcase } from '../components/GlobalGivingBadgesShowcase';

export function HomePage() {
  const { cms, media, mediaLoading } = useCms();
  const [selectedMedia, setSelectedMedia] = useState<GrseiMedia | null>(null);

  const hp = cms.homepage;
  const site = cms.siteSettings;
  const heroImg =
    hp.heroImageUrl && (isSafeHttpUrl(hp.heroImageUrl) || hp.heroImageUrl.startsWith('/'))
      ? hp.heroImageUrl
      : GENERATED_IMAGES.heroFootball;
  const heroVideo =
    hp.heroVideoUrl && (isSafeHttpUrl(hp.heroVideoUrl) || hp.heroVideoUrl.startsWith('/'))
      ? hp.heroVideoUrl
      : null;

  const featuredEmbed = getYouTubeEmbedUrl(hp.featuredVideoUrl);
  const directFeaturedVideo =
    !featuredEmbed &&
    hp.featuredVideoUrl &&
    (isSafeHttpUrl(hp.featuredVideoUrl) || hp.featuredVideoUrl.startsWith('/'))
      ? hp.featuredVideoUrl
      : null;

  const publishedStories = cms.stories.filter((s) => s.published).slice(0, 3);
  const latestMedia = media.slice(0, 3);
  const primaryDonateUrl = ORGANIZATION_INFO.globalGivingUrl;

  const factsStrip =
    hp.factsStrip && hp.factsStrip.length > 0
      ? hp.factsStrip
      : [
          {
            label: 'Official Registration',
            value: site?.registrationNumber || ORGANIZATION_INFO.registrationNumber,
            subtitle: 'Registered nonprofit organization in Burundi',
          },
          {
            label: 'Community Scope',
            value: `${cms.programmes.length} Core Programmes`,
            subtitle: 'Sports, creative arts, digital skills, leadership, women & peace',
          },
          {
            label: 'Operating Base',
            value: site?.location || ORGANIZATION_INFO.location,
            subtitle: 'Serving refugee and host-community families',
          },
          {
            label: 'Reporting Transparency',
            value: 'Verified Metrics Only',
            subtitle: 'View documented reports & field media',
          },
        ];

  return (
    <>
      <SeoHead
        title="GRSEI – Empowering Young Lives. Building Peace."
        description="GRSEI empowers refugee and vulnerable children, youth, women, and families in Giharo, Burundi through sports, creative arts, digital skills, education, and peacebuilding."
      />

      {/* 1. Hero Section */}
      <section className="relative bg-[#062044] text-white overflow-hidden">
        <div className="absolute inset-0">
          {heroVideo ? (
            <video
              src={heroVideo}
              poster={heroImg}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover object-center opacity-55"
            />
          ) : (
            <ResilientImage
              src={heroImg}
              alt="GRSEI community youth empowerment in Giharo, Burundi"
              className="w-full h-full object-cover object-center opacity-55"
              fallbackTitle="GRSEI Youth Sports"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#062044]/95 via-[#0A3161]/85 to-[#005CA8]/45"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs sm:text-sm font-medium tracking-wider uppercase text-[#F59E0B]">
              {hp.heroBadge || `Giharo, Burundi · Reg. ${site?.registrationNumber || ORGANIZATION_INFO.registrationNumber}`}
            </p>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-white">
              {hp.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {hp.heroSubheadline}
            </p>

            <div className="pt-2 space-y-4">
              <div className="flex flex-wrap items-center gap-3.5">
                <a
                  href={primaryDonateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_hero' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  <span>{hp.heroPrimaryCtaLabel || 'Donate Now'}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <Link
                  to="/partner"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#062044] bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span>Partner With GRSEI</span>
                </Link>
                <Link
                  to="/programmes"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white border border-white/35 bg-[#0072CE]/25 hover:bg-[#0072CE]/45 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span>{hp.heroSecondaryCtaLabel || 'Explore Our Programmes'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-200">
                <Link
                  to="/talent-unbound"
                  className="inline-flex items-center gap-1.5 font-medium text-[#F59E0B] hover:text-white transition-colors"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{hp.heroTalentCtaLabel || 'Join Now Talent Unbound'} →</span>
                </Link>
                <span className="text-white/30" aria-hidden="true">|</span>
                <Link
                  to="/transparency"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-200 hover:text-white transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>Safeguarding &amp; Financial Transparency</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Verified Organizational Facts Strip (Admin Editable) */}
      <section className="bg-[#F6F9FC] border-b border-slate-200" aria-label="Organizational Profile Facts">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {factsStrip.map((fact, idx) => (
              <div
                key={`${fact.label}-${idx}`}
                className={
                  idx === 0
                    ? 'pt-2 sm:pt-0 sm:pr-6'
                    : idx === factsStrip.length - 1
                    ? 'pt-4 sm:pt-0 sm:pl-6'
                    : 'pt-4 sm:pt-0 sm:px-6'
                }
              >
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {fact.label}
                </p>
                <p
                  className={
                    idx === 0
                      ? 'mt-1 font-mono text-lg font-medium text-[#0A3161] tabular-nums'
                      : 'mt-1 font-serif text-xl font-semibold text-[#0A3161]'
                  }
                >
                  {fact.value}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {idx === factsStrip.length - 1 ? (
                    <Link to="/impact" className="text-[#0072CE] font-medium hover:underline">
                      {fact.subtitle}
                    </Link>
                  ) : (
                    fact.subtitle
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2B. GlobalGiving 2026 Recognition Badges & Founder Attribution */}
      <GlobalGivingBadgesShowcase variant="home" />

      {/* 3. Featured Programmes */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-slate-200">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                {hp.programmesEyebrow || 'Our Work in Giharo'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A3161] tracking-tight">
                {hp.programmesHeading || 'Six Integrated Pillars of Youth & Community Empowerment'}
              </h2>
            </div>
            <Link
              to="/programmes"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A3161] hover:text-[#0072CE] transition-colors whitespace-nowrap shrink-0"
            >
              <span>View all programmes</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cms.programmes.map((prog, index) => (
              <article
                key={prog.id}
                className="group flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#0072CE]/50 transition-colors duration-150"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  {prog.secondaryImage ? (
                    <div className="grid grid-cols-2 gap-0.5 w-full h-full bg-white">
                      <ResilientImage
                        src={prog.image}
                        alt={prog.imageCaption || prog.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        fallbackTitle={prog.title}
                      />
                      <ResilientImage
                        src={prog.secondaryImage}
                        alt={prog.secondaryImageCaption || prog.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        fallbackTitle={prog.title}
                      />
                    </div>
                  ) : (
                    <ResilientImage
                      src={prog.image}
                      alt={prog.imageCaption || prog.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      fallbackTitle={prog.title}
                    />
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-mono text-[#0072CE]">
                      {String(index + 1).padStart(2, '0')} · Programme Pillar
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
                      {prog.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {prog.shortSummary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      to={`/programmes#${prog.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3161] hover:text-[#15803D] transition-colors"
                    >
                      <span>Read objectives</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Official Video */}
      <section className="py-16 sm:py-24 bg-gradient-to-br from-[#062044] via-[#0A3161] to-[#114686] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                {hp.featuredVideoEyebrow || 'Featured Documentary Film'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                {hp.featuredVideoTitle}
              </h2>
              <p className="text-base text-slate-200 leading-relaxed">
                {hp.featuredVideoDescription}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0A3161] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Explore Media Gallery</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {hp.featuredVideoUrl && isSafeHttpUrl(hp.featuredVideoUrl) && (
                  <a
                    href={hp.featuredVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-200 hover:text-white underline underline-offset-4"
                  >
                    {featuredEmbed ? 'Open on YouTube' : 'Open Video'}
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-[#1B5AA6] shadow-xl">
                {featuredEmbed ? (
                  <iframe
                    src={featuredEmbed}
                    title={hp.featuredVideoTitle}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : directFeaturedVideo ? (
                  <video
                    src={directFeaturedVideo}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm p-6">
                    Official GRSEI video preview unavailable.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Latest News, Blog & Field Media */}
      <section className="py-16 sm:py-24 bg-[#F6F9FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                {hp.newsEyebrow || 'Blog & Community Updates'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A3161]">
                {hp.newsHeading || 'Latest News & Activities'}
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A3161] hover:text-[#0072CE] transition-colors whitespace-nowrap"
            >
              <span>Open News &amp; Blog</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Published Blog & News Stories from CMS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {publishedStories.map((story) => {
              const safeCover =
                story.image && (isSafeHttpUrl(story.image) || story.image.startsWith('/'))
                  ? story.image
                  : null;

              return (
                <article
                  key={story.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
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
                    <div className="p-6 space-y-3">
                      <p className="text-xs font-medium text-[#0072CE]">
                        {story.category} <span aria-hidden="true" className="text-slate-400">·</span>{' '}
                        <span className="text-slate-500">{story.date}</span>
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-[#0A3161] leading-snug">
                        {story.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {story.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <Link
                      to={`/news?post=${encodeURIComponent(story.id)}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
                    >
                      <span>Read full article</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Dynamic Published Gallery Highlights from Supabase */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-[#0A3161]">
                Recent Published Field Media
              </h3>
              <Link
                to="/gallery"
                className="text-sm font-semibold text-[#0A3161] hover:text-[#0072CE] transition-colors"
              >
                Open full gallery
              </Link>
            </div>

            {mediaLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-64 bg-slate-200/70 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : latestMedia.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {latestMedia.map((item) => {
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
                      <div className="p-4 space-y-1">
                        <p className="text-xs text-slate-500">
                          {item.category || 'Community Activity'} · {kind === 'youtube' ? 'Video' : kind}
                        </p>
                        <p className="font-serif text-base font-semibold text-[#0A3161] line-clamp-1">
                          {item.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-serif text-lg font-semibold text-[#0A3161]">
                    Official Video &amp; Programme Gallery Live
                  </p>
                  <p className="text-sm text-slate-600">
                    Visit the Gallery to watch our official GRSEI YouTube documentary and browse published media uploaded by our team in Burundi.
                  </p>
                </div>
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg whitespace-nowrap shrink-0"
                >
                  <span>Open Gallery</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. Partners & Collaboration Readiness */}
      <section className="py-16 sm:py-20 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                {hp.partnersEyebrow || 'Collaboration & Alignment'}
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A3161]">
                {hp.partnersHeading || 'Building Global Alliances for Refugee Youth'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {hp.partnersDescription ||
                  'GRSEI welcomes transparent, accountable partnerships with international NGOs, foundations, UN agencies, sports coalitions, and educational institutions. The networks listed alongside represent prospective collaboration and sector alignment areas—we never claim formal endorsement without signed agreements.'}
              </p>
              <Link
                to="/partner"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0A3161] border border-[#0A3161] hover:bg-[#0A3161] hover:text-white rounded-lg transition-colors"
              >
                <span>Submit Partnership Inquiry</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {cms.partners.map((partner) => {
                const safeLogo =
                  partner.logoUrl &&
                  (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/'))
                    ? partner.logoUrl
                    : null;
                const statusLabel =
                  partner.relationshipStatus === 'confirmed'
                    ? 'Confirmed Partner'
                    : partner.relationshipStatus === 'umbrella-history' ||
                      partner.id === 'ref-aeoep'
                    ? 'Former Umbrella Entity'
                    : 'Prospective Alignment';

                return (
                  <div
                    key={partner.id}
                    className="p-5 border border-slate-200 rounded-xl bg-[#F6F9FC] flex flex-col justify-between space-y-3"
                  >
                    <div className="flex items-start gap-3.5">
                      {safeLogo && (
                        <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src={safeLogo}
                            alt={`${partner.name} official logo`}
                            className="w-full h-full object-contain"
                            loading="lazy"
                          />
                        </div>
                      )}
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-[#0072CE] font-medium">
                          {statusLabel} · {partner.sector}
                        </p>
                        <h3 className="font-serif text-lg font-semibold text-[#0A3161]">
                          {partner.name}
                        </h3>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {partner.relationshipNote}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6B. Talent Unbound Official Creator Platform */}
      <section className="py-16 sm:py-20 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#0072CE]/25 bg-[#F6F9FC] p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                {hp.talentEyebrow || 'Official Creator Platform · Giharo & Beyond'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A3161]">
                {hp.talentHeading || 'GRSEI Talent Unbound'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {hp.talentDescription ||
                  'Are you a young athlete, musician, dancer, painter, or digital creator? Register with Gmail, Facebook, or email, submit two social media links for official verification (15 minutes – 4 hours), publish photos and videos, and invite friends to reach Level 1 Bronze, Level 2 Silver, and Level 3 Gold.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/talent-unbound"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Join Now Talent Unbound</span>
                </Link>
                <Link
                  to="/talent-unbound"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0A3161] border border-[#0A3161] hover:bg-[#0A3161] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Creator Login &amp; Showcase</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              {[
                {
                  title: 'Level 1 · Bronze Creator',
                  desc: 'Invite 1+ friend and verify 2 social links to unlock posting.',
                },
                {
                  title: 'Level 2 · Silver Ambassador',
                  desc: 'Invite 3+ friends for showcase spotlight & event invitations.',
                },
                {
                  title: 'Level 3 · Gold Champion',
                  desc: 'Invite 6+ friends for official GRSEI Talent Ambassador status.',
                },
              ].map((tier) => (
                <div
                  key={tier.title}
                  className="p-4 rounded-xl bg-white border border-slate-200 flex items-start gap-3"
                >
                  <Award className="w-5 h-5 text-[#D97706] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-serif text-sm font-semibold text-[#0A3161]">
                      {tier.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{tier.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Official GlobalGiving Donation Call to Action & Embedded Form */}
      <section
        id="donate-home"
        className="py-16 sm:py-24 bg-[#F6F9FC] border-t border-slate-200"
        aria-label="Support GRSEI GlobalGiving Fundraising Project"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-[#062044] via-[#0A3161] to-[#114686] text-white rounded-2xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start shadow-lg">
            <div className="lg:col-span-6 space-y-5 lg:py-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                {hp.donateEyebrow ||
                  `Official GlobalGiving Project · ID: ${ORGANIZATION_INFO.globalGivingProjectId}`}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white leading-tight tracking-tight">
                {hp.donateHeading || 'SUPPORT REFUGEE CHILDREN THROUGH SPORTS'}
              </h2>
              <p className="text-base text-slate-200 leading-relaxed">
                {hp.donateDescription ||
                  'Your donation helps GRSEI empower refugee and vulnerable children and young people through sports, education, talent development, peacebuilding, and community engagement.'}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <a
                  href={primaryDonateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_donate_now' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors shadow-sm whitespace-nowrap"
                >
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  <span>DONATE NOW</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_give_monthly' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#062044] bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>GIVE MONTHLY</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-200">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>Processed securely on GlobalGiving</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>International supporters welcome</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>Youth, sports &amp; peace impact</span>
                </span>
              </div>

              <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <a
                  href={primaryDonateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_official_badge' })
                  }
                  className="inline-block bg-white/95 rounded-lg p-1.5 hover:opacity-95 transition-opacity"
                  title="Official GlobalGiving Donate Now Button"
                >
                  <img
                    src={ORGANIZATION_INFO.globalGivingButtonImageUrl}
                    alt="Donate Now"
                    className="h-9 w-auto"
                    loading="lazy"
                  />
                </a>
                <p className="text-xs text-slate-300 font-mono">
                  Short URL: goto.gg/{ORGANIZATION_INFO.globalGivingProjectId}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white text-slate-900 rounded-xl p-5 sm:p-7 space-y-5 shadow-md border border-white/20">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                      GlobalGiving Official Checkout
                    </p>
                    <span className="font-mono text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md tabular-nums">
                      Project ID: {ORGANIZATION_INFO.globalGivingProjectId}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#0A3161]">
                    {hp.donateCardTitle || ORGANIZATION_INFO.globalGivingProjectName}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Choose one-time or monthly giving below. Submitting opens GlobalGiving&apos;s official encrypted checkout in a new tab.
                    </span>
                  </p>
                </div>

                <GlobalGivingDonationForm variant="card" showImpactNote={false} />

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <Link
                    to="/donate"
                    className="font-semibold text-[#0A3161] hover:text-[#0072CE] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Full Donation Guide &amp; Official Widget</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/transparency#financial"
                    className="font-medium text-[#15803D] hover:underline"
                  >
                    Governance &amp; Policies
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <MediaModal item={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </>
  );
}
