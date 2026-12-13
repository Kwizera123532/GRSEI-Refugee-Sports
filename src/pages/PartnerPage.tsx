import React, { useRef, useState } from 'react';
import { CheckCircle2, Handshake, ShieldAlert, Send, Mail } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { SeoHead } from '../components/SeoHead';
import { ORGANIZATION_INFO } from '../data/defaults';
import { isSafeHttpUrl } from '../lib/supabase';
import { trackGoogleAdsConversion } from '../lib/googleAds';

const PARTNER_TYPES = [
  {
    title: 'International NGOs',
    description:
      'Co-design child protection, youth sports, and community livelihoods initiatives in Giharo with grounded local coordination.',
  },
  {
    title: 'Foundations & Philanthropy',
    description:
      'Support catalytic multi-year capacity, equipment grants, and community training programmes with clear financial reporting.',
  },
  {
    title: 'UN Agencies',
    description:
      'Align grassroots youth inclusion, peacebuilding, and host-refugee cohesion activities with broader humanitarian frameworks.',
  },
  {
    title: 'Sports Organizations',
    description:
      'Contribute coaching curricula, sports gear, referee training, or youth tournament exchanges.',
  },
  {
    title: 'Educational Institutions',
    description:
      'Collaborate on youth literacy, digital curriculum resources, mentorship exchanges, and research evaluations.',
  },
  {
    title: 'Corporate Sponsors & Individual Supporters',
    description:
      'Sponsor specific community workshops, digital kits, or women-led livelihood cohorts.',
  },
];

