import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { ORGANIZATION_INFO } from '../data/defaults';
import { SeoHead } from '../components/SeoHead';
import { useCms } from '../context/CmsContext';
import {
  trackContactConversion,
  trackEmailClick,
  trackVolunteerApplicationSubmit,
  trackWhatsAppClick,
} from '../lib/googleAds';

const INQUIRY_PURPOSES = [
  'General Inquiry',
  'Partnership Proposal',
  'Donor Support',
  'Media Inquiry',
  'Volunteer Application',
] as const;

export function ContactPage() {
  const { cms } = useCms();
  const [formLoadedAt] = useState<number>(() => Date.now());
  const [purpose, setPurpose] = useState<string>('General Inquiry');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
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

  const generalEmail = cms.siteSettings?.generalEmail || ORGANIZATION_INFO.generalEmail;
  const founderEmail = cms.siteSettings?.founderEmail || ORGANIZATION_INFO.founderEmail;
  const whatsappUrl = cms.siteSettings?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl;
  const whatsappDisplay = cms.siteSettings?.whatsappDisplay || ORGANIZATION_INFO.whatsappDisplay;
  const location = cms.siteSettings?.location || ORGANIZATION_INFO.location;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setErrorMsg(null);
    setFallbackMailtoHref(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!emailRegex.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 2) {
      setErrorMsg('Please enter a subject.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Please write a message of at least 10 characters.');
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = `[${purpose}] ${subject.trim()}`;
    const cleanMessage = message.trim();

    const mailtoBody = [
      `Inquiry Category: ${purpose}`,
      `Name: ${cleanName}`,
      `Email: ${cleanEmail}`,
      '',
      cleanMessage,
    ].join('\n');
    const mailtoHref = `mailto:${generalEmail}?cc=${encodeURIComponent(
      founderEmail
    )}&subject=${encodeURIComponent(`[GRSEI Contact] ${cleanSubject}`)}&body=${encodeURIComponent(
      mailtoBody
    )}`;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          subject: cleanSubject,
          message: cleanMessage,
          website_url: honeypot,
          formLoadedAt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok !== true || data?.emailDelivered !== true) {
        if (
          res.status === 404 ||
          res.status === 405 ||
          res.status === 502 ||
          res.status === 503 ||
          data.code === 'EMAIL_SERVICE_UNCONFIGURED' ||
          data.code === 'EMAIL_DELIVERY_FAILED' ||
          data?.emailDelivered === false
        ) {
          setFallbackMailtoHref(mailtoHref);
        }
        setErrorMsg(
          data.error ||
            'Could not deliver your message through the email service right now. Please try again or use the email button below.'
        );
      } else {
        submissionSeqRef.current += 1;
        const payloadFingerprint = `${cleanEmail.toLowerCase()}|${cleanSubject.toLowerCase()}|${cleanMessage.slice(0, 120).toLowerCase()}`;
        trackContactConversion(cms.googleAds, {
          value: 1.0,
          currency: 'USD',
          dedupeKey: payloadFingerprint,
          submissionId: typeof data?.id === 'string' ? data.id : undefined,
        });
        if (purpose === 'Volunteer Application' || /\bvolunteer(ing|s)?\b/i.test(cleanSubject)) {
          trackVolunteerApplicationSubmit({
            source: 'contact_volunteer_inquiry',
            dedupeKey: payloadFingerprint,
          });
        }
        setSubmissionResult({
          emailDelivered: true,
          mailtoHref,
        });
        setSubmitted(true);
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setFallbackMailtoHref(mailtoHref);
      setErrorMsg('Connection error. Use the button below to send directly via your email app.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Contact Us – Giharo, Burundi | GRSEI"
        description="Contact GRSEI for general inquiries, partnerships, donor questions, media outreach, or volunteering via contact@grseirefugeesports.org or WhatsApp +257 61 82 58 38."
      />

      {/* Page Header */}
      <section className="bg-[#0A2240] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4 grsei-reveal">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F59E0B]">
              Get In Touch
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Contact GRSEI
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              Reach our team regarding general inquiries, international partnerships, donor support, media interviews, or community volunteering in Giharo, Burundi.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Grid */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Official Channels */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">
                  Official Channels
                </h2>

                <div className="space-y-5 text-sm">
                  <div className="flex items-start gap-3.5">
                    <Mail className="w-5 h-5 text-[#D97706] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        General Inquiries
                      </p>
                      <a
                        href={`mailto:${generalEmail}`}
                        onClick={() => trackEmailClick('/contact')}
                        className="font-medium text-[#0A2240] hover:text-[#15803D] break-all"
                      >
                        {generalEmail}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <Mail className="w-5 h-5 text-[#0A2240] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Founder &amp; Executive Director ({ORGANIZATION_INFO.founder})
                      </p>
                      <a
                        href={`mailto:${founderEmail}`}
                        onClick={() => trackEmailClick('/contact')}
                        className="font-medium text-[#0A2240] hover:text-[#15803D] break-all"
                      >
                        {founderEmail}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <Phone className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        WhatsApp
                      </p>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackWhatsAppClick('/contact')}
                        className="inline-flex items-center gap-1.5 font-medium text-[#0A2240] hover:text-[#15803D]"
                      >
                        <span>{whatsappDisplay}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <MapPin className="w-5 h-5 text-[#D97706] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Operating Base
                      </p>
                      <p className="font-medium text-[#0A2240]">{location}</p>
                      <p className="text-xs text-slate-500">www.grseirefugeesports.org</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Validated Contact Form */}
            <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
              <div className="space-y-2">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
                  Send a Message
                </h2>
                <p className="text-sm text-slate-600">
                  Select an inquiry category and write to our leadership team directly.
                </p>
              </div>

              {submitted ? (
                <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 space-y-4">
                  <div className="flex items-center gap-2 text-[#15803D] font-semibold">
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Message Sent Successfully</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Thank you for contacting GRSEI. Your message has been forwarded directly to{' '}
                    <strong className="text-[#0A2240]">{generalEmail}</strong> and{' '}
                    <strong className="text-[#0A2240]">{founderEmail}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setSubmissionResult(null);
                    }}
                    className="text-sm font-semibold text-[#0A2240] underline"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate aria-busy={submitting}>
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website">Leave blank</label>
                    <input
                      id="contact-website"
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
                          <span>Send Message via Email App</span>
                        </a>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="contact-purpose" className="block text-sm font-medium text-[#0A2240]">
                      Inquiry Purpose *
                    </label>
                    <select
                      id="contact-purpose"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0B1F3A] border border-slate-300 rounded-lg focus:border-[#0A2240]"
                    >
                      {INQUIRY_PURPOSES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label htmlFor="contact-name" className="block text-sm font-medium text-[#0A2240]">
                        Your Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0B1F3A] placeholder:text-slate-400 border border-slate-300 rounded-lg focus:border-[#0A2240]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="contact-email" className="block text-sm font-medium text-[#0A2240]">
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0B1F3A] placeholder:text-slate-400 border border-slate-300 rounded-lg focus:border-[#0A2240]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-subject" className="block text-sm font-medium text-[#0A2240]">
                      Subject *
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="How can we assist you?"
                      className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0B1F3A] placeholder:text-slate-400 border border-slate-300 rounded-lg focus:border-[#0A2240]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-message" className="block text-sm font-medium text-[#0A2240]">
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your message here..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0B1F3A] placeholder:text-slate-400 border border-slate-300 rounded-lg focus:border-[#0A2240]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                    </button>
                    <p className="text-xs text-slate-500">
                      Protected under GRSEI{' '}
                      <Link to="/privacy" className="text-[#0A2240] underline">
                        Privacy &amp; Safeguarding Policies
                      </Link>
                      .
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
