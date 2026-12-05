import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, FileCheck2 } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO } from '../data/defaults';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { GlobalGivingBadgesShowcase } from '../components/GlobalGivingBadgesShowcase';

const CORE_VALUES = [
  {
    title: 'Dignity & Inclusion',
    description:
      'Every child, young person, and woman—whether displaced or from the host community—is welcomed with respect and equal opportunity.',
  },
  {
    title: 'Community Ownership',
    description:
      'Programmes are shaped alongside local families, youth leaders, and elders in Giharo rather than imposed from outside.',
  },
  {
    title: 'Safeguarding & Integrity',
    description:
      'We maintain transparent governance, verifiable public reporting, and child-safe environments across every pitch and workshop.',
  },
  {
    title: 'Peace Through Shared Action',
    description:
      'Play, creativity, and skills training bridge social divides and foster enduring empathy across communities.',
  },
];

export function AboutPage() {
  const { cms } = useCms();
  const about = cms.about;
  const site = cms.siteSettings;
  const storyImg = about?.storyImageUrl || GENERATED_IMAGES.peacebuilding;

  return (
    <>
      <SeoHead
        title="About GRSEI – Mission, Story & Leadership"
        description="Learn about GRSEI – Giharo Refugee Sports & Entertainment Initiative, founded by Kwizera Sebastien in Burundi (Reg. 730/43/P/CAB/2025)."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#040914] via-[#071429] to-[#0D2140] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              {about?.headerEyebrow || 'About Our Organization'}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              {about?.headerHeadline || 'Rooted in Giharo. Committed to Youth Dignity and Peace.'}
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              {about?.headerSubtitle ||
                `${ORGANIZATION_INFO.fullName} is a legally registered grassroots nonprofit organization in Burundi dedicated to unlocking resilience, education, and community cohesion for refugee and vulnerable populations.`}
            </p>
          </div>
        </div>
      </section>

      {/* Our Story & Community Approach */}
      <section className="py-16 sm:py-24 bg-[#050B14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {about?.storyEyebrow || 'Our Story & Community Approach'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                {about?.storyHeadline || 'Why Sports, Arts, and Skills Matter in Displacement'}
              </h2>
              <div className="space-y-4 text-slate-300 leading-relaxed">
                <p>
                  {about?.storyParagraph1 ||
                    'Displacement interrupts far more than housing—it disrupts schooling, social belonging, mentorship, and safe spaces to grow. In Giharo, Burundi, GRSEI emerged from a clear conviction: young people and families need structured, joyful spaces where healing and practical skill-building happen together.'}
                </p>
                <p>
                  {about?.storyParagraph2 ||
                    "Our community-centered approach begins by bringing refugee and host-community youth onto the same pitch and into the same learning circles. Through football, creative arts, digital literacy, women's livelihoods, and peace dialogues, participants build trust across backgrounds while gaining tools for self-reliance."}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-[16/10] rounded-xl overflow-hidden border border-white/15 bg-[#0B172C] shadow-xl">
                <ResilientImage
                  src={storyImg}
                  alt={about?.storyImageCaption || 'Youth and community leaders gathered in an outdoor peacebuilding circle in Burundi'}
                  className="w-full h-full object-cover"
                  fallbackTitle="Community Peacebuilding Dialogue"
                />
              </div>
              <p className="text-xs text-slate-400 italic">
                {about?.storyImageCaption ||
                  "Illustrative scene reflecting GRSEI's intergenerational dialogue and community-centered approach."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, and Values */}
      <section className="py-16 sm:py-24 bg-[#071122] border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="grsei-card-3d rounded-xl p-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                Our Mission
              </p>
              <h2 className="font-serif text-2xl font-semibold text-white">
                {about?.missionTitle || 'Holistic Grassroots Empowerment'}
              </h2>
              <p className="text-slate-300 leading-relaxed">
                {about?.missionText || ORGANIZATION_INFO.mission}
              </p>
            </div>

            <div className="grsei-card-3d rounded-xl p-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Our Vision
              </p>
              <h2 className="font-serif text-2xl font-semibold text-white">
                {about?.visionTitle || 'Peaceful, Self-Reliant Communities'}
              </h2>
              <p className="text-slate-300 leading-relaxed">
                {about?.visionText ||
                  'A welcoming society in Burundi and the wider region where refugee and vulnerable children, youth, and women thrive with dignity, recognized talent, digital readiness, and peaceful coexistence.'}
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="font-serif text-3xl font-semibold text-white">
              Guiding Values
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {CORE_VALUES.map((value, idx) => (
                <div
                  key={value.title}
                  className="grsei-card-3d rounded-xl p-6 space-y-2.5"
                >
                  <p className="font-mono text-xs text-[#38BDF8]">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <h3 className="font-serif text-lg font-semibold text-white">
                    {value.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {value.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Founder & Registration Record */}
      <section id="founder" className="py-16 sm:py-24 bg-[#050B14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Founder Spotlight */}
            <div className="lg:col-span-7 grsei-card-3d rounded-2xl p-8 sm:p-10 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                {about?.founderPhotoUrl && (
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-white/15 bg-[#0B172C] shrink-0">
                    <ResilientImage
                      src={about.founderPhotoUrl}
                      alt={ORGANIZATION_INFO.founder}
                      className="w-full h-full object-cover"
                      fallbackTitle={ORGANIZATION_INFO.founder}
                    />
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                    Founder&apos;s Note
                  </p>
                  <h2 className="font-serif text-3xl font-semibold text-white mt-1">
                    {ORGANIZATION_INFO.founder}
                  </h2>
                  <p className="text-sm font-medium text-slate-400">
                    Founder &amp; Executive Director · {site?.location || ORGANIZATION_INFO.location}
                  </p>
                </div>
              </div>
              <p className="text-slate-200 leading-relaxed">
                {about?.founderQuote ||
                  '"When young people step onto a pitch or pick up a drum, a notebook, or a laptop in a safe environment, they are reminded that displacement does not define the limits of their future. GRSEI exists to stand beside youth, women, and families in Giharo with consistent opportunity and dignity."'}
              </p>
              <div className="pt-2 flex flex-wrap gap-6 text-sm">
                <a
                  href={`mailto:${site?.founderEmail || ORGANIZATION_INFO.founderEmail}`}
                  className="inline-flex items-center gap-2 font-medium text-slate-200 hover:text-[#38BDF8]"
                >
                  <Mail className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>{site?.founderEmail || ORGANIZATION_INFO.founderEmail}</span>
                </a>
                <a
                  href={site?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-medium text-slate-200 hover:text-emerald-400"
                >
                  <Phone className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>{site?.whatsappDisplay || ORGANIZATION_INFO.whatsappDisplay}</span>
                </a>
              </div>
              <GlobalGivingBadgesShowcase variant="founder" />
            </div>

            {/* Official Organizational Information */}
            <div className="lg:col-span-5 grsei-card-3d rounded-2xl p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <h2 className="font-serif text-2xl font-semibold text-white">
                    Official Registration
                  </h2>
                </div>
                <span className="inline-flex items-center justify-center rounded-xl bg-white/95 p-1.5 shrink-0">
                  <img
                    src={site?.logoUrl || ORGANIZATION_INFO.logoUrl}
                    alt="GRSEI Official Emblem"
                    className="h-12 w-12 object-contain"
                  />
                </span>
              </div>
              <dl className="divide-y divide-white/10 text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Legal Name</dt>
                  <dd className="font-medium text-white text-right">
                    Giharo Refugee Sports &amp; Entertainment Initiative
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Registration Number</dt>
                  <dd className="font-mono font-medium text-[#F59E0B] tabular-nums">
                    {site?.registrationNumber || ORGANIZATION_INFO.registrationNumber}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Country</dt>
                  <dd className="font-medium text-white">{ORGANIZATION_INFO.country}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">Official Domain</dt>
                  <dd className="font-medium text-white">www.grseirefugeesports.org</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-400">General Inquiries</dt>
                  <dd className="font-medium text-white break-all">
                    {site?.generalEmail || ORGANIZATION_INFO.generalEmail}
                  </dd>
                </div>
              </dl>

              <div className="p-4 rounded-xl bg-[#071122] border border-white/12 space-y-2 text-xs text-slate-300 leading-relaxed">
                <p className="font-semibold text-white">
                  Legal Independence &amp; Umbrella History Clarification
                </p>
                <p>
                  GRSEI is an independently registered nonprofit organization in Burundi ({site?.registrationNumber || ORGANIZATION_INFO.registrationNumber}). <strong className="text-white">A.E.O.E.P</strong> is a separate organization that previously served as an umbrella organization—A.E.O.E.P is distinct from GRSEI itself.
                </p>
                <Link
                  to="/transparency"
                  className="inline-flex items-center gap-1 font-semibold text-[#38BDF8] hover:underline pt-1"
                >
                  <span>Read Safeguarding, Governance &amp; Policies</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Dynamic Team Section (Admin Editable) */}
          <div className="space-y-8 pt-6 border-t border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Leadership &amp; Coordination
                </p>
                <h2 className="font-serif text-3xl font-semibold text-white mt-1">
                  Our Team
                </h2>
              </div>
              <Link
                to="/partner"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#38BDF8] hover:text-white"
              >
                <span>Collaborate with our team</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cms.team.map((member) => (
                <article
                  key={member.id}
                  className="grsei-card-3d rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-center gap-3.5">
                    {member.photoUrl && (
                      <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/15 bg-[#081224] shrink-0">
                        <ResilientImage
                          src={member.photoUrl}
                          alt={member.name}
                          className="w-full h-full object-cover"
                          fallbackTitle={member.name}
                        />
                      </div>
                    )}
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-white">
                        {member.name}
                      </h3>
                      <p className="text-sm font-medium text-[#F59E0B] mt-0.5">
                        {member.role}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {member.bio}
                  </p>
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="inline-block text-xs font-medium text-[#38BDF8] hover:underline pt-1"
                    >
                      {member.email}
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
