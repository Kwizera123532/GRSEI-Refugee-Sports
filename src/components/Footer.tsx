import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  MapPin,
  Lock,
  Send,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { ORGANIZATION_INFO } from '../data/defaults';
import { useCms } from '../context/CmsContext';
import {
  trackDonationCheckoutInitiated,
  trackEmailClick,
  trackNewsletterSignup,
  trackWhatsAppClick,
} from '../lib/googleAds';
import { FestiveLights } from './FestiveLights';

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

  const generalEmail = cms.siteSettings?.generalEmail || ORGANIZATION_INFO.generalEmail;
  const founderEmail = cms.siteSettings?.founderEmail || ORGANIZATION_INFO.founderEmail;
  const whatsappUrl = cms.siteSettings?.whatsappUrl || ORGANIZATION_INFO.whatsappUrl;
  const whatsappDisplay = cms.siteSettings?.whatsappDisplay || ORGANIZATION_INFO.whatsappDisplay;
  const location = cms.siteSettings?.location || ORGANIZATION_INFO.location;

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
      'Please subscribe me to the GRSEI Newsletter.',
      '',
      `Name: ${cleanName || 'Subscriber'}`,
      `Email: ${cleanEmail}`,
    ].join('\n');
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
              'Automatic newsletter signup is not active on this server yet. Click below to complete via email.'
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
            ? 'Thank you for subscribing. Our team has confirmed your place on the GRSEI community list.'
            : 'Thank you for subscribing. Your email has been saved for GRSEI community updates.'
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
    <footer className="relative bg-[#041022] text-slate-200 border-t border-amber-200/20 overflow-hidden">
      <FestiveLights variant="footer" className="pt-0.5" />
      <div className="grsei-light-bokeh pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 lg:pt-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-10">
          {/* Organization Identity */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <span className="inline-flex items-center justify-center bg-white rounded-xl p-1.5 shadow-sm shrink-0">
                <img
                  src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
                  alt="GRSEI Official Logo"
                  className="h-11 w-11 object-contain"
                />
              </span>
              <div>
                <span className="block font-serif text-2xl font-bold text-white tracking-tight">
                  GRSEI
                </span>
                <span className="block text-xs font-medium text-[#F59E0B]">
                  {ORGANIZATION_INFO.tagline}
                </span>
              </div>
            </Link>

            <p className="text-sm font-medium text-white">
              {ORGANIZATION_INFO.fullName}
            </p>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              {cms.siteSettings?.footerMission || ORGANIZATION_INFO.mission}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
              <a
                href={ORGANIZATION_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F59E0B] transition-colors"
              >
                Facebook
              </a>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <a
                href={ORGANIZATION_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F59E0B] transition-colors"
              >
                Instagram
              </a>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <a
                href={ORGANIZATION_INFO.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F59E0B] transition-colors"
              >
                LinkedIn
              </a>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <a
                href={ORGANIZATION_INFO.officialYoutubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F59E0B] transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="text-slate-300 hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/about" className="text-slate-300 hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/our-work" className="text-slate-300 hover:text-white transition-colors">Our Work</Link></li>
              <li><Link to="/impact" className="text-slate-300 hover:text-white transition-colors">Our Impact</Link></li>
              <li><Link to="/talent-unbound" className="text-slate-300 hover:text-white transition-colors">Talent Unbound</Link></li>
              <li><Link to="/news" className="text-slate-300 hover:text-white transition-colors">News &amp; Stories</Link></li>
              <li><Link to="/partners" className="text-slate-300 hover:text-white transition-colors">Our Partners</Link></li>
              <li><Link to="/contact" className="text-slate-300 hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>

          {/* Our Programmes */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Programs
            </h3>
            <ul className="space-y-2.5 text-sm">
              {cms.programmes.map((prog) => (
                <li key={prog.id}>
                  <Link
                    to={`/our-work#${prog.slug}`}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {prog.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Donate CTA */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Contact &amp; Support
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <a
                    href={`mailto:${generalEmail}`}
                    onClick={() => trackEmailClick('/footer')}
                    className="block hover:text-white transition-colors break-all"
                  >
                    {generalEmail}
                  </a>
                  <a
                    href={`mailto:${founderEmail}`}
                    onClick={() => trackEmailClick('/footer')}
                    className="block text-xs text-slate-400 hover:text-white transition-colors break-all"
                  >
                    {founderEmail}
                  </a>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('/footer')}
                  className="hover:text-white transition-colors"
                >
                  {whatsappDisplay} (WhatsApp)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <span>{location}</span>
              </li>
            </ul>

            <div className="pt-1">
              <a
                href={ORGANIZATION_INFO.globalGivingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackDonationCheckoutInitiated(cms.googleAds, { source: 'footer_donate' })
                }
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
              >
                <span>Donate Now</span>
                <ExternalLink className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Newsletter Bar */}
        <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-[#0A2240] border border-white/12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                Community Newsletter
              </p>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                {cms.siteSettings?.footerNewsletterTitle || 'Stay Connected With Giharo'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {cms.siteSettings?.footerNewsletterDescription ||
                  'Receive seasonal updates, youth impact stories, and programme announcements from GRSEI.'}
              </p>
            </div>

            <div className="lg:col-span-7">
              {subscribedMsg ? (
                <div className="p-4 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-sm text-emerald-100 flex items-start gap-2.5">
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
                      className="sm:col-span-4 px-3.5 py-2.5 text-sm bg-[#06152B] text-white placeholder:text-slate-400 rounded-lg border border-white/15 focus:border-[#F59E0B]"
                    />
                    <input
                      type="email"
                      required
                      aria-label="Email address"
                      value={subEmail}
                      onChange={(e) => setSubEmail(e.target.value)}
                      placeholder="Enter your email address *"
                      className="sm:col-span-5 px-3.5 py-2.5 text-sm bg-[#06152B] text-white placeholder:text-slate-400 rounded-lg border border-white/15 focus:border-[#F59E0B]"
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#06152B] bg-[#F59E0B] hover:bg-[#D97706] rounded-lg transition-colors"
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

        {/* Bottom Legal & Subtle Staff Link */}
        <div className="mt-10 pt-7 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {currentYear} {ORGANIZATION_INFO.fullName}. Empowering Young Lives. Building Peace.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms of Use
            </Link>
            <Link to="/safeguarding" className="hover:text-white transition-colors">
              Safeguarding
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Staff Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
