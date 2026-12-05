import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, Globe, Lock, Send, CheckCircle2 } from 'lucide-react';
import { ORGANIZATION_INFO } from '../data/defaults';
import { useCms } from '../context/CmsContext';
import {
  trackDonationCheckoutInitiated,
  trackNewsletterSignup,
} from '../lib/googleAds';

export function Footer() {
  const { cms } = useCms();
  const currentYear = new Date().getFullYear();
  const [formLoadedAt] = useState<number>(() => Date.now());
  const [subName, setSubName] = useState('');
  const [subEmail, setSubEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [subscribedMsg, setSubscribedMsg] = useState<string | null>(null);
  const [subError, setSubError] = useState<string | null>(null);
  const [subFallbackHref, setSubFallbackHref] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setSubError(null);
    setSubscribedMsg(null);
    setSubFallbackHref(null);

    const cleanEmail = subEmail.trim();
    const cleanName = subName.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSubError('Please enter a valid email address.');
      return;
    }

    const mailtoBody = [
      `Please subscribe me to the GRSEI Newsletter.`,
      ``,
      `Name: ${cleanName || 'Subscriber'}`,
      `Email: ${cleanEmail}`,
    ].join('\n');
    const generalEmail = cms.siteSettings?.generalEmail || ORGANIZATION_INFO.generalEmail;
    const founderEmail = cms.siteSettings?.founderEmail || ORGANIZATION_INFO.founderEmail;
    const mailtoHref = `mailto:${generalEmail}?cc=${encodeURIComponent(
      founderEmail
    )}&subject=${encodeURIComponent('[GRSEI Newsletter Subscription]')}&body=${encodeURIComponent(
      mailtoBody
    )}`;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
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
          setSubFallbackHref(mailtoHref);
          setSubError(
            data.error ||
              'Automatic newsletter email is not active on this server yet. Click below to complete via email.'
          );
        } else {
          setSubError(data.error || 'Could not subscribe right now. Please try again.');
        }
      } else if (data.alreadySubscribed) {
        setSubscribedMsg('You are already subscribed to GRSEI updates.');
        setSubEmail('');
        setSubName('');
      } else {
        trackNewsletterSignup(cms.googleAds, { dedupeKey: cleanEmail.toLowerCase() });
        setSubscribedMsg(
          data.emailDelivered
            ? 'Subscribed! You have been added to the GRSEI newsletter and our team has been notified.'
            : 'Subscribed! Your email has been saved for GRSEI community updates.'
        );
        setSubEmail('');
        setSubName('');
      }
    } catch {
      setSubFallbackHref(mailtoHref);
      setSubError('Connection issue. Click below to complete your subscription by email.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#030712] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Organization Identity */}
          <div className="lg:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <span className="inline-flex items-center justify-center bg-white rounded-xl p-1.5 shadow-sm shrink-0">
                <img
                  src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
                  alt="GRSEI Official Logo"
                  className="h-12 w-12 object-contain"
                />
              </span>
              <span className="font-serif text-2xl font-bold text-white tracking-tight group-hover:opacity-90 transition-opacity">
                GRSEI
              </span>
            </Link>
            <p className="text-sm font-medium text-[#F59E0B]">
              {ORGANIZATION_INFO.fullName}
            </p>
            <p className="text-sm text-slate-200 leading-relaxed max-w-md">
              {cms.siteSettings?.footerMission || ORGANIZATION_INFO.mission}
            </p>
            <div className="pt-2 text-xs font-mono text-slate-300 space-y-1">
              <p>Burundi Nonprofit Registration: {cms.siteSettings?.registrationNumber || ORGANIZATION_INFO.registrationNumber}</p>
              <p>Founded by {ORGANIZATION_INFO.founder} · {cms.siteSettings?.location || ORGANIZATION_INFO.location}</p>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-slate-300">
              Organization
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/about" className="text-slate-200 hover:text-white transition-colors">About GRSEI</Link></li>
              <li><Link to="/programmes" className="text-slate-200 hover:text-white transition-colors">Our Programmes</Link></li>
              <li><Link to="/impact" className="text-slate-200 hover:text-white transition-colors">Our Impact</Link></li>
              <li><Link to="/news" className="text-slate-200 hover:text-white transition-colors">News &amp; Blog</Link></li>
              <li><Link to="/talent-unbound" className="text-slate-200 hover:text-white transition-colors">Talent Unbound</Link></li>
              <li><Link to="/gallery" className="text-slate-200 hover:text-white transition-colors">Media Gallery</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-slate-300">
              Get Involved &amp; Policies
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={ORGANIZATION_INFO.globalGivingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'footer_donate' })
                  }
                  className="text-slate-200 hover:text-white transition-colors"
                >
                  Donate Now (GlobalGiving)
                </a>
              </li>
              <li>
                <a
                  href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackDonationCheckoutInitiated(cms.googleAds, { source: 'footer_monthly' })
                  }
                  className="text-slate-200 hover:text-white transition-colors"
                >
                  Give Monthly (GlobalGiving)
                </a>
              </li>
              <li><Link to="/donate" className="text-slate-200 hover:text-white transition-colors">Donation Form &amp; Details</Link></li>
              <li><Link to="/partner" className="text-slate-200 hover:text-white transition-colors">Partner With Us</Link></li>
              <li><Link to="/transparency" className="text-slate-200 hover:text-white transition-colors">Safeguarding &amp; Transparency</Link></li>
              <li><Link to="/contact" className="text-slate-200 hover:text-white transition-colors">Contact Us</Link></li>
              <li><Link to="/deployment" className="text-slate-200 hover:text-white transition-colors">Setup &amp; Domain Guide</Link></li>
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-slate-300">
              Direct Contact
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <a href={`mailto:${cms.siteSettings?.generalEmail || ORGANIZATION_INFO.generalEmail}`} className="block hover:text-white transition-colors break-all">
                    {cms.siteSettings?.generalEmail || ORGANIZATION_INFO.generalEmail}
                  </a>
                  <a href={`mailto:${cms.siteSettings?.founderEmail || ORGANIZATION_INFO.founderEmail}`} className="block text-xs text-slate-300 hover:text-white transition-colors break-all">
                    Founder: {cms.siteSettings?.founderEmail || ORGANIZATION_INFO.founderEmail}
                  </a>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <a
                  href={cms.siteSettings?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp: {cms.siteSettings?.whatsappDisplay || ORGANIZATION_INFO.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <span>{cms.siteSettings?.location || ORGANIZATION_INFO.location}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* GRSEI Newsletter Subscription Bar */}
        <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-[#09162B] border border-white/12 shadow-[0_18px_40px_-14px_rgba(2,6,16,0.85)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                GRSEI Newsletter
              </p>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                {cms.siteSettings?.footerNewsletterTitle || 'Receive Stories & Updates From Giharo'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {cms.siteSettings?.footerNewsletterDescription ||
                  'Join our mailing list to receive youth programme milestones, community events, and partnership updates.'}
              </p>
            </div>

            <div className="lg:col-span-7">
              {subscribedMsg ? (
                <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-100 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p>{subscribedMsg}</p>
                    <button
                      type="button"
                      onClick={() => setSubscribedMsg(null)}
                      className="text-xs font-medium text-[#F59E0B] underline"
                    >
                      Subscribe another email
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="space-y-3" noValidate>
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="newsletter-website">Website</label>
                    <input
                      id="newsletter-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <input
                      type="text"
                      aria-label="Your name (optional)"
                      value={subName}
                      onChange={(e) => setSubName(e.target.value)}
                      placeholder="Your name (optional)"
                      className="sm:col-span-4 px-3.5 py-2.5 text-sm bg-[#0F213E] text-slate-100 placeholder:text-slate-400 rounded-lg border border-white/15 focus:border-[#38BDF8]"
                    />
                    <input
                      type="email"
                      required
                      aria-label="Email address"
                      value={subEmail}
                      onChange={(e) => setSubEmail(e.target.value)}
                      placeholder="Enter your email address *"
                      className="sm:col-span-5 px-3.5 py-2.5 text-sm bg-[#0F213E] text-slate-100 placeholder:text-slate-400 rounded-lg border border-white/15 focus:border-[#38BDF8]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="sm:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>{submitting ? 'Joining...' : 'Subscribe'}</span>
                    </button>
                  </div>

                  {subError && (
                    <div className="space-y-2" role="alert">
                      <p className="text-xs text-red-300">{subError}</p>
                      {subFallbackHref && (
                        <a
                          href={subFallbackHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A3161] bg-[#F59E0B] hover:bg-[#D97706] rounded-lg transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Complete Subscription via Email</span>
                        </a>
                      )}
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Legal & Admin Row */}
        <div className="mt-10 pt-8 border-t border-[#1B5AA6]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
          <p>
            © {currentYear} {ORGANIZATION_INFO.fullName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/transparency#safeguarding" className="hover:text-white transition-colors">
              Child Safeguarding
            </Link>
            <Link to="/transparency#privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/transparency#terms" className="hover:text-white transition-colors">
              Terms of Use
            </Link>
            <a
              href={ORGANIZATION_INFO.globalGivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackDonationCheckoutInitiated(cms.googleAds, { source: 'footer_bottom' })
              }
              className="hover:text-white transition-colors"
            >
              Support Hope Through Sports
            </a>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin Portal</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
