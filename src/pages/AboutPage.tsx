import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, ShieldCheck, HeartHandshake, ExternalLink } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO } from '../data/defaults';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { trackDonationCheckoutInitiated, trackEmailClick, trackWhatsAppClick } from '../lib/googleAds';

const CORE_VALUES = [
  {
    title: 'Dignity & Inclusion',
    description:
      'Every child, young person, and woman—displaced or from the host community—is welcomed with respect and equal opportunity.',
  },
  {
    title: 'Community Ownership',
    description:
      'Programmes are shaped alongside families, youth mentors, coaches, and community elders in Giharo rather than imposed from afar.',
  },
  {
    title: 'Accountability & Safeguarding',
    description:
      'We uphold clear child-safe practices, transparent programme reporting, and faithful stewardship of every supporter resource.',
  },
  {
    title: 'Peace Through Shared Action',
    description:
      'Play, creative expression, and practical learning bridge cultural divides and build daily trust across neighborhoods.',
  },
];

export function AboutPage() {
  const { cms } = useCms();
  const about = cms.about;
  const site = cms.siteSettings;
  const storyImg = about?.storyImageUrl || GENERATED_IMAGES.educationLeadership;
  const founderPhoto = about?.founderPhotoUrl || GENERATED_IMAGES.sportTraining;

  return (
    <>
      <SeoHead
        title="About Us – Mission, Vision & Leadership | GRSEI"
        description="Learn about GRSEI – Giharo Refugee Sports & Entertainment Initiative, empowering refugee and vulnerable children, youth, women, and families in Burundi."
      />

      {/* Page Header */}
      <section className="bg-[#0A2240] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4 grsei-reveal">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F59E0B]">
              {about?.headerEyebrow || 'About GRSEI'}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              {about?.headerHeadline || 'Who We Are: Rooted in Giharo, Driven by Dignity.'}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {about?.headerSubtitle ||
                `${ORGANIZATION_INFO.fullName} is a grassroots nonprofit organization dedicated to uplifting refugee and vulnerable children, young people, women, and families in Burundi.`}
            </p>
          </div>
        </div>
      </section>

      {/* Who We Are & Our Approach */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
                {about?.storyEyebrow || 'Who We Are & Our Approach'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240]">
                {about?.storyHeadline ||
                  'Creating Safe Pathways Where Youth and Communities Grow Together'}
              </h2>
              <div className="space-y-4 text-base text-slate-600 leading-relaxed max-w-prose">
                <p>
                  {about?.storyParagraph1 ||
                    'Displacement interrupts schooling, stability, and the simple childhood joy of belonging. Founded in Giharo, Burundi, GRSEI began with a steadfast belief: when young people are welcomed onto a safe pitch, into a mentoring circle, or inside a creative workshop, isolation turns into confidence and lasting peace.'}
                </p>
                <p>
                  {about?.storyParagraph2 ||
                    "Our community-led approach brings displaced and host-community young people, women, and families side by side. Through structured athletics, creative arts, practical technology literacy, leadership mentoring, and women's skills training, we help neighbors build shared trust and practical futures."}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-[16/11] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-[0_20px_50px_-20px_rgba(10,34,64,0.18)]">
                <ResilientImage
                  src={storyImg}
                  alt={
                    about?.storyImageCaption ||
                    'Founder Kwizera Sebastien mentoring young participants in Giharo'
                  }
                  className="w-full h-full object-cover"
                  fallbackTitle="GRSEI Community Mentorship"
                />
              </div>
              <p className="text-xs font-serif italic text-slate-500">
                {about?.storyImageCaption ||
                  'Fig. 1 — GRSEI Academy mentoring dialogue and educational planning in Giharo, Burundi.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, and Values */}
      <section className="grsei-wash-warm py-16 sm:py-24 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                Our Mission
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">
                {about?.missionTitle || 'Holistic Grassroots Empowerment'}
              </h2>
              <p className="text-slate-600 leading-relaxed">
                {about?.missionText || ORGANIZATION_INFO.mission}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                Our Vision
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">
                {about?.visionTitle || 'Peaceful, Self-Reliant Communities'}
              </h2>
              <p className="text-slate-600 leading-relaxed">
                {about?.visionText ||
                  'A peaceful, inclusive society in Burundi and the wider region where refugee and vulnerable children, youth, and women thrive with dignity, recognized talent, practical skills, and equal opportunity.'}
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
                What Guides Us
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A2240]">
                Our Core Values
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {CORE_VALUES.map((value, idx) => (
                <div
                  key={value.title}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5"
                >
                  <p className="font-mono text-xs font-semibold text-[#D97706]">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <h3 className="font-serif text-lg font-semibold text-[#0A2240]">
                    {value.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {value.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Community Commitment, Leadership & Governance */}
      <section id="founder" className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Founder & Executive Leadership */}
            <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-8 sm:p-10 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                  <ResilientImage
                    src={founderPhoto}
                    alt={ORGANIZATION_INFO.founder}
                    className="w-full h-full object-cover"
                    fallbackTitle={ORGANIZATION_INFO.founder}
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                    Leadership &amp; Governance
                  </p>
                  <h2 className="font-serif text-3xl font-semibold text-[#0A2240] mt-1">
                    {ORGANIZATION_INFO.founder}
                  </h2>
                  <p className="text-sm font-medium text-slate-500">
                    Founder &amp; Executive Director <span aria-hidden="true">·</span>{' '}
                    {site?.location || ORGANIZATION_INFO.location}
                  </p>
                </div>
              </div>

              <blockquote className="font-serif text-lg sm:text-xl italic text-[#0A2240] leading-relaxed border-y border-slate-200 py-5">
                {about?.founderQuote ||
                  '"Every child deserves a space to feel safe, seen, and encouraged. Whether on the football field, in a classroom, or sharing a cultural performance, GRSEI exists to turn hope into everyday opportunity for young people and families in Giharo."'}
              </blockquote>

              <div className="flex flex-wrap gap-6 text-sm">
                <a
                  href={`mailto:${site?.founderEmail || ORGANIZATION_INFO.founderEmail}`}
                  onClick={() => trackEmailClick('/about')}
                  className="inline-flex items-center gap-2 font-medium text-[#0A2240] hover:text-[#15803D]"
                >
                  <Mail className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  <span>{site?.founderEmail || ORGANIZATION_INFO.founderEmail}</span>
                </a>
                <a
                  href={site?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('/about')}
                  className="inline-flex items-center gap-2 font-medium text-[#0A2240] hover:text-[#15803D]"
                >
                  <Phone className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>{site?.whatsappDisplay || ORGANIZATION_INFO.whatsappDisplay}</span>
                </a>
              </div>
            </div>

            {/* Community Commitment & Governance Note */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">
                  Community Commitment
                </h2>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                Operating directly in {site?.location || ORGANIZATION_INFO.location}, GRSEI serves refugee and host-community children, youth, women, and families with practical programmes anchored in child safety and local accountability.
              </p>

              <dl className="divide-y divide-slate-200 text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Organization</dt>
                  <dd className="font-medium text-[#0A2240] text-right">
                    Giharo Refugee Sports &amp; Entertainment Initiative
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Operating Base</dt>
                  <dd className="font-medium text-[#0A2240]">
                    {site?.location || ORGANIZATION_INFO.location}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">General Inquiries</dt>
                  <dd className="font-medium text-[#0A2240] break-all">
                    {site?.generalEmail || ORGANIZATION_INFO.generalEmail}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Official Giving</dt>
                  <dd className="font-medium text-[#15803D]">GlobalGiving Project #80457</dd>
                </div>
              </dl>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2 text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-[#0A2240]">
                  Organizational Independence &amp; Partner Clarity
                </p>
                <p>
                  GRSEI operates as an independent community nonprofit initiative in Burundi.{' '}
                  <strong className="text-[#0A2240]">A.E.O.E.P</strong> is a separate organization that previously served as an umbrella sponsor and hosts the GlobalGiving project page supporting our sports mission.
                </p>
                <Link
                  to="/transparency"
                  className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline pt-1"
                >
                  <span>Read Safeguarding &amp; Policies</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Closing Support Invitation */}
          <div className="bg-[#0A2240] text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                Walk Beside Young People in Giharo
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                Partner With Us or Support Ongoing Programmes
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <a
                href={ORGANIZATION_INFO.globalGivingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackDonationCheckoutInitiated(cms.googleAds, { source: 'about_cta' })
                }
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
              >
                <HeartHandshake className="w-4 h-4 text-amber-200" aria-hidden="true" />
                <span>Donate Now</span>
                <ExternalLink className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
              </a>
              <Link
                to="/partners"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors"
              >
                <span>Our Partners</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
