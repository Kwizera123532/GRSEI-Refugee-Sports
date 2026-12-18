import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ExternalLink } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';

const NAV_ITEMS = [
  { label: 'Home', to: '/', match: ['/'] },
  { label: 'About Us', to: '/about', match: ['/about'] },
  { label: 'Our Work', to: '/our-work', match: ['/our-work', '/programmes'] },
  { label: 'Our Impact', to: '/impact', match: ['/impact'] },
  { label: 'News & Stories', to: '/news', match: ['/news'] },
  { label: 'Our Partners', to: '/partners', match: ['/partners', '/partner'] },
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
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_12px_rgba(10,34,64,0.05)]">
      {/* Subtle international brand ribbon */}
      <div
        className="h-1 w-full bg-gradient-to-r from-[#0A2240] via-[#15803D] to-[#D97706]"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Lockup (single-line, no status pill or subtitle clutter) */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          aria-label="GRSEI Home"
        >
          <img
            src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
            alt="GRSEI Official Logo"
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain shrink-0"
          />
          <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#0A2240]">
            GRSEI
          </span>
        </Link>

        {/* Zone 2: Clean Single-Line Navigation */}
        <nav
          className="hidden lg:flex items-center gap-5 xl:gap-7 text-sm font-medium text-slate-600"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.match);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 ${
                  active
                    ? 'text-[#0A2240] border-[#15803D] font-semibold'
                    : 'border-transparent hover:text-[#0A2240] hover:border-slate-300'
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
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] border border-[#D97706]/30 rounded-lg shadow-[0_6px_18px_-6px_rgba(21,128,61,0.45)] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <span>Donate Now</span>
            <ExternalLink className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0A2240] hover:bg-slate-100 transition-colors"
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
          className="lg:hidden bg-white border-t border-slate-200 px-4 sm:px-6 py-5 space-y-2 shadow-xl max-h-[82vh] overflow-y-auto"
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
                      ? 'bg-[#0A2240] text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-[#0A2240]'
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
              <span>Donate Now</span>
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
