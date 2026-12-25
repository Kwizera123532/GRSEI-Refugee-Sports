import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, ExternalLink, Handshake } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO, VERIFIED_IMPACT_STATS } from '../data/defaults';
import { isSafeHttpUrl } from '../lib/supabase';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

const FOCUS_AREAS = [
  {
    title: 'Sport for Development',
    image: GENERATED_IMAGES.sportTraining,
    to: '/our-work#sport-for-development',
    alt: 'Young athletes training together on a football field in Giharo',
  },
  {
    title: 'Creative Arts & Talent',
    image: GENERATED_IMAGES.culturalDance,
    to: '/our-work#talent-development-and-creative-arts',
    alt: 'Youth celebrating culture through dance and music',
  },
  {
    title: 'Digital Skills & Tech',
    image: GENERATED_IMAGES.digitalSkills,
    to: '/our-work#digital-skills-and-technology',
    alt: 'Young people developing practical digital literacy skills',
  },
  {
    title: 'Education & Leadership',
    image: GENERATED_IMAGES.youthClassroom,
    to: '/our-work#education-and-leadership',
    alt: 'Students engaged in classroom learning and mentorship',
  },
  {
    title: "Women's Livelihoods",
    image: GENERATED_IMAGES.womensSkills,
    to: '/our-work#womens-skills-and-livelihoods',
    alt: 'Women building practical skills for family resilience',
  },
  {
    title: 'Peacebuilding',
    image: GENERATED_IMAGES.peacebuilding,
    to: '/our-work#peacebuilding-and-community-action',
    alt: 'Refugee and host-community youth united in peacebuilding activities',
  },
  {
    title: 'Child & Family Support',
    image: GENERATED_IMAGES.childrenNotebooks,
    to: '/impact',
    alt: 'Children smiling with learning notebooks and school supplies',
  },
  {
    title: 'Talent Unbound',
    image: GENERATED_IMAGES.sportWarmup,
    to: '/talent-unbound',
    alt: 'Young creators showcasing their talents with GRSEI Talent Unbound',
  },
];

const CORE_PRINCIPLES = [
  {
    title: 'Transparency & Direct Impact',
    description:
      'Every donation made through GlobalGiving Project #80457 goes directly toward equipment, mentorship, learning materials, and community activities with clear reporting.',
  },
  {
    title: 'Community Involvement',
    description:
      'Refugee and host-community parents, coaches, teachers, and youth leaders shape our activities from the ground up so every programme responds to real local priorities.',
  },
  {
    title: 'Cultivating Local Capacity',
    description:
      'We invest in youth coaching, digital literacy, creative expression, and women’s skills so families build lasting dignity and self-reliance long after an event concludes.',
  },
];

