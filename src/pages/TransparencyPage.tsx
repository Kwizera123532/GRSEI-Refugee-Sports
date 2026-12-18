import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Scale,
  FileCheck2,
  Lock,
  ScrollText,
  Users,
  Mail,
  Phone,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';

const POLICY_SECTIONS = [
  { id: 'safeguarding', label: 'Child Protection & Safeguarding' },
  { id: 'code-of-conduct', label: 'Code of Conduct' },
  { id: 'financial', label: 'Financial Transparency' },
  { id: 'governance', label: 'Governance & Accountability' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Use' },
];

export function TransparencyPage() {
  const { cms } = useCms();
  const site = cms.siteSettings;
  const generalEmail = site?.generalEmail || ORGANIZATION_INFO.generalEmail;
  const founderEmail = site?.founderEmail || ORGANIZATION_INFO.founderEmail;
  const location = site?.location || ORGANIZATION_INFO.location;

  return (
    <>
      <SeoHead
        title="Safeguarding, Governance & Transparency Policies | GRSEI"
        description="Read GRSEI's Child Protection & Safeguarding Policy, Code of Conduct, Financial Transparency commitments, Privacy Policy, and Terms of Use."
      />

      {/* Page Header */}
      <section className="bg-[#0A2240] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F59E0B]">
              Accountability &amp; Humanitarian Standards
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.08]">
              Safeguarding, Policies &amp; Transparency
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              GRSEI – Giharo Refugee Sports &amp; Entertainment Initiative upholds child safeguarding principles, honest financial stewardship, and accountable community governance in {location}.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Anchor Bar */}
      <section className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-[68px] z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 overflow-x-auto">
          <nav aria-label="Policy sections" className="flex items-center gap-2 min-w-max">
            {POLICY_SECTIONS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#F8FAFC] text-[#0A2240] border border-slate-200 hover:border-[#0072CE] hover:text-[#0072CE] transition-colors whitespace-nowrap shrink-0"
              >
                {sec.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 sm:py-20 bg-[#FAF8F5]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Honesty / Publication Status Banner */}
          <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xs">
            <div className="flex items-start gap-3">
              <FileCheck2 className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1 text-sm text-slate-600">
                <p className="font-semibold text-[#0A2240]">
                  Transparent Standards Without Inflated Claims
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  We publish honest operational commitments without claiming unverified third-party seals or fabricated metrics. Institutional partners seeking formal due-diligence documentation may request direct verification through our leadership office.
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] rounded-lg whitespace-nowrap shrink-0"
            >
              <span>Contact Leadership</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* 1. Child Protection & Safeguarding */}
          <article
            id="safeguarding"
            className="scroll-mt-36 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-6 h-6 text-[#15803D] shrink-0" aria-hidden="true" />
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                  01. Child Protection &amp; Safeguarding Policy
                </h2>
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                Core Mandate
              </span>
            </div>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              Every football session, creative arts workshop, digital skills class, and community event organized by GRSEI serves children and youth who may carry displacement-related vulnerability. Child safety is non-negotiable across all staff, coaches, volunteers, and visiting partners.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-700">
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2.5">
                <h3 className="font-semibold text-[#0A2240]">Zero-Tolerance Commitments</h3>
                <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
                  <li>Zero tolerance for physical, emotional, or sexual abuse, neglect, or exploitation of any child or young person.</li>
                  <li>Two-adult visibility norms during youth sports coaching, workshops, and community gatherings.</li>
                  <li>Dignified, non-stigmatizing photography and storytelling with informed community consent.</li>
                </ul>
              </div>
              <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2.5">
                <h3 className="font-semibold text-[#0A2240]">Reporting Concerns Confidentially</h3>
                <p className="leading-relaxed">
                  Any participant, parent, volunteer, partner, or donor may report a safeguarding concern directly to GRSEI leadership for immediate review:
                </p>
                <div className="pt-1 space-y-1 text-xs">
                  <p>
                    Email:{' '}
                    <a href={`mailto:${founderEmail}`} className="font-semibold text-[#0072CE] hover:underline">
                      {founderEmail}
                    </a>{' '}
                    /{' '}
                    <a href={`mailto:${generalEmail}`} className="font-semibold text-[#0072CE] hover:underline">
                      {generalEmail}
                    </a>
                  </p>
                  <p>
                    WhatsApp Safeguarding Line:{' '}
                    <a
                      href={site?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#15803D] hover:underline"
                    >
                      {site?.whatsappDisplay || ORGANIZATION_INFO.whatsappDisplay}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* 2. Code of Conduct */}
          <article
            id="code-of-conduct"
            className="scroll-mt-36 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <Users className="w-6 h-6 text-[#0072CE] shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                02. Code of Conduct &amp; Ethical Standards
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              Coaches, mentors, volunteer facilitators, and partner representatives uphold dignity, impartiality, and mutual respect across refugee and host communities alike:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-700">
              <li className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <strong className="text-[#0A2240] block mb-1">Equality &amp; Non-Discrimination</strong>
                Equal access regardless of nationality, ethnicity, gender, age, disability, or displacement status.
              </li>
              <li className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <strong className="text-[#0A2240] block mb-1">Zero Harassment or Corruption</strong>
                Strict prohibition against bribery, favoritism, misuse of donated equipment, or abuse of authority.
              </li>
              <li className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <strong className="text-[#0A2240] block mb-1">Dignified Storytelling</strong>
                Communications celebrate community strength, agency, and aspiration rather than pity-driven imagery.
              </li>
              <li className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <strong className="text-[#0A2240] block mb-1">Accountable Stewardship</strong>
                Sports gear, notebooks, and workshop tools are tracked and used strictly for community benefit.
              </li>
            </ul>
          </article>

          {/* 3. Financial Transparency */}
          <article
            id="financial"
            className="scroll-mt-36 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <Scale className="w-6 h-6 text-[#D97706] shrink-0" aria-hidden="true" />
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                  03. Financial Transparency &amp; Donation Channels
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Verified Facts Only · No Inflated Claims
              </span>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              <p>
                <strong className="text-[#0A2240]">Official Donation Platform (GlobalGiving):</strong> GRSEI&apos;s official online giving platform is{' '}
                <a
                  href={ORGANIZATION_INFO.globalGivingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0072CE] font-semibold hover:underline"
                >
                  {ORGANIZATION_INFO.globalGivingProjectName} (Project ID: {ORGANIZATION_INFO.globalGivingProjectId})
                </a>{' '}
                on GlobalGiving. All online contributions are processed directly on GlobalGiving&apos;s encrypted donation platform; GRSEI never collects or stores payment card data on this website.
              </p>

              <div className="p-5 rounded-xl bg-[#FAF8F5] border border-amber-200 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#D97706] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1.5 text-sm">
                  <p className="font-semibold text-[#0A2240]">
                    Transparent Attribution: GlobalGiving &amp; A.E.O.E.P
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    The GlobalGiving project <em>&ldquo;{ORGANIZATION_INFO.globalGivingProjectName}&rdquo;</em> (Project ID: {ORGANIZATION_INFO.globalGivingProjectId}) was initially set up under <strong className="text-[#0A2240]">A.E.O.E.P</strong>, a separate organization that previously served as an umbrella organization. GRSEI operates as an independent organization in Burundi and uses this GlobalGiving page as its verified online fundraising destination.
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600">
                Programme reach and community updates are published openly on our{' '}
                <Link to="/impact" className="text-[#15803D] font-semibold hover:underline">
                  Our Impact page
                </Link>
                .
              </p>
            </div>
          </article>

          {/* 4. Governance & Accountability */}
          <article
            id="governance"
            className="scroll-mt-36 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-5"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <FileCheck2 className="w-6 h-6 text-[#0072CE] shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                04. Governance &amp; Organizational Leadership
              </h2>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Organization Name
                </dt>
                <dd className="mt-1 font-medium text-[#0A2240]">
                  {ORGANIZATION_INFO.fullName}
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Founder &amp; Executive Leadership
                </dt>
                <dd className="mt-1 font-medium text-[#0A2240]">
                  {ORGANIZATION_INFO.founder} · Founder &amp; Executive Director
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Operating Base
                </dt>
                <dd className="mt-1 font-medium text-[#0A2240]">{location}</dd>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
                <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Official Website &amp; Inquiries
                </dt>
                <dd className="mt-1 font-medium text-[#0A2240]">
                  www.grseirefugeesports.org · {generalEmail}
                </dd>
              </div>
            </dl>
          </article>

          {/* 5. Privacy Policy */}
          <article
            id="privacy"
            className="scroll-mt-36 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <Lock className="w-6 h-6 text-[#15803D] shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                05. Privacy Policy
              </h2>
            </div>

            <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
              <p>
                <strong className="text-[#0A2240]">Information We Collect:</strong> When you submit our Contact Form, Partnership Inquiry Form, or Newsletter Subscription, GRSEI collects only the details you voluntarily provide (such as your name, email address, organization name, and message).
              </p>
              <p>
                <strong className="text-[#0A2240]">How We Use Your Data:</strong> Information is used solely to respond to your inquiry, coordinate community programmes or partnerships, and deliver requested newsletter updates. We never sell or rent supporter or participant contact lists.
              </p>
              <p>
                <strong className="text-[#0A2240]">Donations &amp; Analytics:</strong> Online donations are processed directly on GlobalGiving under GlobalGiving&apos;s privacy and PCI security controls. Aggregate website measurements respect browser consent settings.
              </p>
              <p>
                <strong className="text-[#0A2240]">Your Rights &amp; Data Deletion:</strong> You may request access, correction, or deletion of your inquiry or newsletter subscription at any time by writing to{' '}
                <a href={`mailto:${generalEmail}`} className="text-[#0072CE] font-medium hover:underline">
                  {generalEmail}
                </a>
                .
              </p>
            </div>
          </article>

          {/* 6. Terms of Use */}
          <article
            id="terms"
            className="scroll-mt-36 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <ScrollText className="w-6 h-6 text-[#D97706] shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                06. Terms of Use
              </h2>
            </div>

            <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
              <p>
                <strong className="text-[#0A2240]">Mission-Aligned Use:</strong> This website (<span className="font-mono text-sm text-[#0072CE]">www.grseirefugeesports.org</span>) is published by {ORGANIZATION_INFO.fullName}. All public articles, programme descriptions, and photographs are shared to inform supporters, partners, and communities.
              </p>
              <p>
                <strong className="text-[#0A2240]">Respectful Conduct:</strong> Inquiries, volunteer applications, and partnership proposals submitted through this website must be truthful and aligned with humanitarian and safeguarding norms.
              </p>
              <p>
                <strong className="text-[#0A2240]">External Links:</strong> Links to GlobalGiving, YouTube, WhatsApp, or partner websites lead to third-party platforms governed by their own terms and privacy policies.
              </p>
            </div>
          </article>

          {/* Direct Contact Callout */}
          <div className="p-6 sm:p-8 rounded-2xl bg-[#0A2240] text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl font-semibold">
                Questions About Governance, Safeguarding, or Partnerships?
              </h2>
              <p className="text-sm text-slate-200">
                Reach Kwizera Sebastien and the GRSEI leadership team directly in {location}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href={`mailto:${generalEmail}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>Email GRSEI</span>
              </a>
              <a
                href={site?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
