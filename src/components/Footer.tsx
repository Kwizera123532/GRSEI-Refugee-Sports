import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';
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
    <footer className="bg-[#36213E] text-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Logo + DONATE + GlobalGiving */}
          <div className="lg:col-span-3 space-y-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="inline-flex items-center justify-center bg-white p-1.5 shrink-0">
                <img
                  src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
                  alt="GRSEI Official Logo"
                  className="h-11 w-11 object-contain"
                />
              </span>
              <div>
                <span className="block text-2xl font-extrabold tracking-tight text-white">
                  GRSEI
                </span>
                <span className="block text-[11px] font-medium text-white/75">
                  Giharo, Burundi
                </span>
              </div>
            </Link>

            <div>
              <a
                href={ORGANIZATION_INFO.globalGivingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackDonationCheckoutInitiated(cms.googleAds, { source: 'footer_donate' })
                }
                className="inline-flex items-center justify-center px-7 py-2.5 text-[13px] font-bold uppercase tracking-[0.08em] text-[#36213E] bg-white hover:bg-[#EFEBF3] transition-colors"
              >
                Donate
              </a>
            </div>

            <p className="text-xs leading-relaxed text-white/75">
              Verified on GlobalGiving (Project #{ORGANIZATION_INFO.globalGivingProjectId}).{' '}
              Empowering refugee and host-community children and youth in Burundi.
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-white/80">
              <a
                href={ORGANIZATION_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors"
              >
                Facebook
              </a>
              <a
                href={ORGANIZATION_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors"
              >
                Instagram
              </a>
              <a
                href={ORGANIZATION_INFO.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors"
              >
                LinkedIn
              </a>
              <a
                href={ORGANIZATION_INFO.officialYoutubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>

          {/* Column 2: About Us */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-white">
              About Us
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link to="/about" className="hover:text-white transition-colors">Who We Are</Link></li>
              <li><Link to="/impact" className="hover:text-white transition-colors">Our Impact</Link></li>
              <li><Link to="/partners" className="hover:text-white transition-colors">Our Partners</Link></li>
              <li><Link to="/news" className="hover:text-white transition-colors">News &amp; Updates</Link></li>
              <li><Link to="/gallery" className="hover:text-white transition-colors">Photo Gallery</Link></li>
              <li><Link to="/talent-unbound" className="hover:text-white transition-colors">Talent Unbound</Link></li>
            </ul>
          </div>

          {/* Column 3: Our Programs */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-white">
              Our Programs
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              {cms.programmes.map((prog) => (
                <li key={prog.id}>
                  <Link
                    to={`/our-work#${prog.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {prog.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Policies */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-white">
              Our Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Use</Link></li>
              <li><Link to="/safeguarding" className="hover:text-white transition-colors">Safeguarding Policy</Link></li>
              <li><Link to="/transparency" className="hover:text-white transition-colors">Transparency</Link></li>
              <li><Link to="/donate" className="hover:text-white transition-colors">Ways to Give</Link></li>
            </ul>
          </div>

          {/* Column 5: Connect With Us */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-white">
              Connect With Us
            </h3>
            <ul className="space-y-2.5 text-sm text-white/85">
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-white/70 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1 min-w-0">
                  <a
                    href={`mailto:${generalEmail}`}
                    onClick={() => trackEmailClick('/footer')}
                    className="block hover:text-white break-all text-xs"
                  >
                    {generalEmail}
                  </a>
                  <a
                    href={`mailto:${infoEmail}`}
                    onClick={() => trackEmailClick('/footer')}
                    className="block text-white/75 hover:text-white break-all text-xs"
                  >
                    {infoEmail}
                  </a>
                </div>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('/footer')}
                  className="hover:text-white text-xs transition-colors"
                >
                  {whatsappDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
                <span className="text-xs text-white/80">{location}</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-5 py-2 text-xs font-bold uppercase tracking-[0.08em] text-white border border-white/70 hover:bg-white hover:text-[#36213E] transition-colors"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </div>

        {/* Clean Integrated Newsletter Signup Band */}
        <div className="mt-12 bg-[#2B1932] border border-white/10 p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-1">
              <h3 className="text-lg sm:text-xl font-bold text-white">
                {cms.siteSettings?.footerNewsletterTitle || 'Stay Connected With Giharo'}
              </h3>
              <p className="text-sm text-white/75 leading-relaxed">
                {cms.siteSettings?.footerNewsletterDescription ||
                  'Receive seasonal updates, youth impact stories, and programme announcements from GRSEI.'}
              </p>
            </div>

            <div className="lg:col-span-7">
              {subscribedMsg ? (
                <div className="p-4 bg-[#1F3A2E] border border-emerald-400/30 text-sm text-emerald-100 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p>{subscribedMsg}</p>
                    <button
                      type="button"
                      onClick={() => setSubscribedMsg(null)}
                      className="text-xs font-semibold text-white underline"
                    >
                      Subscribe another email
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="space-y-2.5" noValidate>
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
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      aria-label="Your name (optional)"
                      value={subName}
                      onChange={(e) => setSubName(e.target.value)}
                      placeholder="Your name (optional)"
                      className="sm:col-span-4 px-3.5 py-2.5 text-sm bg-white text-[#2D2636] placeholder:text-[#7B7285] border border-white focus:outline-2 focus:outline-[#B8862D]"
                    />
                    <input
                      type="email"
                      required
                      aria-label="Email address"
                      value={subEmail}
                      onChange={(e) => setSubEmail(e.target.value)}
                      placeholder="Email address *"
                      className="sm:col-span-5 px-3.5 py-2.5 text-sm bg-white text-[#2D2636] placeholder:text-[#7B7285] border border-white focus:outline-2 focus:outline-[#B8862D]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="sm:col-span-3 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-white bg-[#5B4573] hover:bg-[#6E558A] border border-white/25 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {submitting ? 'Joining...' : 'Subscribe'}
                    </button>
                  </div>
                  {subError && (
                    <div className="space-y-1.5" role="alert">
                      <p className="text-xs text-rose-200">{subError}</p>
                      {subFallbackHref && (
                        <a
                          href={subFallbackHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#36213E] bg-white hover:bg-[#EFEBF3]"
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
      </div>

      {/* Bottom Legal Bar */}
      <div className="bg-[#25152C] border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/70">
          <p>
            © {currentYear} {ORGANIZATION_INFO.fullName}. All rights reserved.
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
              className="text-white/40 hover:text-white/85 transition-colors tracking-wide"
            >
              GRSEI
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
