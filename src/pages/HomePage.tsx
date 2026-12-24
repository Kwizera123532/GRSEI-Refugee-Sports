import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  HeartHandshake,
  UtensilsCrossed,
  ShieldCheck,
  Handshake,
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

      {/* 1. Ultra-Crisp 3D Hero with Subtle Warm Festive Lights */}
      <section className="relative bg-[#041022] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={heroImg}
            alt="Refugee and host-community youth gathered together on the GRSEI pitch in Giharo, Burundi"
            className="w-full h-full object-cover object-center scale-[1.02]"
            fallbackTitle="GRSEI Youth Sports & Peacebuilding"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#041022]/94 via-[#06152B]/78 to-[#06152B]/35"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#041022]/85 via-transparent to-[#041022]/40"
            aria-hidden="true"
          />
          <div className="grsei-light-bokeh absolute inset-0 opacity-75" aria-hidden="true" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center grsei-3d-stage">
            <div className="lg:col-span-7 space-y-6 grsei-reveal">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
                Giharo, Burundi · Grassroots Humanitarian Initiative
              </p>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[4rem] font-semibold tracking-tight leading-[1.06] text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.45)]">
                Hope, Dignity &amp; Peace for Every Child.
              </h1>

              <p className="text-base sm:text-lg text-slate-100/95 leading-relaxed max-w-xl">
                Community-led in Burundi—turning displacement into lasting opportunity through youth sports, education, creative talent, and compassionate care.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href={primaryDonateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_hero_christmas' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 text-sm sm:text-base font-semibold text-[#041022] bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706] hover:brightness-105 rounded-xl shadow-[0_14px_34px_-10px_rgba(245,158,11,0.75)] transition-all duration-150 whitespace-nowrap"
                >
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  <span>Donate for Christmas &amp; New Year</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>

                <Link
                  to="/about"
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 text-sm sm:text-base font-semibold text-white border border-white/35 bg-white/10 hover:bg-white hover:text-[#0A2240] backdrop-blur-md rounded-xl transition-all duration-150 whitespace-nowrap"
                >
                  <span>Our Story</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* 3D Floating Glass Impact Panel */}
            <div className="lg:col-span-5">
              <div className="grsei-3d-glass rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FDE68A]">
                    Verified Reach
                  </p>
                  <ShieldCheck className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                </div>

                <div className="space-y-5 divide-y divide-white/12">
                  {VERIFIED_IMPACT_STATS.map((stat, idx) => (
                    <div key={stat.id} className={idx === 0 ? '' : 'pt-4'}>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-serif text-3xl sm:text-4xl font-semibold text-white tabular-nums tracking-tight">
                          {stat.value}
                        </span>
                        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300 text-right">
                          {stat.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                        {stat.subtitle}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-white/15">
                  <Link
                    to="/impact"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A] hover:text-white transition-colors"
                  >
                    <span>Explore full impact report in menu</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <FestiveLights variant="section" className="relative z-10 pb-1" />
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

      {/* 4b. Collaborating Organizations & Partners (Self-managed via Admin) */}
      {homePartners.length > 0 && (
        <section
          className="py-16 sm:py-22 bg-[#FAF8F5] border-t border-slate-200/80"
          aria-label="Partners and Collaborating Organizations"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D97706]">
                  Collaboration &amp; Trust
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240]">
                  Partners &amp; Collaborating Organizations
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  Organizations and networks standing alongside GRSEI to uplift refugee and vulnerable children, youth, and families in Giharo.
                </p>
              </div>
              <Link
                to="/partners"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0A2240] bg-white border border-slate-300 hover:border-[#0A2240] rounded-xl transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <Handshake className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                <span>View Partners &amp; Collaborate</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                  <div
                    key={partner.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition-shadow"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden p-1.5 shrink-0">
                          {safeLogo ? (
                            <img
                              src={safeLogo}
                              alt={`${partner.name} logo`}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Handshake className="w-6 h-6 text-[#0A2240]/60" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-serif text-lg font-semibold text-[#0A2240] truncate">
                            {partner.name}
                          </h3>
                          <p className="text-xs font-medium text-[#15803D] truncate">
                            {partner.sector}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {partner.relationshipNote}
                      </p>
                    </div>

                    {safeSite && (
                      <a
                        href={safeSite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0072CE] hover:text-[#0A2240] pt-2 border-t border-slate-100"
                      >
                        <span>Visit Website</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })}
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
