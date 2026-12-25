import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  HeartHandshake,
  UtensilsCrossed,
  Handshake,
  Users,
  Trophy,
  TrendingUp,
  Dribbble,
  Palette,
  Laptop,
  GraduationCap,
  Heart,
  Pin,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO, VERIFIED_IMPACT_STATS } from '../data/defaults';
import { isSafeHttpUrl } from '../lib/supabase';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { FestiveLights } from '../components/FestiveLights';
import { DiscoverMenuSlider } from '../components/DiscoverMenuSlider';

export function HomePage() {
  const { cms } = useCms();
  const hp = cms.homepage;

  const heroImg =
    hp.heroImageUrl && (isSafeHttpUrl(hp.heroImageUrl) || hp.heroImageUrl.startsWith('/'))
      ? hp.heroImageUrl
      : GENERATED_IMAGES.heroPitchUnity;

  const primaryDonateUrl = ORGANIZATION_INFO.globalGivingUrl;
  const publishedUpdates = (cms.homeUpdates || [])
    .filter((item) => item.published)
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    })
    .slice(0, 6);
  const homePartners = cms.partners || [];

  return (
    <>
      <SeoHead
        title="GRSEI – Empowering Young Lives. Building Peace."
        description="Support refugee and vulnerable children in Giharo, Burundi with a Christmas & New Year meal and year-round opportunity through sports, education, creative arts, and peacebuilding."
      />

      {/* Premium GRSEI Aurora Glass Hero */}
      <section className="grsei-home-hero relative isolate overflow-hidden text-white">
        <div className="absolute inset-0">
          <ResilientImage
            src={heroImg}
            alt="GRSEI children and young people taking part in sports and community activities in Giharo, Burundi"
            className="h-full w-full object-cover object-center"
            fallbackTitle="GRSEI Youth Sports and Community"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,7,28,.96)_0%,rgba(7,9,38,.78)_42%,rgba(7,9,38,.28)_100%)]" aria-hidden="true" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(5,7,28,.82)_0%,transparent_38%,rgba(5,7,28,.18)_100%)]" aria-hidden="true" />
          <div className="grsei-aurora-orb grsei-aurora-orb-pink" aria-hidden="true" />
          <div className="grsei-aurora-orb grsei-aurora-orb-blue" aria-hidden="true" />
          <div className="grsei-aurora-grid" aria-hidden="true" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-5 pb-8 pt-10 sm:px-8 sm:pt-14 lg:px-12 lg:pt-16">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(330px,.85fr)] lg:gap-10">
            <div className="max-w-3xl space-y-5 sm:space-y-6">
              <div className="grsei-hero-eyebrow inline-flex items-center gap-2 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-[.13em] sm:text-xs">
                <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee]" />
                Empowering Youth Through Sport, Education and Peace
              </div>

              <h1 className="max-w-3xl text-[2.55rem] font-extrabold leading-[1.03] tracking-[-.045em] text-white drop-shadow-[0_5px_28px_rgba(0,0,0,.45)] sm:text-6xl lg:text-[4.25rem]">
                Hope, Dignity &amp; <span className="grsei-neon-word">Peace</span> for Every Child.
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-blue-50/95 sm:text-base lg:text-lg">
                Community-led in Burundi — turning displacement into lasting opportunity through youth sports, education, creative talent, and compassionate care.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={primaryDonateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_hero_christmas' })}
                  className="grsei-neon-cta inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-white sm:px-6 sm:text-base"
                >
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  <span>Donate for Christmas &amp; New Year</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  to="/about"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-100/35 bg-slate-950/35 px-5 py-3.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.16)] backdrop-blur-xl transition hover:border-cyan-200/70 hover:bg-blue-950/65 sm:text-base"
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full border border-white/80"><ArrowRight className="h-3 w-3" /></span>
                  Our Story
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[560px] lg:min-h-[420px]">
              <div className="grsei-hero-photo-frame relative mx-auto h-[280px] w-[82%] overflow-hidden rounded-[2rem] sm:h-[390px] lg:h-[450px] lg:w-[88%]">
                <ResilientImage
                  src={GENERATED_IMAGES.sportAction}
                  alt="Young GRSEI participant taking part in a football activity"
                  className="h-full w-full object-cover object-center"
                  fallbackTitle="GRSEI Young Athlete"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080a2b]/65 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 rounded-full border border-white/25 bg-[#11164c]/65 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xl">
                  GRSEI · Giharo, Burundi
                </div>
              </div>

              <div className="pointer-events-none absolute -left-1 top-8 h-24 w-24 rounded-full bg-fuchsia-500/30 blur-3xl sm:h-36 sm:w-36" />
              <div className="pointer-events-none absolute -right-2 bottom-12 h-28 w-28 rounded-full bg-cyan-400/30 blur-3xl sm:h-40 sm:w-40" />

              <div className="grsei-impact-stack absolute -right-1 top-1/2 z-10 w-[48%] -translate-y-1/2 space-y-3 sm:-right-2 sm:w-[46%] lg:-right-5">
                {VERIFIED_IMPACT_STATS.map((stat, idx) => {
                  const StatIcon = idx === 0 ? Users : idx === 1 ? Trophy : TrendingUp;
                  return (
                    <div key={stat.id} className="grsei-impact-mini flex items-center gap-3 rounded-2xl p-3 sm:gap-4 sm:p-4">
                      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11 ${idx === 1 ? 'bg-fuchsia-500/20 text-fuchsia-200' : idx === 2 ? 'bg-cyan-400/20 text-cyan-200' : 'bg-violet-500/25 text-violet-100'}`}>
                        <StatIcon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xl font-extrabold leading-none tracking-tight text-white sm:text-2xl">{stat.value}</div>
                        <div className="mt-1 text-[9px] font-semibold leading-tight text-blue-50 sm:text-[11px]">{stat.label}</div>
                        <div className="mt-1 hidden text-[9px] leading-tight text-blue-100/75 sm:block">{stat.subtitle}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { title: 'Sport for Development', icon: Dribbble, to: '/our-work', tone: 'pink' },
              { title: 'Talent Development & Creative Arts', icon: Palette, to: '/our-work', tone: 'violet' },
              { title: 'Digital Skills & Technology', icon: Laptop, to: '/our-work', tone: 'blue' },
              { title: 'Education & Leadership', icon: GraduationCap, to: '/our-work', tone: 'pink' },
              { title: "Women’s Skills & Livelihoods", icon: Heart, to: '/our-work', tone: 'violet' },
              { title: 'Peacebuilding & Community Action', icon: Handshake, to: '/our-work', tone: 'blue' },
            ].map((item) => {
              const PillarIcon = item.icon;
              return (
                <Link key={item.title} to={item.to} className={`grsei-pillar-card grsei-pillar-${item.tone} group flex min-h-[94px] flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-center transition duration-300 hover:-translate-y-1 sm:min-h-[108px]`}>
                  <PillarIcon className="h-6 w-6 text-fuchsia-300 drop-shadow-[0_0_12px_rgba(217,70,239,.75)] transition group-hover:scale-110 sm:h-7 sm:w-7" aria-hidden="true" />
                  <span className="text-[11px] font-bold leading-snug text-white sm:text-xs">{item.title}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Christmas & New Year Food & Hope Appeal (Noël & Bonne Année) */}
      <section
        className="grsei-wash-seasonal text-white py-16 sm:py-24 overflow-hidden border-b border-amber-200/20"
        aria-label="Christmas and New Year Meal Appeal"
      >
        <div className="grsei-light-bokeh pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grsei-3d-stage">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="grsei-3d-media rounded-2xl overflow-hidden bg-[#06152B] aspect-[16/11]">
                <ResilientImage
                  src={GENERATED_IMAGES.academyCare}
                  alt="Youth sharing a nourishing community meal together at the GRSEI Academy dining hall in Giharo"
                  className="w-full h-full object-cover"
                  fallbackTitle="GRSEI Academy Community Meal"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#FDE68A]">
                <UtensilsCrossed className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>Seasonal Appeal · Noël &amp; Bonne Année</span>
              </p>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-white leading-[1.12]">
                Help Share a Warm Meal This Christmas &amp; New Year.
              </h2>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                This holiday season, many refugee and vulnerable children in Giharo deserve the joy of a nourishing plate and a welcoming table. Your gift helps provide festive meals for Christmas and the New Year—bringing warmth, dignity, and hope into the year ahead.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href={primaryDonateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_christmas_meal_appeal' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 text-sm sm:text-base font-semibold text-white bg-gradient-to-r from-[#15803D] to-[#0E6A31] hover:from-[#166534] hover:to-[#0A5325] border border-[#FDE68A]/50 rounded-xl shadow-[0_14px_32px_-8px_rgba(21,128,61,0.65)] transition-all whitespace-nowrap"
                >
                  <HeartHandshake className="w-4 h-4 text-amber-200" aria-hidden="true" />
                  <span>Give a Holiday Meal Now</span>
                  <ExternalLink className="w-4 h-4 text-amber-200" aria-hidden="true" />
                </a>

                <Link
                  to="/donate"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FDE68A] hover:text-white underline underline-offset-4 transition-colors"
                >
                  <span>See Donation Options (#80457)</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Concise Donor-Inspiring Story Snapshot */}
      <section className="grsei-wash-warm py-16 sm:py-24 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grsei-3d-stage">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D97706]">
                Why Donors Stand With GRSEI
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240] leading-tight">
                Born From Community. Built for Lasting Peace.
              </h2>
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-prose">
                In Giharo, Burundi, refugee and host-community children never lacked brilliance or courage—only safe spaces and steady support. Founded by Kwizera Sebastien, GRSEI brings youth together through football, learning, creative arts, and family resilience with clear safeguarding and direct community trust.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-5">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] rounded-xl shadow-[0_10px_24px_-10px_rgba(10,34,64,0.45)] transition-colors whitespace-nowrap"
                >
                  <span>Read Our Full Story</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/transparency"
                  className="text-sm font-semibold text-[#15803D] hover:text-[#0A2240] transition-colors"
                >
                  Safeguarding &amp; Transparency →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="grsei-3d-media aspect-[16/11] rounded-2xl overflow-hidden bg-white">
                <ResilientImage
                  src={GENERATED_IMAGES.educationLeadership}
                  alt="Founder Kwizera Sebastien mentoring young people inside the GRSEI Academy learning circle in Giharo"
                  className="w-full h-full object-cover"
                  fallbackTitle="GRSEI Youth Mentorship"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3b. Admin-Controlled Home Updates & Spotlight (aid received, featured people, announcements) */}
      {publishedUpdates.length > 0 && (
        <section
          className="py-16 sm:py-22 bg-white border-b border-slate-200/80"
          aria-label="Latest Updates and Spotlight"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#15803D]">
                  Latest From Giharo · Updates &amp; Spotlight
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240]">
                  Recent Support, Stories &amp; Milestones
                </h2>
              </div>
              <Link
                to="/news"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0072CE] hover:text-[#0A2240] transition-colors whitespace-nowrap"
              >
                <span>See All News</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div
              className={`grid grid-cols-1 gap-6 ${
                publishedUpdates.length === 1
                  ? 'max-w-3xl'
                  : publishedUpdates.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {publishedUpdates.map((item) => {
                const safeImg =
                  item.imageUrl &&
                  (isSafeHttpUrl(item.imageUrl) || item.imageUrl.startsWith('/'))
                    ? item.imageUrl
                    : null;
                const safeLink =
                  item.linkUrl &&
                  (isSafeHttpUrl(item.linkUrl) || item.linkUrl.startsWith('/'))
                    ? item.linkUrl
                    : null;

                return (
                  <article
                    key={item.id}
                    className="grsei-card-editorial rounded-2xl overflow-hidden flex flex-col bg-white border border-slate-200"
                  >
                    {safeImg && (
                      <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden">
                        <ResilientImage
                          src={safeImg}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={item.title}
                        />
                      </div>
                    )}
                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                          <span className="text-[#15803D]">{item.category || 'Update'}</span>
                          {item.pinned && (
                            <span className="inline-flex items-center gap-1 text-[#D97706]">
                              <Pin className="w-3 h-3" aria-hidden="true" />
                              Pinned
                            </span>
                          )}
                          {item.personOrTag && (
                            <span className="text-slate-500 normal-case tracking-normal font-medium">
                              · {item.personOrTag}
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#0A2240] leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                          {item.message}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                        <span className="text-slate-400">
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                        </span>
                        {safeLink && (
                          safeLink.startsWith('/') ? (
                            <Link
                              to={safeLink}
                              className="inline-flex items-center gap-1 font-semibold text-[#0072CE] hover:text-[#0A2240]"
                            >
                              <span>{item.linkLabel || 'Read More'}</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          ) : (
                            <a
                              href={safeLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#0072CE] hover:text-[#0A2240]"
                            >
                              <span>{item.linkLabel || 'Open Link'}</span>
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4. High-Quality 3D Right-to-Left Menu Slider */}
      <DiscoverMenuSlider />

      {/* 4b. Premium Collaboration & Trust — partner content remains admin-managed */}
      {homePartners.length > 0 && (
        <section
          className="relative isolate overflow-hidden border-y border-violet-300/15 bg-[#070611] py-20 sm:py-28 text-white"
          aria-label="Partners and Collaborating Organizations"
        >
          <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
            <div className="absolute -left-36 top-0 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-[110px]" />
            <div className="absolute -right-32 top-20 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
            <div className="absolute bottom-0 left-1/3 h-72 w-96 rounded-full bg-violet-600/10 blur-[100px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.10)_0.7px,transparent_0.7px)] [background-size:22px_22px] opacity-[0.12]" />
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 flex flex-col gap-7 lg:mb-14 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-300/25 bg-white/[0.06] px-4 py-2 shadow-[0_0_30px_rgba(217,70,239,0.10)] backdrop-blur-xl">
                  <span className="h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.9)]" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-fuchsia-200">
                    Collaboration &amp; Trust
                  </span>
                </div>
                <h2 className="max-w-3xl text-3xl font-semibold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Stronger Together.{" "}
                  <span className="bg-gradient-to-r from-fuchsia-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
                    Creating Lasting Impact.
                  </span>
                </h2>
                <p className="max-w-2xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
                  Partners &amp; Collaborating Organizations
                  <span className="mt-2 block text-sm leading-6 text-slate-400 sm:text-base">
                    Organizations and networks standing alongside GRSEI to uplift refugee and vulnerable children, youth, and families in Giharo.
                  </span>
                </p>
              </div>

              <Link
                to="/partners"
                className="group inline-flex min-h-12 shrink-0 items-center justify-center gap-3 self-start rounded-xl border border-fuchsia-300/30 bg-gradient-to-r from-fuchsia-600 via-violet-600 to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-[0_12px_35px_-12px_rgba(192,38,211,0.75)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_42px_-10px_rgba(59,130,246,0.55)] focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070611]"
              >
                <Handshake className="h-4 w-4" aria-hidden="true" />
                <span>Explore Our Partners</span>
                <ExternalLink className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {homePartners.map((partner) => {
                const safeLogo =
                  partner.logoUrl &&
                  (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/'))
                    ? partner.logoUrl
                    : null;
                const safeSite =
                  partner.website && isSafeHttpUrl(partner.website)
                    ? partner.website
                    : null;

                return (
                  <article
                    key={partner.id}
                    className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.10] via-[#17102b]/90 to-[#0b1025]/95 p-6 shadow-[0_18px_55px_-28px_rgba(0,0,0,0.9)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-fuchsia-300/40 hover:shadow-[0_24px_65px_-28px_rgba(168,85,247,0.45)] sm:p-7"
                  >
                    <div className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full bg-violet-500/10 blur-3xl transition duration-500 group-hover:bg-fuchsia-500/20" aria-hidden="true" />
                    <div className="relative space-y-5">
                      <div className="flex items-center gap-4">
                        <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/[0.08] p-3 shadow-inner shadow-white/5">
                          {safeLogo ? (
                            <img
                              src={safeLogo}
                              alt={`${partner.name} logo`}
                              className="h-full w-full object-contain"
                              loading="lazy"
                            />
                          ) : (
                            <Handshake className="h-7 w-7 text-violet-200" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300/90">
                            GRSEI Partner
                          </p>
                          <h3 className="break-words text-lg font-semibold leading-snug text-white sm:text-xl">
                            {partner.name}
                          </h3>
                          <p className="mt-1 truncate text-xs font-medium text-fuchsia-200">
                            {partner.sector}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm leading-7 text-slate-300">
                        {partner.relationshipNote}
                      </p>
                    </div>

                    {safeSite ? (
                      <a
                        href={safeSite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative mt-6 inline-flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm font-semibold text-cyan-200 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300"
                      >
                        <span>Visit organization website</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-cyan-200/20 bg-cyan-300/10 transition duration-300 group-hover:translate-x-1 group-hover:bg-fuchsia-400/20">
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </a>
                    ) : (
                      <div className="mt-6 border-t border-white/10 pt-4 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                        Building opportunities together
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-5 text-center backdrop-blur-lg sm:flex-row sm:text-left">
              <p className="text-sm leading-6 text-slate-300">
                Interested in standing with young people and families in Giharo?
              </p>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 text-sm font-bold text-fuchsia-200 transition-colors hover:text-white"
              >
                Start a conversation <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 5. Quiet, Prestigious Closing Invitation for Donors & Grantmakers */}
      <section className="relative grsei-wash-seasonal text-white overflow-hidden">
        <FestiveLights variant="section" className="pt-1" />
        <div className="grsei-light-bokeh pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22 text-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
            Joyeux Noël &amp; Bonne Année · Partner With Hope
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight">
            One Generous Act Lights Up an Entire Year.
          </h2>
          <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl mx-auto">
            Whether funding a festive meal, equipping youth athletes, or exploring an institutional grant partnership, your trust strengthens families in Giharo.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <a
              href={primaryDonateUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_final_cta' })
              }
              className="inline-flex items-center justify-center gap-2 px-7 py-4 text-sm sm:text-base font-semibold text-[#041022] bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706] hover:brightness-105 rounded-xl shadow-[0_14px_32px_-8px_rgba(245,158,11,0.6)] transition-all whitespace-nowrap"
            >
              <span>Support GRSEI on GlobalGiving</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-4 text-sm sm:text-base font-semibold text-white border border-white/30 hover:bg-white/10 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Discuss a Grant or Partnership</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
