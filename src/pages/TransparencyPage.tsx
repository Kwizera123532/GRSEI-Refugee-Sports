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
  { id: 'governance', label: 'Governance & Legal Status' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Use' },
];

export function TransparencyPage() {
  const { cms } = useCms();
  const site = cms.siteSettings;
  const generalEmail = site?.generalEmail || ORGANIZATION_INFO.generalEmail;
  const founderEmail = site?.founderEmail || ORGANIZATION_INFO.founderEmail;
  const registration = site?.registrationNumber || ORGANIZATION_INFO.registrationNumber;
  const location = site?.location || ORGANIZATION_INFO.location;

  return (
    <>
      <SeoHead
        title="Safeguarding, Governance & Transparency Policies | GRSEI"
        description="Read GRSEI's Child Protection & Safeguarding Policy, Code of Conduct, Financial Transparency commitments, Burundi registration accountability, Privacy Policy, and Terms of Use."
      />

      {/* Page Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#040914] via-[#07152B] to-[#0B2245] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Accountability &amp; NGO Standards · Reg. {registration}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Safeguarding, Policies &amp; Transparency
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              GRSEI – Giharo Refugee Sports &amp; Entertainment Initiative upholds clear child safeguarding principles, honest financial stewardship, and transparent organizational governance in {location}.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Anchor Bar */}
      <section className="bg-[#060E1C]/95 backdrop-blur-md border-b border-white/10 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 overflow-x-auto">
          <nav aria-label="Policy sections" className="flex items-center gap-2 min-w-max">
            {POLICY_SECTIONS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#0D1B33] text-slate-200 border border-white/10 hover:border-sky-400/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {sec.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 sm:py-20 bg-[#050B14]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Honesty / Publication Status Banner */}
          <div className="p-5 sm:p-6 rounded-2xl grsei-card-3d flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <FileCheck2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1 text-sm text-slate-300">
                <p className="font-semibold text-white">
                  Organizational Policy Status: Active Standards · Formal Signed PDF Charters Pending Public Upload
                </p>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  We publish verified operational commitments honestly without claiming unverified external audits or third-party certifications. Institutional partners may request signed registration or policy copies directly from leadership.
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg whitespace-nowrap shrink-0"
            >
              <span>Request Official Copies</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* 1. Child Protection & Safeguarding */}
          <article
            id="safeguarding"
            className="scroll-mt-32 grsei-card-3d rounded-2xl p-6 sm:p-10 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" aria-hidden="true" />
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                  01. Child Protection &amp; Safeguarding Policy
                </h2>
              </div>
              <span className="text-xs font-medium text-emerald-400">
                Core Mandate · Active Practice
              </span>
            </div>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Every football session, creative arts circle, digital skills class, and community event organized by GRSEI serves children and youth who may be carrying displacement-related vulnerability. Child safety is non-negotiable across all staff, coaches, volunteers, creators, and visiting partners.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-300">
              <div className="p-5 rounded-xl bg-[#071122] border border-white/10 space-y-2.5">
                <h3 className="font-semibold text-white">Zero-Tolerance Commitments</h3>
                <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
                  <li>Zero tolerance for physical, emotional, or sexual abuse, neglect, or exploitation of any child or vulnerable adult.</li>
                  <li>Safe two-adult visibility norms during youth sports coaching, workshops, and community rehearsals.</li>
                  <li>Dignified, non-stigmatizing representation in field photography and creator media with informed consent.</li>
                </ul>
              </div>
              <div className="p-5 rounded-xl bg-[#071122] border border-white/10 space-y-2.5">
                <h3 className="font-semibold text-white">Reporting Concerns Confidentially</h3>
                <p className="leading-relaxed">
                  Any participant, parent, volunteer, partner, or donor may report a safeguarding concern directly to GRSEI leadership for immediate review:
                </p>
                <div className="pt-1 space-y-1 text-xs">
                  <p>
                    Email:{' '}
                    <a href={`mailto:${founderEmail}`} className="font-semibold text-sky-400 hover:underline">
                      {founderEmail}
                    </a>{' '}
                    / <a href={`mailto:${generalEmail}`} className="font-semibold text-sky-400 hover:underline">{generalEmail}</a>
                  </p>
                  <p>
                    WhatsApp Safeguarding Line:{' '}
                    <a
                      href={site?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-emerald-400 hover:underline"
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
            className="scroll-mt-32 grsei-card-3d rounded-2xl p-6 sm:p-10 space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Users className="w-6 h-6 text-sky-400 shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                02. Code of Conduct &amp; Ethical Standards
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Coaches, mentors, volunteer facilitators, Talent Unbound creators, and partner representatives commit to upholding dignity, impartiality, and respect across refugee and host communities alike:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-300">
              <li className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <strong className="text-white block mb-1">Equality &amp; Non-Discrimination</strong>
                Equal access regardless of nationality, ethnicity, gender, age, disability, or displacement status.
              </li>
              <li className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <strong className="text-white block mb-1">Zero Harassment or Corruption</strong>
                Strict prohibition against bribery, favoritism, misuse of donated equipment, or abuse of authority.
              </li>
              <li className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <strong className="text-white block mb-1">Respectful Media &amp; Storytelling</strong>
                Verified creators and communications reflect community dignity rather than pity-driven imagery.
              </li>
              <li className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <strong className="text-white block mb-1">Accountable Stewardship</strong>
                Sports gear, digital tools, and workshop supplies are logged and used strictly for community benefit.
              </li>
            </ul>
          </article>

          {/* 3. Financial Transparency */}
          <article
            id="financial"
            className="scroll-mt-32 grsei-card-3d rounded-2xl p-6 sm:p-10 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <Scale className="w-6 h-6 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                  03. Financial Transparency &amp; Donation Channels
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-400">
                Verified Facts Only · No Inflated Claims
              </span>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              <p>
                <strong className="text-white">Official Donation Platform (GlobalGiving):</strong> GRSEI&apos;s official online giving platform is{' '}
                <a
                  href={ORGANIZATION_INFO.globalGivingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-400 font-semibold hover:underline"
                >
                  {ORGANIZATION_INFO.globalGivingProjectName} (Project ID: {ORGANIZATION_INFO.globalGivingProjectId})
                </a>{' '}
                on GlobalGiving. All online contributions are processed directly on GlobalGiving&apos;s encrypted donation platform; GRSEI never collects or stores payment card data on this website.
              </p>

              <div className="p-5 rounded-xl bg-[#071122] border border-amber-500/25 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1.5 text-sm">
                  <p className="font-semibold text-white">
                    Transparent Clarification: GlobalGiving &amp; A.E.O.E.P
                  </p>
                  <p className="text-slate-300 leading-relaxed">
                    The GlobalGiving project <em>&ldquo;{ORGANIZATION_INFO.globalGivingProjectName}&rdquo;</em> (Project ID: {ORGANIZATION_INFO.globalGivingProjectId}) was created under <strong className="text-white">A.E.O.E.P</strong>, a separate organization that previously served as an umbrella organization. GRSEI is legally independent from A.E.O.E.P and operates under Burundi Registration <strong className="text-white">{registration}</strong>.
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-300">
                Annual financial summaries and grant utilization reports are published on our{' '}
                <Link to="/impact" className="text-emerald-400 font-semibold hover:underline">
                  Our Impact &amp; Reports page
                </Link>{' '}
                as formal reporting cycles conclude.
              </p>
            </div>
          </article>

          {/* 4. Governance & Legal Status */}
          <article
            id="governance"
            className="scroll-mt-32 grsei-card-3d rounded-2xl p-6 sm:p-10 space-y-5"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <FileCheck2 className="w-6 h-6 text-sky-400 shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                04. Governance &amp; Legal Accountability
              </h2>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <dt className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Legal Organization Name
                </dt>
                <dd className="mt-1 font-medium text-white">
                  {ORGANIZATION_INFO.fullName}
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <dt className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Official Burundi Registration Number
                </dt>
                <dd className="mt-1 font-mono font-semibold text-emerald-300 tabular-nums">
                  {registration}
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <dt className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Founder &amp; Executive Leadership
                </dt>
                <dd className="mt-1 font-medium text-white">
                  {ORGANIZATION_INFO.founder} · Founder &amp; Executive Director
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-[#071122] border border-white/10">
                <dt className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Operating Base &amp; Official Domain
                </dt>
                <dd className="mt-1 font-medium text-white">
                  {location} · www.grseirefugeesports.org
                </dd>
              </div>
            </dl>

            <p className="text-sm text-slate-300 leading-relaxed">
              Formal governance documents and signed organizational charters are maintained by GRSEI leadership and are currently marked as pending public PDF upload. Prospective institutional partners may request verification copies via{' '}
              <a href={`mailto:${generalEmail}`} className="text-sky-400 font-medium hover:underline">
                {generalEmail}
              </a>
              .
            </p>
          </article>

          {/* 5. Privacy Policy */}
          <article
            id="privacy"
            className="scroll-mt-32 grsei-card-3d rounded-2xl p-6 sm:p-10 space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Lock className="w-6 h-6 text-emerald-400 shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                05. Privacy Policy
              </h2>
            </div>

            <div className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              <p>
                <strong className="text-white">Information We Collect:</strong> When you submit our Contact Form, Partnership Inquiry Form, Newsletter Subscription, or Talent Unbound creator application, GRSEI collects only the information you voluntarily provide (such as name, email address, organization details, inquiry message, or verified creator profile links).
              </p>
              <p>
                <strong className="text-white">How We Use Your Data:</strong> Information is used solely to respond to your inquiry, coordinate community programmes or partnerships, deliver requested newsletter updates, or verify Talent Unbound creators. We never sell or rent supporter or participant contact lists.
              </p>
              <p>
                <strong className="text-white">Donations &amp; Analytics:</strong> Online donations are processed directly on GlobalGiving under GlobalGiving&apos;s privacy and PCI security controls. Where Google Analytics or Google Ad Grants conversion tags are configured by GRSEI administrators, only aggregate traffic and conversion measurements are recorded.
              </p>
              <p>
                <strong className="text-white">Your Rights &amp; Data Deletion:</strong> You may request access, correction, or deletion of your inquiry, newsletter subscription, or creator account at any time by writing to{' '}
                <a href={`mailto:${generalEmail}`} className="text-sky-400 font-medium hover:underline">
                  {generalEmail}
                </a>
                .
              </p>
            </div>
          </article>

          {/* 6. Terms of Use */}
          <article
            id="terms"
            className="scroll-mt-32 grsei-card-3d rounded-2xl p-6 sm:p-10 space-y-4"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <ScrollText className="w-6 h-6 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                06. Terms of Use
              </h2>
            </div>

            <div className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              <p>
                <strong className="text-white">Mission-Aligned Use:</strong> This website (<span className="font-mono text-sm text-sky-300">www.grseirefugeesports.org</span>) is published by {ORGANIZATION_INFO.fullName}. All public articles, programme descriptions, and authentic photographs are shared to inform supporters, partners, and the community.
              </p>
              <p>
                <strong className="text-white">Creator &amp; Media Submissions:</strong> Creators participating in GRSEI Talent Unbound confirm they own or hold permission for the photos, videos, and links they publish, and agree to abide by GRSEI&apos;s Child Protection &amp; Safeguarding Policy and Code of Conduct. GRSEI reserves the right to moderate or remove any submission that violates safety or community standards.
              </p>
              <p>
                <strong className="text-white">External Links:</strong> Links to GlobalGiving, YouTube, WhatsApp, or partner websites lead to third-party platforms governed by their own terms and privacy notices.
              </p>
            </div>
          </article>

          {/* Direct Contact Footer Callout */}
          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-[#0A1E3D] to-[#0E2B57] border border-white/15 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl font-semibold">
                Questions About Governance, Safeguarding, or Donor Due Diligence?
              </h2>
              <p className="text-sm text-slate-300">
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
