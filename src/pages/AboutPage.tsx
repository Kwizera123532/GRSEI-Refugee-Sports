import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, FileCheck2 } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO } from '../data/defaults';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';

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

  return (
    <>
      <SeoHead
        title="About GRSEI – Mission, Story & Leadership"
        description="Learn about GRSEI – Giharo Refugee Sports & Entertainment Initiative, founded by Kwizera Sebastien in Burundi (Reg. 730/43/P/CAB/2025)."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#062044] via-[#0A3161] to-[#114686] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              About Our Organization
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
              Rooted in Giharo. Committed to Youth Dignity and Peace.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              {ORGANIZATION_INFO.fullName} is a legally registered grassroots nonprofit organization in Burundi dedicated to unlocking resilience, education, and community cohesion for refugee and vulnerable populations.
            </p>
          </div>
        </div>
      </section>

      {/* Our Story & Community Approach */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                Our Story &amp; Community Approach
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A3161]">
                Why Sports, Arts, and Skills Matter in Displacement
              </h2>
              <div className="space-y-4 text-slate-700 leading-relaxed">
                <p>
                  Displacement interrupts far more than housing—it disrupts schooling, social belonging, mentorship, and safe spaces to grow. In Giharo, Burundi, GRSEI emerged from a clear conviction: young people and families need structured, joyful spaces where healing and practical skill-building happen together.
                </p>
                <p>
                  Our community-centered approach begins by bringing refugee and host-community youth onto the same pitch and into the same learning circles. Through football, creative arts, digital literacy, women&apos;s livelihoods, and peace dialogues, participants build trust across backgrounds while gaining tools for self-reliance.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ResilientImage
                  src={GENERATED_IMAGES.peacebuilding}
                  alt="Youth and community leaders gathered in an outdoor peacebuilding circle in Burundi"
                  className="w-full h-full object-cover"
                  fallbackTitle="Community Peacebuilding Dialogue"
                />
              </div>
              <p className="text-xs text-slate-500 italic">
                Illustrative scene reflecting GRSEI&apos;s intergenerational dialogue and community-centered approach.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, and Values */}
      <section className="py-16 sm:py-24 bg-[#F6F9FC] border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                Our Mission
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#0A3161]">
                Holistic Grassroots Empowerment
              </h2>
              <p className="text-slate-700 leading-relaxed">
                {ORGANIZATION_INFO.mission}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                Our Vision
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#0A3161]">
                Peaceful, Self-Reliant Communities
              </h2>
              <p className="text-slate-700 leading-relaxed">
                A welcoming society in Burundi and the wider region where refugee and vulnerable children, youth, and women thrive with dignity, recognized talent, digital readiness, and peaceful coexistence.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="font-serif text-3xl font-semibold text-[#0A3161]">
              Guiding Values
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {CORE_VALUES.map((value, idx) => (
                <div
                  key={value.title}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5"
                >
                  <p className="font-mono text-xs text-[#0072CE]">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <h3 className="font-serif text-lg font-semibold text-[#0A3161]">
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

      {/* Founder & Registration Record */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Founder Spotlight */}
            <div className="lg:col-span-7 bg-[#F6F9FC] border border-slate-200 rounded-2xl p-8 sm:p-10 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                Founder&apos;s Note
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A3161]">
                {ORGANIZATION_INFO.founder}
              </h2>
              <p className="text-sm font-medium text-slate-500">
                Founder &amp; Executive Director · {ORGANIZATION_INFO.location}
              </p>
              <p className="text-slate-700 leading-relaxed">
                &ldquo;When young people step onto a pitch or pick up a drum, a notebook, or a laptop in a safe environment, they are reminded that displacement does not define the limits of their future. GRSEI exists to stand beside youth, women, and families in Giharo with consistent opportunity and dignity.&rdquo;
              </p>
              <div className="pt-2 flex flex-wrap gap-6 text-sm">
                <a
                  href={`mailto:${ORGANIZATION_INFO.founderEmail}`}
                  className="inline-flex items-center gap-2 font-medium text-[#0A3161] hover:text-[#0072CE]"
                >
                  <Mail className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  <span>{ORGANIZATION_INFO.founderEmail}</span>
                </a>
                <a
                  href={ORGANIZATION_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-medium text-[#0A3161] hover:text-[#15803D]"
                >
                  <Phone className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>{ORGANIZATION_INFO.whatsappDisplay}</span>
                </a>
              </div>
            </div>

            {/* Official Organizational Information */}
            <div className="lg:col-span-5 border border-slate-200 rounded-2xl p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl font-semibold text-[#0A3161]">
                    Official Registration
                  </h2>
                </div>
                <img
                  src={ORGANIZATION_INFO.logoUrl}
                  alt="GRSEI Official Emblem"
                  className="h-14 w-14 object-contain shrink-0"
                />
              </div>
              <dl className="divide-y divide-slate-200 text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Legal Name</dt>
                  <dd className="font-medium text-[#0A3161] text-right">
                    Giharo Refugee Sports &amp; Entertainment Initiative
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Registration Number</dt>
                  <dd className="font-mono font-medium text-[#0A3161] tabular-nums">
                    {ORGANIZATION_INFO.registrationNumber}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Country</dt>
                  <dd className="font-medium text-[#0A3161]">{ORGANIZATION_INFO.country}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Official Domain</dt>
                  <dd className="font-medium text-[#0A3161]">www.grseirefugeesports.org</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">General Inquiries</dt>
                  <dd className="font-medium text-[#0A3161] break-all">
                    {ORGANIZATION_INFO.generalEmail}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Dynamic Team Section (Admin Editable) */}
          <div className="space-y-8 pt-6 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                  Leadership &amp; Coordination
                </p>
                <h2 className="font-serif text-3xl font-semibold text-[#0A3161] mt-1">
                  Our Team
                </h2>
              </div>
              <Link
                to="/partner"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3161] hover:text-[#0072CE]"
              >
                <span>Collaborate with our team</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cms.team.map((member) => (
                <article
                  key={member.id}
                  className="border border-slate-200 rounded-xl p-6 bg-white space-y-3"
                >
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
                      {member.name}
                    </h3>
                    <p className="text-sm font-medium text-[#D97706] mt-0.5">
                      {member.role}
                    </p>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {member.bio}
                  </p>
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="inline-block text-xs font-medium text-[#0072CE] hover:underline pt-1"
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
