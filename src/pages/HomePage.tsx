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
import { PartnerLogoCarousel } from '../components/PartnerLogoCarousel';
import { HeroPhotoSlideshow } from '../components/HeroPhotoSlideshow';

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

      {/* 1. Hero Section with Official GRSEI Activity Photo Slideshow */}
      <section className="relative bg-[#040914] text-white overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          {heroVideo ? (
            <video
              src={heroVideo}
              poster={heroImg}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover object-center opacity-25"
            />
          ) : (
            <ResilientImage
              src={heroImg}
              alt="GRSEI community youth empowerment in Giharo, Burundi"
              className="w-full h-full object-cover object-center opacity-25"
              fallbackTitle="GRSEI Youth Sports"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#040914]/95 via-[#061326]/90 to-[#050D1C]/92"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-28 -right-24 w-[520px] h-[520px] rounded-full bg-[#0072CE]/15 blur-3xl"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-[#F59E0B]">
                {hp.heroBadge || `Giharo, Burundi · Reg. ${site?.registrationNumber || ORGANIZATION_INFO.registrationNumber}`}
              </p>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-white">
                {hp.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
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
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg shadow-[0_10px_28px_-6px_rgba(21,128,61,0.65)] transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                    <span>{hp.heroPrimaryCtaLabel || 'Donate Now'}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <Link
                    to="/partner"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#040914] bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <span>Partner With GRSEI</span>
                  </Link>
                  <Link
                    to="/programmes"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white border border-white/25 bg-white/5 hover:bg-[#0072CE]/35 hover:border-[#38BDF8] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <span>{hp.heroSecondaryCtaLabel || 'Explore Our Programmes'}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-300">
                  <Link
                    to="/talent-unbound"
                    className="inline-flex items-center gap-1.5 font-medium text-[#F59E0B] hover:text-white transition-colors"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>{hp.heroTalentCtaLabel || 'Join Now Talent Unbound'} →</span>
                  </Link>
                  <span className="text-white/25" aria-hidden="true">|</span>
                  <Link
                    to="/transparency"
                    className="inline-flex items-center gap-1.5 font-medium text-slate-300 hover:text-white transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                    <span>Safeguarding &amp; Financial Transparency</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroPhotoSlideshow />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Verified Organizational Facts Strip (Admin Editable) */}
      <section className="bg-[#081224] border-b border-white/10" aria-label="Organizational Profile Facts">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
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
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {fact.label}
                </p>
                <p
                  className={
                    idx === 0
                      ? 'mt-1 font-mono text-lg font-medium text-[#F59E0B] tabular-nums'
                      : 'mt-1 font-serif text-xl font-semibold text-white'
                  }
                >
                  {fact.value}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {idx === factsStrip.length - 1 ? (
                    <Link to="/impact" className="text-[#38BDF8] font-medium hover:underline">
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
      <section className="py-16 sm:py-24 bg-[#050B14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-white/10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                {hp.programmesEyebrow || 'Our Work in Giharo'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                {hp.programmesHeading || 'Six Integrated Pillars of Youth & Community Empowerment'}
              </h2>
            </div>
            <Link
              to="/programmes"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>View all programmes</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cms.programmes.map((prog, index) => (
              <article
                key={prog.id}
                className="grsei-card-3d group flex flex-col rounded-xl overflow-hidden"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#081224]">
                  {prog.secondaryImage ? (
                    <div className="grid grid-cols-2 gap-0.5 w-full h-full bg-[#050B14]">
                      <ResilientImage
                        src={prog.image}
                        alt={prog.imageCaption || prog.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackTitle={prog.title}
                      />
                      <ResilientImage
                        src={prog.secondaryImage}
                        alt={prog.secondaryImageCaption || prog.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackTitle={prog.title}
                      />
                    </div>
                  ) : (
                    <ResilientImage
                      src={prog.image}
                      alt={prog.imageCaption || prog.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackTitle={prog.title}
                    />
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-mono text-[#F59E0B]">
                      {String(index + 1).padStart(2, '0')} · Programme Pillar
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-white">
                      {prog.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {prog.shortSummary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                    <Link
                      to={`/programmes#${prog.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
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
      <section className="py-16 sm:py-24 bg-[#071122] border-y border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                {hp.featuredVideoEyebrow || 'Featured Documentary Film'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                {hp.featuredVideoTitle}
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                {hp.featuredVideoDescription}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Explore Media Gallery</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {hp.featuredVideoUrl && isSafeHttpUrl(hp.featuredVideoUrl) && (
                  <a
                    href={hp.featuredVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white underline underline-offset-4"
                  >
                    {featuredEmbed ? 'Open on YouTube' : 'Open Video'}
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-white/15 shadow-[0_24px_60px_-15px_rgba(0,114,206,0.3)]">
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
      <section className="py-16 sm:py-24 bg-[#050B14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {hp.newsEyebrow || 'Blog & Community Updates'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                {hp.newsHeading || 'Latest News & Activities'}
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:text-white transition-colors whitespace-nowrap"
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
                  className="grsei-card-3d rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {safeCover && (
                      <div className="aspect-[16/9] overflow-hidden bg-[#081224]">
                        <ResilientImage
                          src={safeCover}
                          alt={story.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={story.title}
                        />
                      </div>
                    )}
                    <div className="p-6 space-y-3">
                      <p className="text-xs font-medium text-[#38BDF8]">
                        {story.category} <span aria-hidden="true" className="text-slate-500">·</span>{' '}
                        <span className="text-slate-400">{story.date}</span>
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-white leading-snug">
                        {story.title}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {story.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <Link
                      to={`/news?post=${encodeURIComponent(story.id)}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:underline"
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
              <h3 className="font-serif text-2xl font-semibold text-white">
                Recent Published Field Media
              </h3>
              <Link
                to="/gallery"
                className="text-sm font-semibold text-[#38BDF8] hover:text-white transition-colors"
              >
                Open full gallery
              </Link>
            </div>

            {mediaLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-64 bg-[#0D1B33] border border-white/10 rounded-xl" />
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
                      className="grsei-card-3d group text-left rounded-xl overflow-hidden"
                    >
                      <div className="relative aspect-[4/3] bg-[#081224] overflow-hidden">
                        {kind === 'video' && thumb ? (
                          <div className="w-full h-full bg-[#061326] relative flex items-center justify-center text-white">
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
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            fallbackTitle={item.title}
                          />
                        )}
                        {(kind === 'youtube' || kind === 'video') && (
                          <span className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#040914]/90 border border-white/25 text-white flex items-center justify-center">
                            <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="p-4 space-y-1">
                        <p className="text-xs text-slate-400">
                          {item.category || 'Community Activity'} · {kind === 'youtube' ? 'Video' : kind}
                        </p>
                        <p className="font-serif text-base font-semibold text-white line-clamp-1">
                          {item.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grsei-card-3d rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-serif text-lg font-semibold text-white">
                    Official Video &amp; Programme Gallery Live
                  </p>
                  <p className="text-sm text-slate-300">
                    Visit the Gallery to watch our official GRSEI YouTube documentary and browse published media uploaded by our team in Burundi.
                  </p>
                </div>
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg whitespace-nowrap shrink-0"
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
      <PartnerLogoCarousel
        partners={cms.partners}
        eyebrow={hp.partnersEyebrow}
        heading={hp.partnersHeading}
        description={hp.partnersDescription}
      />

      {/* 6B. Talent Unbound Official Creator Platform */}
      <section className="py-16 sm:py-20 bg-[#050B14] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#38BDF8]/25 bg-gradient-to-br from-[#0D1E3A] via-[#09162B] to-[#071122] p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_24px_60px_-15px_rgba(2,6,16,0.85)]">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                {hp.talentEyebrow || 'Official Creator Platform · Talent Has No Borders.'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                {hp.talentHeading || 'GRSEI Talent Unbound'}
              </h2>
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#F59E0B]">
                {cms.talentUnbound?.slogan || 'TALENT HAS NO BORDERS.'}
              </p>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {hp.talentDescription ||
                  'Are you a young athlete, musician, dancer, painter, or digital creator? Register with Gmail, Facebook, or email, submit two social media links for official verification (15 minutes – 4 hours), publish photos and videos, and invite friends to reach Level 1 Bronze, Level 2 Silver, and Level 3 Gold.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/talent-unbound#creator-portal"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Join Now Talent Unbound</span>
                </Link>
                <Link
                  to="/talent-unbound#content-creators"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/25 bg-white/5 hover:bg-[#0072CE] hover:border-[#0072CE] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Creator Journey: Milcash &amp; Black Comedy</span>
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
                  className="grsei-card-3d p-4 rounded-xl flex items-start gap-3"
                >
                  <Award className="w-5 h-5 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-serif text-sm font-semibold text-white">
                      {tier.title}
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5">{tier.desc}</p>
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
        className="py-16 sm:py-24 bg-[#071122] border-t border-white/10"
        aria-label="Support GRSEI GlobalGiving Fundraising Project"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-[#0B1C38] via-[#08152C] to-[#050E1E] text-white rounded-2xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start border border-white/12 shadow-[0_28px_70px_-15px_rgba(2,6,16,0.9)]">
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
              <div className="bg-[#0B172C] text-slate-100 rounded-xl p-5 sm:p-7 space-y-5 shadow-2xl border border-white/15">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                      GlobalGiving Official Checkout
                    </p>
                    <span className="font-mono text-xs font-semibold text-emerald-300 bg-emerald-950/70 border border-emerald-500/40 px-2.5 py-0.5 rounded-md tabular-nums">
                      Project ID: {ORGANIZATION_INFO.globalGivingProjectId}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                    {hp.donateCardTitle || ORGANIZATION_INFO.globalGivingProjectName}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed flex items-start gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Choose one-time or monthly giving below. Submitting opens GlobalGiving&apos;s official encrypted checkout in a new tab.
                    </span>
                  </p>
                </div>

                <GlobalGivingDonationForm variant="card" showImpactNote={false} />

                <div className="pt-3 border-t border-white/12 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <Link
                    to="/donate"
                    className="font-semibold text-[#38BDF8] hover:text-white inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Full Donation Guide &amp; Official Widget</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/transparency#financial"
                    className="font-medium text-emerald-400 hover:underline"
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
