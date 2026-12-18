import React, { useRef, useState } from 'react';
import { CheckCircle2, Handshake, ShieldCheck, Send, Mail } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { SeoHead } from '../components/SeoHead';
import { ORGANIZATION_INFO } from '../data/defaults';
import { trackGoogleAdsConversion } from '../lib/googleAds';

const PARTNER_CATEGORIES = [
  {
    title: 'Funding Partners & Foundations',
    description:
      'Support catalytic community equipment grants, youth educational supplies, and multi-season training programmes with transparent reporting.',
  },
  {
    title: 'International NGOs & UN Agencies',
    description:
      'Co-design child safeguarding, refugee youth sports, social cohesion, and livelihood pathways anchored by community leadership in Giharo.',
  },
  {
    title: 'Sports & Youth Coalitions',
    description:
      'Share coaching resources, youth tournament exchanges, athletic gear, and trauma-informed sports education.',
  },
  {
    title: 'Educational & Community Allies',
    description:
      'Collaborate on digital literacy resources, peer mentorship models, women’s vocational training, and community evaluation.',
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
      '',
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
        title="Our Partners – Collaboration & Accountability | GRSEI"
        description="Explore verified funding channels, umbrella context, and institutional partnership pathways with GRSEI in Giharo, Burundi."
      />

      {/* Page Header */}
      <section className="bg-[#0A2240] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4 grsei-reveal">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F59E0B]">
              Our Partners &amp; Supporters
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Building Ethical, Lasting Alliances
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              GRSEI welcomes accountable partnerships with humanitarian NGOs, philanthropic foundations, sports networks, and educators committed to empowering children and families in Burundi.
            </p>
          </div>
        </div>
      </section>

      {/* Partnership Categories */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
              Collaboration Pathways
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#0A2240]">
              How Organizations Partner With Us
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PARTNER_CATEGORIES.map((item) => (
              <div
                key={item.title}
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <Handshake className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                <h3 className="font-serif text-lg font-semibold text-[#0A2240]">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Partners & Institutional Clarity */}
      <section className="py-16 sm:py-20 bg-[#FAF8F5] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D97706]">
                Transparency &amp; Attribution
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A2240]">
                Recognized Channels &amp; Collaboration Context
              </h2>
            </div>
            <div className="flex items-start gap-2.5 max-w-md text-xs text-slate-600 bg-white border border-slate-200 rounded-lg p-3.5">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                We strictly distinguish confirmed giving platforms, A.E.O.E.P’s distinct prior umbrella role, and active collaboration areas—never claiming false endorsements.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {cms.partners.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                  {p.sector}
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#0A2240]">{p.name}</h3>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {p.relationshipNote}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partnership Inquiry Form */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
                Start a Conversation
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#0A2240]">
                Partnership Inquiry Form
              </h2>
              <p className="text-sm text-slate-600">
                Share your organization&apos;s focus area and how you would like to collaborate with GRSEI in Giharo, Burundi.
              </p>
            </div>

            {submitted ? (
              <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 space-y-4">
                <div className="flex items-center gap-2 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {submissionResult?.emailDelivered
                      ? 'Partnership Inquiry Delivered'
                      : 'Partnership Inquiry Received'}
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Thank you for reaching out to GRSEI. Our leadership team has received your inquiry and will respond thoughtfully.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {!submissionResult?.emailDelivered && submissionResult?.mailtoHref && (
                    <a
                      href={submissionResult.mailtoHref}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] rounded-lg transition-colors whitespace-nowrap"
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
                    className="text-sm font-semibold text-[#0A2240] underline"
                  >
                    Submit another inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
                  <div
                    className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 space-y-2.5"
                    role="alert"
                  >
                    <p>{errorMsg}</p>
                    {fallbackMailtoHref && (
                      <a
                        href={fallbackMailtoHref}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0A2240] rounded-lg"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Send Inquiry via Email App</span>
                      </a>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label htmlFor="partner-org" className="block text-sm font-medium text-[#0A2240]">
                      Organization / Group Name *
                    </label>
                    <input
                      id="partner-org"
                      type="text"
                      required
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. Global Youth Sports Fund"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0A2240]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="partner-type" className="block text-sm font-medium text-[#0A2240]">
                      Organization Category *
                    </label>
                    <select
                      id="partner-type"
                      value={organizationType}
                      onChange={(e) => setOrganizationType(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B1F3A] focus:border-[#0A2240]"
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
                    <label htmlFor="partner-name" className="block text-sm font-medium text-[#0A2240]">
                      Contact Person *
                    </label>
                    <input
                      id="partner-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0A2240]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="partner-email" className="block text-sm font-medium text-[#0A2240]">
                      Work or Contact Email *
                    </label>
                    <input
                      id="partner-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@organization.org"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0A2240]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="partner-scope" className="block text-sm font-medium text-[#0A2240]">
                    Area of Collaboration
                  </label>
                  <select
                    id="partner-scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B1F3A] focus:border-[#0A2240]"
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
                  <label htmlFor="partner-message" className="block text-sm font-medium text-[#0A2240]">
                    Partnership Proposal or Message *
                  </label>
                  <textarea
                    id="partner-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Briefly describe your goals, timeline, and how we can collaborate..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0A2240]"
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
