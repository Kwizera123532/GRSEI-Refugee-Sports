import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ExternalLink } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';

const NAV_ITEMS = [
  { label: 'Home', to: '/', match: ['/'] },
  { label: 'About', to: '/about', match: ['/about'] },
  { label: 'Our Work', to: '/our-work', match: ['/our-work', '/programmes'] },
  { label: 'Impact', to: '/impact', match: ['/impact'] },
  { label: 'Talent Unbound', to: '/talent-unbound', match: ['/talent-unbound'] },
  { label: 'News', to: '/news', match: ['/news'] },
  { label: 'Partners', to: '/partners', match: ['/partners', '/partner'] },
  { label: 'Contact', to: '/contact', match: ['/contact'] },
];

export function Header() {
  const { pathname } = useLocation();
  const { cms } = useCms();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (matches: string[]) => matches.includes(pathname);

  return (
    <header className="grsei-site-header sticky top-2 z-40 mx-auto w-[calc(100%-1rem)] max-w-[1440px] rounded-full border border-cyan-200/20 bg-[#090d32]/80 text-white shadow-[0_12px_42px_rgba(0,0,0,.42),0_0_24px_rgba(82,73,255,.12)] backdrop-blur-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-3">
        {/* Zone 1: Brand Lockup */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          aria-label="GRSEI Home"
        >
          <img
            src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
            alt="GRSEI Official Logo"
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain shrink-0 drop-shadow-xs"
          />
          <span className="flex flex-col leading-none text-white">
            <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight">GRSEI</span>
            <span className="mt-1 hidden text-[8px] font-semibold tracking-wide text-blue-100/75 sm:block">Giharo Refugee Sports &amp; Entertainment Initiative</span>
          </span>
        </Link>

        {/* Zone 2: Clean Single-Line Navigation (includes Talent Unbound) */}
        <nav
          className="hidden lg:flex items-center gap-2 xl:gap-3 text-[11px] xl:text-xs font-semibold text-blue-50/90"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.match);
            const isTalent = item.to === '/talent-unbound';
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 ${
                  active
                    ? 'text-white border-fuchsia-400 font-semibold'
                    : isTalent
                    ? 'border-transparent text-blue-50 hover:text-fuchsia-300 hover:border-fuchsia-400'
                    : 'border-transparent text-blue-50/85 hover:text-cyan-200 hover:border-cyan-300'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Prominent Primary Donate CTA + Mobile Menu Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href={ORGANIZATION_INFO.globalGivingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackDonationCheckoutInitiated(cms.googleAds, { source: 'header_desktop' })
            }
            className="grsei-neon-cta hidden sm:inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold text-white transition-all duration-150 whitespace-nowrap shrink-0"
          >
            <span>Donate Now</span>
            <ExternalLink className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-full text-white hover:bg-white/10 transition-colors"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Accessible Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="lg:hidden mx-2 mt-3 rounded-3xl border border-cyan-200/20 bg-[#101744]/95 px-4 sm:px-6 py-5 space-y-2 shadow-2xl backdrop-blur-2xl max-h-[82vh] overflow-y-auto"
          aria-label="Mobile navigation"
        >
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.match);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`block px-3.5 py-2.5 rounded-lg text-base font-medium transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 text-white font-semibold'
                      : 'text-blue-50 hover:bg-white/10 hover:text-cyan-200'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-4 mt-3 border-t border-slate-200 flex flex-col gap-2.5">
            <a
              href={ORGANIZATION_INFO.globalGivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setMobileOpen(false);
                trackDonationCheckoutInitiated(cms.googleAds, { source: 'header_mobile' });
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
            >
              <span>Donate · Christmas &amp; New Year Appeal</span>
              <ExternalLink className="w-4 h-4 text-amber-200" aria-hidden="true" />
            </a>
            <Link
              to="/donate"
              className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-[#0A2240] border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Donation Guide &amp; Project Details
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