export function PartnerPage() {
  const { cms } = useCms();

  const [formLoadedAt] = useState<number>(() => Date.now());
  const [organization, setOrganization] = useState('');
  const [organizationType, setOrganizationType] = useState('International NGO');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [scope, setScope] = useState('Programme Co-Implementation');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submissionSeqRef = useRef(0);
  const [submitted, setSubmitted] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{
    emailDelivered: boolean;
    mailtoHref: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackMailtoHref, setFallbackMailtoHref] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setErrorMsg(null);
    setFallbackMailtoHref(null);

    if (!organization.trim() || !name.trim() || !email.trim() || message.trim().length < 15) {
      setErrorMsg('Please complete all required fields with a brief partnership message.');
      return;
    }

    const cleanOrg = organization.trim();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    const generalEmail = cms.siteSettings?.generalEmail || ORGANIZATION_INFO.generalEmail;
    const founderEmail = cms.siteSettings?.founderEmail || ORGANIZATION_INFO.founderEmail;
    const mailtoSubject = `[GRSEI Partnership] ${scope} — ${cleanOrg}`;
    const mailtoBody = [
      `Organization: ${cleanOrg} (${organizationType})`,
      `Contact Person: ${cleanName}`,
      `Reply Email: ${cleanEmail}`,
      `Collaboration Area: ${scope}`,
      ``,
      cleanMessage,
    ].join('\n');
    const mailtoHref = `mailto:${generalEmail}?cc=${encodeURIComponent(
      founderEmail
    )}&subject=${encodeURIComponent(mailtoSubject)}&body=${encodeURIComponent(mailtoBody)}`;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch('/api/partnership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization: cleanOrg,
          organizationType,
          name: cleanName,
          email: cleanEmail,
          subject: scope,
          message: cleanMessage,
          website_url: honeypot,
          formLoadedAt,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        if (
          res.status === 404 ||
          res.status === 405 ||
          res.status === 502 ||
          res.status === 503 ||
          data.code === 'EMAIL_SERVICE_UNCONFIGURED'
        ) {
          setFallbackMailtoHref(mailtoHref);
        }
        setErrorMsg(data.error || 'Unable to submit partnership inquiry right now.');
      } else {
        submissionSeqRef.current += 1;
        trackGoogleAdsConversion(cms.googleAds, 'partnership', {
          dedupeKey: `partnership-form-submitted-${submissionSeqRef.current}`,
        });
        setSubmissionResult({
          emailDelivered: Boolean(data.emailDelivered),
          mailtoHref,
        });
        setSubmitted(true);
        setOrganization('');
        setName('');
        setEmail('');
        setMessage('');
      }
    } catch {
      setFallbackMailtoHref(mailtoHref);
      setErrorMsg('Network error submitting your inquiry. Use the button below to send via email.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Partner With Us – International NGOs, Foundations & Supporters | GRSEI"
        description="Explore institutional partnerships with GRSEI in Burundi across sports development, youth education, digital skills, and community peacebuilding."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#040914] via-[#071429] to-[#0D2140] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              International Partnerships
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Partner With GRSEI
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              We partner with mission-aligned institutions, sports networks, educators, and philanthropic supporters to expand dignified opportunities in Giharo, Burundi.
            </p>
          </div>
        </div>
      </section>

      {/* Partnership Categories */}
      <section className="py-16 sm:py-24 bg-[#050B14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Collaboration Pathways
            </p>
            <h2 className="font-serif text-3xl font-semibold text-white">
              Who We Collaborate With
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PARTNER_TYPES.map((item) => (
              <div
                key={item.title}
                className="grsei-card-3d rounded-xl p-6 space-y-2.5"
              >
                <Handshake className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                <h3 className="font-serif text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partners, Former Umbrella History & Prospective Networks */}
      <section className="py-16 sm:py-20 bg-[#071122] border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                Transparency &amp; Attribution
              </p>
              <h2 className="font-serif text-3xl font-semibold text-white">
                Partners, Institutional Background &amp; Sector Networks
              </h2>
            </div>
            <div className="flex items-start gap-2 max-w-md text-xs text-slate-300 bg-[#0B172C] border border-white/12 rounded-lg p-3.5">
              <ShieldAlert className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                We strictly distinguish formal signed partners, former umbrella history (A.E.O.E.P), and prospective sector networks without claiming unverified endorsements.
              </span>
            </div>
          </div>

          {(() => {
            const confirmedPartners = cms.partners.filter(
              (p) => p.relationshipStatus === 'confirmed'
            );
            const umbrellaRefs = cms.partners.filter(
              (p) =>
                p.relationshipStatus === 'umbrella-history' ||
                p.id === 'ref-aeoep' ||
                p.name.toLowerCase().replace(/\./g, '') === 'aeoep'
            );
            const prospectiveNetworks = cms.partners.filter(
              (p) =>
                p.relationshipStatus !== 'confirmed' &&
                p.relationshipStatus !== 'umbrella-history' &&
                p.id !== 'ref-aeoep' &&
                p.name.toLowerCase().replace(/\./g, '') !== 'aeoep'
            );

            const renderCard = (p: (typeof cms.partners)[number], badgeLabel: string) => {
              const safeLogo =
                p.logoUrl && (isSafeHttpUrl(p.logoUrl) || p.logoUrl.startsWith('/'))
                  ? p.logoUrl
                  : null;
              return (
                <div
                  key={p.id}
                  className="grsei-card-3d rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-start gap-3.5">
                    {safeLogo && (
                      <div className="w-14 h-14 rounded-lg bg-white/95 border border-white/25 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={safeLogo}
                          alt={`${p.name} official logo`}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-medium text-[#38BDF8]">
                        {badgeLabel} · {p.sector}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-white">
                        {p.name}
                      </h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                    {p.relationshipNote}
                  </p>
                </div>
              );
            };

            return (
              <div className="space-y-10">
                {confirmedPartners.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-white">
                      Confirmed Partners &amp; Collaborators
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {confirmedPartners.map((p) => renderCard(p, 'Confirmed Partner'))}
                    </div>
                  </div>
                )}

                {umbrellaRefs.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-white">
                      Former Umbrella Organization Reference (Separate Entity)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {umbrellaRefs.map((p) => renderCard(p, 'Separate Entity · Prior Umbrella'))}
                    </div>
                  </div>
                )}

                {prospectiveNetworks.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-white">
                      Prospective Sector Alignment &amp; Coalition Networks
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {prospectiveNetworks.map((p) => renderCard(p, 'Prospective Alignment'))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </section>

      {/* Partnership Inquiry Form */}
      <section className="py-16 sm:py-24 bg-[#050B14]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grsei-card-3d rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Start a Conversation
              </p>
              <h2 className="font-serif text-3xl font-semibold text-white">
                Partnership Inquiry Form
              </h2>
              <p className="text-sm text-slate-300">
                Share your organization&apos;s focus area and how you would like to collaborate with GRSEI in Burundi.
              </p>
            </div>

            {submitted ? (
              <div className="p-6 rounded-xl bg-emerald-950/60 border border-emerald-500/40 space-y-4">
                <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {submissionResult?.emailDelivered
                      ? 'Partnership Inquiry Sent to GRSEI Email & Admin Inbox'
                      : 'Partnership Inquiry Received'}
                  </span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {submissionResult?.emailDelivered
                    ? `Thank you for reaching out to GRSEI. Your partnership inquiry has been forwarded directly to ${cms.siteSettings?.generalEmail || ORGANIZATION_INFO.generalEmail} and ${cms.siteSettings?.founderEmail || ORGANIZATION_INFO.founderEmail} for Kwizera Sebastien and our coordination team.`
                    : `Thank you for reaching out to GRSEI. Your inquiry is saved in the GRSEI administration inbox for Kwizera Sebastien and our coordination team.`}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {!submissionResult?.emailDelivered && submissionResult?.mailtoHref && (
                    <a
                      href={submissionResult.mailtoHref}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Send Copy via Email App</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setSubmissionResult(null);
                    }}
                    className="text-sm font-semibold text-[#38BDF8] underline"
                  >
                    Submit another inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* Honeypot anti-spam trap */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="partner-website-url">Website</label>
                  <input
                    id="partner-website-url"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-sm text-red-200 space-y-2.5" role="alert">
                    <p>{errorMsg}</p>
                    {fallbackMailtoHref && (
                      <a
                        href={fallbackMailtoHref}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Send Inquiry via Email App</span>
                      </a>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label htmlFor="partner-org" className="block text-sm font-medium text-slate-200">
                      Organization / Group Name *
                    </label>
                    <input
                      id="partner-org"
                      type="text"
                      required
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. Global Youth Sports Fund"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] border border-white/15 rounded-lg text-slate-100 placeholder:text-slate-400 focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="partner-type" className="block text-sm font-medium text-slate-200">
                      Organization Category *
                    </label>
                    <select
                      id="partner-type"
                      value={organizationType}
                      onChange={(e) => setOrganizationType(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] border border-white/15 rounded-lg text-slate-100 focus:border-[#38BDF8]"
                    >
                      <option>International NGO</option>
                      <option>Foundation</option>
                      <option>UN Agency</option>
                      <option>Sports Organization</option>
                      <option>Educational Institution</option>
                      <option>Corporate Sponsor</option>
                      <option>Individual Supporter</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label htmlFor="partner-name" className="block text-sm font-medium text-slate-200">
                      Contact Person *
                    </label>
                    <input
                      id="partner-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] border border-white/15 rounded-lg text-slate-100 placeholder:text-slate-400 focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="partner-email" className="block text-sm font-medium text-slate-200">
                      Work or Contact Email *
                    </label>
                    <input
                      id="partner-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@organization.org"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] border border-white/15 rounded-lg text-slate-100 placeholder:text-slate-400 focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="partner-scope" className="block text-sm font-medium text-slate-200">
                    Area of Collaboration
                  </label>
                  <select
                    id="partner-scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#071122] border border-white/15 rounded-lg text-slate-100 focus:border-[#38BDF8]"
                  >
                    <option>Programme Co-Implementation</option>
                    <option>Grant &amp; Institutional Funding</option>
                    <option>Sports Equipment &amp; Coaching Support</option>
                    <option>Digital Skills &amp; Educational Resources</option>
                    <option>Women&apos;s Livelihoods Support</option>
                    <option>General Partnership Discussion</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="partner-message" className="block text-sm font-medium text-slate-200">
                    Partnership Proposal or Message *
                  </label>
                  <textarea
                    id="partner-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Briefly describe your goals, timeline, and how we can collaborate..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#071122] border border-white/15 rounded-lg text-slate-100 placeholder:text-slate-400 focus:border-[#38BDF8]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Submitting Inquiry...' : 'Submit Partnership Inquiry'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
