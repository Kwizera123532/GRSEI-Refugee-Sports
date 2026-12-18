import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, HeartHandshake, Handshake, PlayCircle } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO, VERIFIED_IMPACT_STATS } from '../data/defaults';
import { isSafeHttpUrl } from '../lib/supabase';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

export function HomePage() {
  const { cms } = useCms();
  const hp = cms.homepage;

  const heroImg =
    hp.heroImageUrl && (isSafeHttpUrl(hp.heroImageUrl) || hp.heroImageUrl.startsWith('/'))
      ? hp.heroImageUrl
      : GENERATED_IMAGES.heroPitchUnity;

  const publishedStories = cms.stories.filter((s) => s.published).slice(0, 3);
  const primaryDonateUrl = ORGANIZATION_INFO.globalGivingUrl;

  return (
    <>
      <SeoHead
        title="GRSEI – Empowering Young Lives. Building Peace."
        description="GRSEI – Giharo Refugee Sports & Entertainment Initiative empowers refugee and vulnerable children, youth, women, and families in Burundi through sports, education, creative arts, digital skills, and peacebuilding."
      />

      {/* A. Hero Section — Full-bleed documentary photography */}
      <section className="relative bg-[#06152B] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={heroImg}
            alt="Refugee and host-community youth gathered together on the GRSEI pitch in Giharo, Burundi"
            className="w-full h-full object-cover object-center"
            fallbackTitle="GRSEI Youth Sports & Peacebuilding"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#06152B]/92 via-[#06152B]/72 to-[#06152B]/25"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#06152B]/70 via-transparent to-transparent"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="max-w-2xl space-y-6 grsei-reveal">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-[#F59E0B]">
              {hp.heroBadge || 'Giharo, Burundi · Grassroots Humanitarian & Youth Initiative'}
            </p>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold tracking-tight leading-[1.08] text-white">
              {hp.heroHeadline || 'Empowering Young Lives. Building Peace.'}
            </h1>

            <p className="text-base sm:text-lg text-slate-100 leading-relaxed max-w-xl">
              {hp.heroSubheadline ||
                'Across Giharo, Burundi, GRSEI creates welcoming, practical opportunities for refugee and vulnerable children, youth, women, and families—uniting sport, education, creativity, technology, and community peacebuilding.'}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href={primaryDonateUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_hero' })
                }
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] border border-[#F59E0B]/40 rounded-lg shadow-[0_12px_30px_-8px_rgba(21,128,61,0.65)] transition-colors duration-150 whitespace-nowrap"
              >
                <HeartHandshake className="w-4 h-4 text-amber-200" aria-hidden="true" />
                <span>DONATE NOW – CHANGE A LIFE</span>
                <ExternalLink className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
              </a>

              <Link
                to="/our-work"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white border border-white/40 bg-white/10 hover:bg-white hover:text-[#0A2240] backdrop-blur-sm rounded-lg transition-colors duration-150 whitespace-nowrap"
              >
                <span>DISCOVER OUR WORK</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* B. Our Impact at a Glance — Verified organizational metrics */}
      <section
        className="bg-white border-b border-slate-200"
        aria-label="Our Impact at a Glance"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
                Our Impact at a Glance
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                Measurable Presence Across Giharo
              </h2>
            </div>
            <Link
              to="/impact"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2240] hover:text-[#15803D] transition-colors whitespace-nowrap"
            >
              <span>Explore Our Impact &amp; Documentation</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="pt-8 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x divide-slate-200">
            {VERIFIED_IMPACT_STATS.map((stat, idx) => (
              <div
                key={stat.id}
                className={
                  idx === 0
                    ? 'md:pr-8'
                    : idx === VERIFIED_IMPACT_STATS.length - 1
                    ? 'md:pl-8'
                    : 'md:px-8'
                }
              >
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  {stat.category} <span aria-hidden="true">·</span> {stat.label}
                </p>
                <p className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#0A2240] tabular-nums tracking-tight">
                  {stat.value}
                </p>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed max-w-xs">
                  {stat.subtitle}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* C. Short Message About Our Mission */}
      <section className="grsei-wash-warm py-16 sm:py-24 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D97706]">
                Our Mission
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240] leading-tight">
                {hp.featuredVideoTitle ||
                  'Building Opportunities. Inspiring Potential. Creating Change.'}
              </h2>
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-prose">
                {hp.featuredVideoDescription ||
                  'In displacement and economic hardship, talent and resilience are never missing—opportunity is. Through structured training, mentorship, creative expression, and family livelihoods, GRSEI stands beside children and communities in Giharo so every young person can thrive with dignity.'}
              </p>
              <p className="text-sm text-slate-600 leading-relaxed max-w-prose">
                {ORGANIZATION_INFO.mission}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-5">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>LEARN MORE ABOUT GRSEI</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {hp.featuredVideoUrl && isSafeHttpUrl(hp.featuredVideoUrl) && (
                  <a
                    href={hp.featuredVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#15803D] hover:text-[#166534] transition-colors"
                  >
                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Watch Documentary Film</span>
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-[16/11] rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-[0_20px_50px_-20px_rgba(10,34,64,0.2)]">
                <ResilientImage
                  src={GENERATED_IMAGES.educationLeadership}
                  alt="Founder Kwizera Sebastien mentoring youth inside the GRSEI Academy learning circle in Giharo"
                  className="w-full h-full object-cover"
                  fallbackTitle="GRSEI Mentorship in Giharo"
                />
              </div>
              <p className="text-xs font-serif italic text-slate-500">
                Fig. 1 — Youth mentoring and educational goal-setting session with founder Kwizera Sebastien in Giharo, Burundi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* D. What We Do — Six Core Pillars */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
                What We Do
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240]">
                {hp.programmesHeading || 'Six Pillars Creating Lasting Opportunity'}
              </h2>
            </div>
            <Link
              to="/our-work"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2240] hover:text-[#15803D] transition-colors whitespace-nowrap"
            >
              <span>Explore all programmes in detail</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cms.programmes.map((prog, index) => (
              <article
                key={prog.id}
                className="grsei-card-editorial group rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <ResilientImage
                      src={prog.image}
                      alt={prog.imageCaption || prog.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      fallbackTitle={prog.title}
                    />
                  </div>
                  <div className="p-6 space-y-2.5">
                    <p className="font-mono text-xs text-[#D97706]">
                      {String(index + 1).padStart(2, '0')} <span aria-hidden="true">·</span> Pillar
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-[#0A2240] leading-snug">
                      {prog.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {prog.shortSummary}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-slate-100">
                  <Link
                    to={`/our-work#${prog.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#0A2240] transition-colors"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* E. Featured Campaign — Donate (Subtle seasonal warm light accents) */}
      <section
        className="grsei-wash-seasonal text-white py-16 sm:py-24 border-y border-white/10"
        aria-label="Featured Donation Campaign"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-amber-300/25 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]">
                <ResilientImage
                  src={GENERATED_IMAGES.communityGathering}
                  alt="Children celebrating together during a GRSEI community hall gathering supported by volunteers"
                  className="w-full h-full object-cover"
                  fallbackTitle="GRSEI Community Youth Gathering"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F59E0B]">
                Featured Campaign <span aria-hidden="true">·</span> Hope Through Sports (#80457)
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-white leading-tight">
                {hp.donateHeading || 'Your Support Can Open Doors to a Brighter Future.'}
              </h2>
              <p className="text-base text-slate-200 leading-relaxed max-w-xl">
                {hp.donateDescription ||
                  'Contributions through our official GlobalGiving project equip youth football teams, sustain safe community learning circles, support creative arts gatherings, and strengthen women-led resilience in Giharo.'}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href={primaryDonateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_featured_campaign' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#06152B] bg-[#F59E0B] hover:bg-amber-400 rounded-lg shadow-[0_10px_28px_-6px_rgba(245,158,11,0.5)] transition-colors whitespace-nowrap"
                >
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  <span>DONATE NOW ON GLOBALGIVING</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>

                <Link
                  to="/donate"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#F59E0B] underline underline-offset-4 transition-colors"
                >
                  <span>How Online Giving Works</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* F. Our Stories */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D97706]">
                Our Stories
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240]">
                {hp.newsHeading || 'Voices of Resilience, Talent & Community Solidarity'}
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2240] hover:text-[#15803D] transition-colors whitespace-nowrap"
            >
              <span>All News &amp; Stories</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {publishedStories.map((story) => {
              const safeImg =
                story.image && (isSafeHttpUrl(story.image) || story.image.startsWith('/'))
                  ? story.image
                  : GENERATED_IMAGES.childrenNotebooks;

              return (
                <article
                  key={story.id}
                  className="grsei-card-editorial group rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                      <ResilientImage
                        src={safeImg}
                        alt={story.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        fallbackTitle={story.title}
                      />
                    </div>
                    <div className="p-6 space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <span className="text-[#15803D]">{story.category}</span>{' '}
                        <span aria-hidden="true">·</span> {story.date}
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-[#0A2240] leading-snug">
                        {story.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {story.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6 pt-3 border-t border-slate-100">
                    <Link
                      to={`/news?post=${encodeURIComponent(story.id)}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A2240] hover:text-[#15803D] transition-colors"
                    >
                      <span>Read Story</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* G. Partners, Supporters & Collaborators — Unified single section */}
      <section
        className="py-16 sm:py-20 bg-[#F8FAFC] border-y border-slate-200"
        aria-label="Our Partners and Supporters"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
                OUR PARTNERS &amp; SUPPORTERS
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240]">
                Accountable Alliances for Youth &amp; Community Dignity
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {hp.partnersDescription}
              </p>
            </div>
            <Link
              to="/partners"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0A2240] bg-white border border-slate-300 hover:border-[#0A2240] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Handshake className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              <span>Partner With Us</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {cms.partners.slice(0, 3).map((partner) => (
              <div
                key={partner.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                  {partner.sector}
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#0A2240]">
                  {partner.name}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {partner.relationshipNote}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* H. Final Donation Call to Action */}
      <section className="py-16 sm:py-24 bg-[#0A2240] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F59E0B]">
            Stand With Children &amp; Families in Giharo
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight">
            Together, We Can Create More Opportunities for Every Child.
          </h2>
          <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl mx-auto">
            Every contribution helps strengthen sports training, safe learning spaces, creative arts workshops, and community peacebuilding for refugee and vulnerable youth.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <a
              href={primaryDonateUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_final_cta' })
              }
              className="inline-flex items-center justify-center gap-2 px-7 py-4 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] border border-[#F59E0B]/40 rounded-lg shadow-[0_12px_30px_-8px_rgba(21,128,61,0.6)] transition-colors whitespace-nowrap"
            >
              <span>SUPPORT GRSEI TODAY</span>
              <ExternalLink className="w-4 h-4 text-amber-200" aria-hidden="true" />
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-4 text-sm sm:text-base font-semibold text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Contact Our Team</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