export function HomePage() {
  const { cms } = useCms();
  const hp = cms.homepage;
  const heroImg =
    hp.heroImageUrl && (isSafeHttpUrl(hp.heroImageUrl) || hp.heroImageUrl.startsWith('/'))
      ? hp.heroImageUrl
      : GENERATED_IMAGES.heroPitchUnity;
  const donateUrl = ORGANIZATION_INFO.globalGivingUrl;

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const slideCount = 2;

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slideCount);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const goPrev = () => setActiveSlide((prev) => (prev - 1 + slideCount) % slideCount);
  const goNext = () => setActiveSlide((prev) => (prev + 1) % slideCount);

  const updates = (cms.homeUpdates || [])
    .filter((item) => item.published)
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    })
    .slice(0, 3);

  const partners = cms.partners || [];
  const featuredPartners = partners.filter((p) =>
    ['ref-unhcr', 'ref-global-compact-on-refugees'].includes(p.id)
  );
  const otherPartners = partners.filter(
    (p) => !['ref-unhcr', 'ref-global-compact-on-refugees'].includes(p.id)
  );

  return (
    <div className="bg-white text-[#2D2636]">
      <SeoHead
        title="GRSEI | Empowering Young Lives. Building Peace."
        description="GRSEI is a community-led nonprofit initiative in Giharo, Burundi empowering refugee and host-community children, youth, and families through sport, education, creative arts, digital skills, and peacebuilding."
      />

      {/* 1. Full-Width Hero Carousel (Luena Foundation Plum-Violet Rhythm) */}
      <section
        className="relative bg-[#5B4573] text-white overflow-hidden"
        aria-roledescription="carousel"
        aria-label="Featured GRSEI highlights"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {activeSlide === 0 ? (
          <div className="max-w-[1280px] mx-auto px-6 sm:px-12 lg:px-16 py-16 sm:py-20 lg:py-24 min-h-[480px] lg:min-h-[560px] flex items-center">
            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                <h1 className="text-[2.25rem] sm:text-[3rem] lg:text-[3.75rem] font-extrabold uppercase leading-[1.06] tracking-[0.01em] text-white">
                  Explore Our Impact &amp; Mission
                </h1>
                <p className="text-base sm:text-lg text-white/90 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  Community-led sport, education, creative arts, and digital skills empowering
                  refugee and host-community youth in Giharo, Burundi.
                </p>
                <div className="flex flex-wrap justify-center lg:justify-start gap-3 pt-1">
                  <Link
                    to="/impact"
                    className="inline-flex items-center justify-center px-7 py-3 text-sm font-semibold text-white border-2 border-white hover:bg-white hover:text-[#36213E] transition-colors whitespace-nowrap"
                  >
                    View Report
                  </Link>
                  <a
                    href={donateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_hero_slide1' })
                    }
                    className="inline-flex items-center justify-center px-7 py-3 text-sm font-semibold text-[#36213E] bg-white border-2 border-white hover:bg-[#EFEBF3] transition-colors whitespace-nowrap"
                  >
                    Support Our Mission
                  </a>
                </div>
              </div>

              {/* Right Crisp Editorial Showcase Card (mirrors Luena screenshot composition) */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="w-full max-w-[330px] bg-[#2D3E50] shadow-2xl overflow-hidden border border-white/15">
                  <div className="bg-[#5FA8D3] p-4 pb-3 flex gap-3 items-stretch">
                    <div className="w-2/3 aspect-[4/4.2] bg-white overflow-hidden border border-white">
                      <ResilientImage
                        src={GENERATED_IMAGES.childrenNotebooks}
                        alt="Smiling children supported by GRSEI learning programs"
                        className="w-full h-full object-cover"
                        fallbackTitle="GRSEI Impact Report"
                      />
                    </div>
                    <div className="w-1/3 flex flex-col justify-center text-white text-left pl-1">
                      <span className="text-2xl font-extrabold leading-none tabular-nums">
                        {new Date().getFullYear()}
                      </span>
                      <span className="mt-1.5 text-sm font-semibold text-[#FDE68A] leading-tight">
                        impact
                        <br />
                        overview
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-[#84C5BE]" />
                  <div className="h-1.5 bg-[#F2C14E]" />
                  <div className="h-1.5 bg-[#E07A5F]" />
                  <div className="px-5 py-5 bg-[#2B3A42] flex items-center gap-3.5">
                    <span className="inline-flex items-center justify-center bg-white p-1.5 shrink-0">
                      <img
                        src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
                        alt="GRSEI emblem"
                        className="w-10 h-10 object-contain"
                      />
                    </span>
                    <div className="text-left">
                      <span className="block text-xl font-extrabold tracking-tight text-white leading-none">
                        GRSEI
                      </span>
                      <span className="block text-xs text-white/80 mt-1">
                        Giharo, Burundi
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative min-h-[480px] lg:min-h-[560px] flex items-center">
            <div className="absolute inset-0">
              <ResilientImage
                src={heroImg}
                alt="Refugee and host-community youth playing football together in Giharo, Burundi"
                className="w-full h-full object-cover object-center"
                fallbackTitle="GRSEI Community Sports in Giharo"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#25152C]/90 via-[#36213E]/70 to-[#36213E]/35" />
            </div>
            <div className="relative z-10 w-full max-w-[1280px] mx-auto px-6 sm:px-12 lg:px-16 py-16 sm:py-20 lg:py-24">
              <div className="max-w-2xl space-y-6">
                <h1 className="text-[2.25rem] sm:text-[3rem] lg:text-[3.75rem] font-extrabold uppercase leading-[1.06] text-white">
                  Empowering Young Lives. Building Peace.
                </h1>
                <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl">
                  Through sport, education, creative arts, and digital skills, GRSEI stands beside
                  refugee and host-community families to create dignity and lasting opportunity.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href={donateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_hero_slide2' })
                    }
                    className="inline-flex items-center justify-center px-7 py-3 text-sm font-semibold text-[#36213E] bg-white border-2 border-white hover:bg-[#EFEBF3] transition-colors whitespace-nowrap"
                  >
                    Donate Now
                  </a>
                  <Link
                    to="/about"
                    className="inline-flex items-center justify-center px-7 py-3 text-sm font-semibold text-white border-2 border-white hover:bg-white hover:text-[#36213E] transition-colors whitespace-nowrap"
                  >
                    Learn More
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Carousel Prev / Next Arrows */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 flex items-center justify-center text-white/80 hover:text-white hover:bg-black/20 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 flex items-center justify-center text-white/80 hover:text-white hover:bg-black/20 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-7 h-7" />
        </button>

        {/* Minimal Slide Indicators */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {[0, 1].map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Show slide ${idx + 1}`}
              className={`h-2 transition-all cursor-pointer ${
                activeSlide === idx ? 'w-7 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 2. Solid Belief Statement Strip */}
      <section className="bg-[#4B3960] text-white border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <h2 className="text-xl sm:text-2xl lg:text-[1.75rem] font-bold leading-snug text-white max-w-5xl">
            We hold the simple belief that all children should have the basic human right to a
            happy, healthy, secure childhood and a future full of promise.
          </h2>
        </div>
      </section>

      {/* 3. Split Narrative: How Can We Make This Happen? */}
      <section className="bg-white py-16 sm:py-20 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="space-y-5">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#2D2636] leading-tight">
                How can we make this happen?
              </h2>
              <p className="text-base sm:text-[17px] leading-[1.8] text-[#5E5569] max-w-prose">
                By working side-by-side with refugee and host-community families in Giharo, Burundi,
                we build safe spaces where children can learn, play football, discover their
                creative gifts, and grow in confidence. Our model is rooted in trust, dignity, and
                practical action led by the people who know their community best.
              </p>
              <p className="text-xl sm:text-2xl font-bold text-[#2D2636] pt-1">
                We call this{' '}
                <Link
                  to="/about"
                  className="text-[#5B4573] underline decoration-[#5B4573] decoration-2 underline-offset-4 hover:text-[#36213E]"
                >
                  Local Humanitarianism
                </Link>
                .
              </p>
            </div>
            <div className="overflow-hidden bg-[#F6F4F8]">
              <ResilientImage
                src={GENERATED_IMAGES.educationLeadership}
                alt="Young people participating in GRSEI learning and mentorship in Giharo"
                className="w-full aspect-[4/3] object-cover"
                fallbackTitle="GRSEI Community-Led Action"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Our Focus Areas (4x2 Portrait Image-Box Grid) */}
      <section className="bg-white pb-16 sm:pb-20 lg:pb-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#2D2636] text-center mb-10 sm:mb-12">
            Our Focus Areas
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {FOCUS_AREAS.map((area) => (
              <Link
                key={area.title}
                to={area.to}
                className="group relative block aspect-[4/5] overflow-hidden bg-[#36213E]"
              >
                <ResilientImage
                  src={area.image}
                  alt={area.alt}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  fallbackTitle={area.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-center">
                  <span className="block text-sm sm:text-base lg:text-lg font-bold text-white leading-snug">
                    {area.title}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Our Impact Band (Real Verified GRSEI Counters) */}
      <section className="bg-[#4E3B63] text-white py-16 sm:py-20 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-12">Our Impact</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12 mb-12">
            {VERIFIED_IMPACT_STATS.map((stat) => (
              <div key={stat.id} className="space-y-2.5 px-4">
                <p className="text-5xl sm:text-6xl font-extrabold text-white tabular-nums tracking-tight">
                  {stat.value}
                </p>
                <p className="text-sm font-bold uppercase tracking-[0.1em] text-[#EFEBF3]">
                  {stat.label}
                </p>
                <p className="text-sm text-white/80 max-w-xs mx-auto leading-relaxed">
                  {stat.subtitle}
                </p>
              </div>
            ))}
          </div>
          <Link
            to="/impact"
            className="inline-flex items-center justify-center px-7 py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-white border-2 border-white hover:bg-white hover:text-[#36213E] transition-colors"
          >
            Learn More About Our Partners &amp; Projects
          </Link>
        </div>
      </section>

      {/* 6. Three Alternating Full-Width 50/50 Editorial Split Bands */}
      <section aria-label="Our approach and story">
        {/* Split 1: Photo Left / Deep Plum Right */}
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="min-h-[300px] lg:min-h-[440px] overflow-hidden bg-[#EFEBF3]">
            <ResilientImage
              src={GENERATED_IMAGES.academyCare}
              alt="Children and mentors gathering during a GRSEI youth programme"
              className="w-full h-full object-cover"
              fallbackTitle="Why Our Work Matters"
            />
          </div>
          <div className="bg-[#36213E] text-white px-6 sm:px-12 lg:px-16 py-14 lg:py-20 flex flex-col justify-center">
            <div className="max-w-lg space-y-4">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
                Creating Safe Spaces for Every Young Person
              </h2>
              <p className="text-base leading-[1.75] text-white/85">
                Growing up displaced interrupts education, friendships, and opportunity. In Giharo,
                GRSEI bridges that gap with consistent football sessions, learning support, and
                protective mentorship where children feel seen, safe, and valued.
              </p>
              <div className="pt-2">
                <Link
                  to="/our-work"
                  className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.08em] text-white underline underline-offset-4 hover:text-[#E5DDF0]"
                >
                  <span>Explore Our Work</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Split 2: Plum Left / Photo Right */}
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="bg-[#5B4573] text-white px-6 sm:px-12 lg:px-16 py-14 lg:py-20 flex flex-col justify-center order-2 lg:order-1">
            <div className="max-w-lg space-y-4 lg:ml-auto">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
                Led by Community Voices. Built for Lasting Peace.
              </h2>
              <p className="text-base leading-[1.75] text-white/90">
                When refugee and host-community youth share the same pitch, classroom, and creative
                stage, barriers turn into teamwork. Every tournament, workshop, and showcase helps
                nurture mutual respect across families.
              </p>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.08em] text-white underline underline-offset-4 hover:text-[#E5DDF0]"
                >
                  <span>Read Our Story</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
          <div className="min-h-[300px] lg:min-h-[440px] overflow-hidden bg-[#EFEBF3] order-1 lg:order-2">
            <ResilientImage
              src={GENERATED_IMAGES.sportAction}
              alt="Youth playing competitive football with teamwork and energy"
              className="w-full h-full object-cover"
              fallbackTitle="Community-Led Sport for Peace"
            />
          </div>
        </div>

        {/* Split 3: Photo Left / Deepest Plum Right */}
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="min-h-[300px] lg:min-h-[440px] overflow-hidden bg-[#EFEBF3]">
            <ResilientImage
              src={GENERATED_IMAGES.communityGathering}
              alt="Families and youth taking part in a GRSEI community gathering"
              className="w-full h-full object-cover"
              fallbackTitle="Join GRSEI"
            />
          </div>
          <div className="bg-[#2B1B33] text-white px-6 sm:px-12 lg:px-16 py-14 lg:py-20 flex flex-col justify-center">
            <div className="max-w-lg space-y-4">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
                Stand With Giharo’s Next Generation
              </h2>
              <p className="text-base leading-[1.75] text-white/85">
                Whether you donate through our verified GlobalGiving project, partner on a youth
                initiative, or share our mission with your network, your support directly unlocks
                new opportunities for children and families.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={donateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_split_cta' })
                  }
                  className="inline-flex items-center justify-center px-6 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#36213E] bg-white hover:bg-[#EFEBF3] transition-colors"
                >
                  Donate Now
                </a>
                <Link
                  to="/partners"
                  className="inline-flex items-center justify-center px-6 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-white border border-white/80 hover:bg-white hover:text-[#36213E] transition-colors"
                >
                  Partner With Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Our Programs (2-Column Spacious Editorial Grid) */}
      <section className="bg-white py-16 sm:py-20 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 space-y-3">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#2D2636]">Our Programs</h2>
            <p className="text-base text-[#5E5569] leading-relaxed">
              Six connected programmes helping refugee and host-community children, youth, and women
              learn, create, and thrive together.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
            {cms.programmes.map((prog) => {
              const img =
                prog.image && (isSafeHttpUrl(prog.image) || prog.image.startsWith('/'))
                  ? prog.image
                  : GENERATED_IMAGES.sportTraining;
              return (
                <article key={prog.id} className="group flex flex-col border-b border-[#E5E0EA] pb-8">
                  <Link
                    to={`/our-work#${prog.slug}`}
                    className="block aspect-[16/10] overflow-hidden bg-[#F6F4F8] mb-5"
                  >
                    <ResilientImage
                      src={img}
                      alt={prog.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      fallbackTitle={prog.title}
                    />
                  </Link>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5B4573] mb-2">
                    {prog.audience || 'GRSEI Programme'}
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#2D2636] mb-2">
                    <Link to={`/our-work#${prog.slug}`} className="hover:text-[#5B4573]">
                      {prog.title}
                    </Link>
                  </h3>
                  <p className="text-sm sm:text-base text-[#5E5569] leading-relaxed mb-4 flex-1">
                    {prog.shortSummary}
                  </p>
                  <Link
                    to={`/our-work#${prog.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#36213E] underline underline-offset-4 hover:text-[#5B4573] w-fit"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Latest News & Updates */}
      {updates.length > 0 && (
        <section className="bg-[#F6F4F8] py-16 sm:py-20 border-y border-[#E5E0EA]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#2D2636]">
                  Latest News &amp; Updates
                </h2>
              </div>
              <Link
                to="/news"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#36213E] underline underline-offset-4 hover:text-[#5B4573]"
              >
                <span>View All News</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {updates.map((item) => {
                const image =
                  item.imageUrl && (isSafeHttpUrl(item.imageUrl) || item.imageUrl.startsWith('/'))
                    ? item.imageUrl
                    : null;
                const link =
                  item.linkUrl && (isSafeHttpUrl(item.linkUrl) || item.linkUrl.startsWith('/'))
                    ? item.linkUrl
                    : null;
                return (
                  <article
                    key={item.id}
                    className="bg-white border border-[#E5E0EA] flex flex-col overflow-hidden"
                  >
                    {image && (
                      <div className="aspect-[16/10] overflow-hidden bg-[#EFEBF3]">
                        <ResilientImage
                          src={image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={item.title}
                        />
                      </div>
                    )}
                    <div className="p-6 flex flex-col flex-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5B4573] mb-2">
                        {item.category || 'Community Update'}
                      </p>
                      <h3 className="text-lg font-bold text-[#2D2636] mb-2 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#5E5569] leading-relaxed mb-4 flex-1">
                        {item.message}
                      </p>
                      {link &&
                        (link.startsWith('/') ? (
                          <Link
                            to={link}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#36213E] underline underline-offset-4 hover:text-[#5B4573] w-fit"
                          >
                            <span>{item.linkLabel || 'Read More'}</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#36213E] underline underline-offset-4 hover:text-[#5B4573] w-fit"
                          >
                            <span>{item.linkLabel || 'Read More'}</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 9. A Focus On What Matters */}
      <section className="bg-white py-16 sm:py-20 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[4/5] overflow-hidden bg-[#F6F4F8]">
                <ResilientImage
                  src={GENERATED_IMAGES.womensLivelihoods}
                  alt="Community members collaborating in Giharo, Burundi"
                  className="w-full h-full object-cover"
                  fallbackTitle="A Focus On What Matters"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-8">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#2D2636]">
                A Focus On What Matters
              </h2>
              <div className="divide-y divide-[#E5E0EA] border-y border-[#E5E0EA]">
                {CORE_PRINCIPLES.map((item, idx) => (
                  <div key={item.title} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-1 text-sm font-bold text-[#5B4573] tabular-nums">
                      0{idx + 1}.
                    </div>
                    <div className="sm:col-span-11 space-y-1.5">
                      <h3 className="text-lg sm:text-xl font-bold text-[#2D2636]">{item.title}</h3>
                      <p className="text-sm sm:text-base text-[#5E5569] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Partners & Shared Commitments */}
      {partners.length > 0 && (
        <section className="bg-[#F6F4F8] py-16 sm:py-20 border-t border-[#E5E0EA]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#2D2636]">
                Working Together for Refugee Inclusion
              </h2>
              <p className="text-base text-[#5E5569] leading-relaxed">
                GRSEI values constructive cooperation and shared commitments that strengthen
                dignity, protection, and opportunity for refugees and host communities.
              </p>
            </div>

            {featuredPartners.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-8">
                {featuredPartners.map((partner) => {
                  const logo =
                    partner.logoUrl &&
                    (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/'))
                      ? partner.logoUrl
                      : null;
                  const site = partner.website && isSafeHttpUrl(partner.website) ? partner.website : null;
                  return (
                    <article
                      key={partner.id}
                      className="bg-white border border-[#E5E0EA] p-8 flex flex-col items-center text-center"
                    >
                      <div className="h-24 w-full flex items-center justify-center mb-5">
                        {logo ? (
                          <img
                            src={logo}
                            alt={`${partner.name} logo`}
                            loading="lazy"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center bg-[#F6F4F8] border border-dashed border-[#C9C1D4] text-xs font-semibold uppercase tracking-[0.08em] text-[#5E5569]">
                            {partner.id === 'ref-unhcr'
                              ? 'UNHCR · Authorized Initiative Use'
                              : 'Global Compact on Refugees'}
                          </div>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-[#2D2636] mb-2">{partner.name}</h3>
                      <p className="text-sm text-[#5E5569] leading-relaxed flex-1">
                        {partner.relationshipNote}
                      </p>
                      {site && (
                        <a
                          href={site}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#36213E] underline underline-offset-4 hover:text-[#5B4573]"
                        >
                          <span>Official website</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {otherPartners.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {otherPartners.map((partner) => {
                  const logo =
                    partner.logoUrl &&
                    (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/'))
                      ? partner.logoUrl
                      : null;
                  return (
                    <article
                      key={partner.id}
                      className="bg-white border border-[#E5E0EA] p-6 flex items-start gap-4"
                    >
                      <div className="w-14 h-14 bg-[#F6F4F8] flex items-center justify-center shrink-0">
                        {logo ? (
                          <img
                            src={logo}
                            alt={`${partner.name} logo`}
                            loading="lazy"
                            className="max-h-12 max-w-12 object-contain"
                          />
                        ) : (
                          <Handshake className="w-6 h-6 text-[#5B4573]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#2D2636]">{partner.name}</h3>
                        {partner.sector && (
                          <p className="text-xs font-medium text-[#5B4573] mt-0.5">
                            {partner.sector}
                          </p>
                        )}
                        {partner.relationshipNote && (
                          <p className="text-xs text-[#5E5569] leading-relaxed mt-2">
                            {partner.relationshipNote}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="mt-10 text-center">
              <Link
                to="/partners"
                className="inline-flex items-center justify-center px-6 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#36213E] border-2 border-[#36213E] hover:bg-[#36213E] hover:text-white transition-colors"
              >
                View Partnership Information
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 11. Donation Callout Band (GlobalGiving #80457) */}
      <section className="bg-white py-16 sm:py-20 lg:py-24 border-t border-[#E5E0EA]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden bg-[#F6F4F8]">
                <ResilientImage
                  src={GENERATED_IMAGES.jerseysUnpack}
                  alt="Families and children receiving sports jerseys through GRSEI"
                  className="w-full h-full object-cover"
                  fallbackTitle="Hope Through Sports"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#2D2636] leading-tight">
                Hope Through Sports Begins with You
              </h2>
              <p className="text-base text-[#5E5569] leading-[1.75] max-w-2xl">
                Your gift directly supports GRSEI’s verified{' '}
                <strong className="text-[#2D2636]">
                  GlobalGiving Project #{ORGANIZATION_INFO.globalGivingProjectId}
                </strong>{' '}
                — equipping children and youth in Giharo, Burundi with football gear, mentorship,
                learning supplies, and safe spaces to grow in peace.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <img
                  src="/assets/aistudio/vetted-large_8f4a37b7.png"
                  alt="GlobalGiving Vetted Organization"
                  className="h-14 w-auto object-contain"
                  loading="lazy"
                />
                <img
                  src="/assets/aistudio/topRanked-large_9d1852aa.png"
                  alt="GlobalGiving Top Ranked"
                  className="h-14 w-auto object-contain"
                  loading="lazy"
                />
                <img
                  src="/assets/aistudio/effectiveNonprofit-large_dc745fe5.png"
                  alt="GlobalGiving Effective Organization"
                  className="h-14 w-auto object-contain"
                  loading="lazy"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={donateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'home_closing_cta' })
                  }
                  className="inline-flex items-center justify-center px-7 py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-white bg-[#36213E] hover:bg-[#4A355E] transition-colors"
                >
                  Donate
                </a>
                <Link
                  to="/donate"
                  className="inline-flex items-center justify-center px-6 py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#36213E] border-2 border-[#36213E] hover:bg-[#F6F4F8] transition-colors"
                >
                  More Ways to Give
                </Link>
                <Link
                  to="/our-work"
                  className="inline-flex items-center justify-center px-6 py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#36213E] border-2 border-[#36213E] hover:bg-[#F6F4F8] transition-colors"
                >
                  See Our Projects
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
