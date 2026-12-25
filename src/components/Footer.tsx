import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  MapPin,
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
  const infoEmail = ORGANIZATION_INFO.infoEmail;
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
    const mailtoHref = `mailto:${generalEmail}?subject=${encodeURIComponent(
      '[GRSEI Newsletter Subscription]'
    )}&body=${encodeURIComponent(mailtoBody)}`;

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
    <footer className="bg-[#0A2A5E] text-white/90 border-t-4 border-[#E67E22]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 lg:pt-14">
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
                <span className="block font-serif text-2xl font-bold text-white tracking-wide">
                  GRSEI
                </span>
                <span className="block text-xs font-medium italic text-[#FFD700]">
                  {ORGANIZATION_INFO.tagline}
                </span>
              </div>
            </Link>

            <p className="text-sm font-semibold text-white">
              {ORGANIZATION_INFO.fullName}
            </p>
            <p className="text-sm text-white/80 leading-relaxed max-w-sm">
              {cms.siteSettings?.footerMission || ORGANIZATION_INFO.mission}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-white/80">
              <a
                href={ORGANIZATION_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD700] transition-colors"
              >
                Facebook
              </a>
              <span className="text-white/30" aria-hidden="true">·</span>
              <a
                href={ORGANIZATION_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD700] transition-colors"
              >
                Instagram
              </a>
              <span className="text-white/30" aria-hidden="true">·</span>
              <a
                href={ORGANIZATION_INFO.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD700] transition-colors"
              >
                LinkedIn
              </a>
              <span className="text-white/30" aria-hidden="true">·</span>
              <a
                href={ORGANIZATION_INFO.officialYoutubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#FFD700] transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#FFD700]">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="text-white/80 hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/about" className="text-white/80 hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/our-work" className="text-white/80 hover:text-white transition-colors">Our Work</Link></li>
              <li><Link to="/impact" className="text-white/80 hover:text-white transition-colors">Our Impact</Link></li>
              <li><Link to="/talent-unbound" className="text-white/80 hover:text-white transition-colors">Talent Unbound</Link></li>
              <li><Link to="/news" className="text-white/80 hover:text-white transition-colors">News &amp; Stories</Link></li>
              <li><Link to="/partners" className="text-white/80 hover:text-white transition-colors">Our Partners</Link></li>
              <li><Link to="/contact" className="text-white/80 hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>

          {/* Our Programmes */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#FFD700]">
              Programs
            </h3>
            <ul className="space-y-2.5 text-sm">
              {cms.programmes.map((prog) => (
                <li key={prog.id}>
                  <Link
                    to={`/our-work#${prog.slug}`}
                    className="text-white/80 hover:text-white transition-colors"
                  >
                    {prog.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Donate CTA */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#FFD700]">
              Contact &amp; Support
            </h3>
            <ul className="space-y-3 text-sm text-white/85">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#FFD700] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <a
                    href={`mailto:${generalEmail}`}
                    onClick={() => trackEmailClick('/footer')}
                    className="block text-[#FFD700] hover:underline break-all font-medium"
                  >
                    {generalEmail}
                  </a>
                  <a
                    href={`mailto:${infoEmail}`}
                    onClick={() => trackEmailClick('/footer')}
                    className="block text-xs text-white/80 hover:text-white transition-colors break-all"
                  >
                    {infoEmail}
                  </a>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#27AE60] shrink-0" aria-hidden="true" />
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
                <MapPin className="w-4 h-4 text-[#E67E22] shrink-0" aria-hidden="true" />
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
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg transition-colors"
              >
                <span>Donate Now</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Newsletter Bar */}
        <div className="mt-12 p-6 sm:p-8 rounded-xl bg-[#1A4A8A]/45 border border-white/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FFD700]">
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
                      className="text-xs font-medium text-[#E67E22] underline"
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
                      className="sm:col-span-4 px-3.5 py-2.5 text-sm bg-[#0A2A5E] text-white placeholder:text-slate-400 rounded-lg border border-white/15 focus:border-[#E67E22]"
                    />
                    <input
                      type="email"
                      required
                      aria-label="Email address"
                      value={subEmail}
                      onChange={(e) => setSubEmail(e.target.value)}
                      placeholder="Enter your email address *"
                      className="sm:col-span-5 px-3.5 py-2.5 text-sm bg-[#0A2A5E] text-white placeholder:text-slate-400 rounded-lg border border-white/15 focus:border-[#E67E22]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="sm:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A2A5E] bg-[#E67E22] hover:bg-[#E67E22] rounded-lg transition-colors"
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
              className="text-slate-500/80 hover:text-slate-200 transition-colors tracking-wide"
            >
              GRSEI
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
