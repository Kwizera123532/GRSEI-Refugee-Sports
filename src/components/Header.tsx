import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';

type DropdownKey = 'about' | 'programs' | 'partners' | null;

export function Header() {
  const { pathname } = useLocation();
  const { cms } = useCms();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey>(null);
  const [mobileSection, setMobileSection] = useState<DropdownKey>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
    setMobileSection(null);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const aboutActive = ['/about', '/impact', '/transparency', '/safeguarding'].includes(pathname);
  const programsActive = ['/our-work', '/programmes'].includes(pathname);
  const partnersActive = ['/partners', '/partner', '/news', '/gallery'].includes(pathname);

  const toggleDropdown = (key: DropdownKey) => {
    setOpenDropdown((prev) => (prev === key ? null : key));
  };

  const navLinkBase =
    'inline-flex items-center gap-1 px-3 py-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150';

  return (
    <header className="grsei-site-header sticky top-0 z-40 w-full bg-white border-b border-[#E5E0EA]">
      <div
        ref={navRef}
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[84px] flex items-center justify-between gap-4 lg:gap-8"
      >
        {/* Zone 1: Clean Brand Lockup */}
        <Link
          to="/"
          className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          aria-label="GRSEI Home"
        >
          <img
            src={cms.siteSettings?.logoUrl || ORGANIZATION_INFO.logoUrl}
            alt="GRSEI Official Logo"
            className="h-10 w-10 lg:h-12 lg:w-12 object-contain shrink-0"
          />
          <span className="flex flex-col leading-none">
            <span className="text-[22px] lg:text-[26px] font-extrabold tracking-tight text-[#2D2636]">
              GRSEI
            </span>
            <span className="hidden sm:block text-[10px] font-semibold tracking-[0.06em] text-[#5E5569] mt-0.5">
              Refugee Sports &amp; Arts
            </span>
          </span>
        </Link>

        {/* Zone 2: Clean Single-Row Dropdown Navigation */}
        <nav
          className="hidden lg:flex items-center gap-1 xl:gap-2"
          aria-label="Primary navigation"
        >
          <Link
            to="/"
            className={`${navLinkBase} ${
              pathname === '/'
                ? 'bg-[#F3EFEA] text-[#2D2636] font-semibold'
                : 'text-[#2D2636] hover:text-[#5B4573] hover:bg-[#F6F4F8]'
            }`}
          >
            Home
          </Link>

          {/* About Us Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleDropdown('about')}
              aria-expanded={openDropdown === 'about'}
              className={`${navLinkBase} cursor-pointer ${
                aboutActive || openDropdown === 'about'
                  ? 'bg-[#F3EFEA] text-[#2D2636] font-semibold'
                  : 'text-[#2D2636] hover:text-[#5B4573] hover:bg-[#F6F4F8]'
              }`}
            >
              <span>About Us</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  openDropdown === 'about' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {openDropdown === 'about' && (
              <div className="absolute left-0 top-full mt-1 w-56 bg-white border border-[#E5E0EA] shadow-lg py-2 z-50">
                <Link
                  to="/about"
                  className="block px-4 py-2.5 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                >
                  Who We Are
                </Link>
                <Link
                  to="/impact"
                  className="block px-4 py-2.5 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                >
                  Our Impact
                </Link>
                <Link
                  to="/transparency"
                  className="block px-4 py-2.5 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                >
                  Transparency &amp; Accountability
                </Link>
                <Link
                  to="/safeguarding"
                  className="block px-4 py-2.5 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                >
                  Safeguarding Policy
                </Link>
              </div>
            )}
          </div>

          {/* Our Programs Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleDropdown('programs')}
              aria-expanded={openDropdown === 'programs'}
              className={`${navLinkBase} cursor-pointer ${
                programsActive || openDropdown === 'programs'
                  ? 'bg-[#F3EFEA] text-[#2D2636] font-semibold'
                  : 'text-[#2D2636] hover:text-[#5B4573] hover:bg-[#F6F4F8]'
              }`}
            >
              <span>Our Programs</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  openDropdown === 'programs' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {openDropdown === 'programs' && (
              <div className="absolute left-0 top-full mt-1 w-64 bg-white border border-[#E5E0EA] shadow-lg py-2 z-50">
                <Link
                  to="/our-work"
                  className="block px-4 py-2.5 text-sm font-semibold text-[#36213E] hover:bg-[#F6F4F8] border-b border-[#E5E0EA]"
                >
                  View All Programs
                </Link>
                {cms.programmes.map((prog) => (
                  <Link
                    key={prog.id}
                    to={`/our-work#${prog.slug}`}
                    className="block px-4 py-2 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                  >
                    {prog.title}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Our Partners Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleDropdown('partners')}
              aria-expanded={openDropdown === 'partners'}
              className={`${navLinkBase} cursor-pointer ${
                partnersActive || openDropdown === 'partners'
                  ? 'bg-[#F3EFEA] text-[#2D2636] font-semibold'
                  : 'text-[#2D2636] hover:text-[#5B4573] hover:bg-[#F6F4F8]'
              }`}
            >
              <span>Our Partners</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  openDropdown === 'partners' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {openDropdown === 'partners' && (
              <div className="absolute left-0 top-full mt-1 w-56 bg-white border border-[#E5E0EA] shadow-lg py-2 z-50">
                <Link
                  to="/partners"
                  className="block px-4 py-2.5 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                >
                  Partners &amp; Commitments
                </Link>
                <Link
                  to="/news"
                  className="block px-4 py-2.5 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                >
                  News &amp; Updates
                </Link>
                <Link
                  to="/gallery"
                  className="block px-4 py-2.5 text-sm text-[#2D2636] hover:bg-[#F6F4F8] hover:text-[#36213E]"
                >
                  Photo Gallery
                </Link>
              </div>
            )}
          </div>

          <Link
            to="/talent-unbound"
            className={`${navLinkBase} ${
              pathname === '/talent-unbound'
                ? 'bg-[#F3EFEA] text-[#2D2636] font-semibold'
                : 'text-[#2D2636] hover:text-[#5B4573] hover:bg-[#F6F4F8]'
            }`}
          >
            Talent Unbound
          </Link>

          <Link
            to="/contact"
            className={`${navLinkBase} ${
              pathname === '/contact'
                ? 'bg-[#F3EFEA] text-[#2D2636] font-semibold'
                : 'text-[#2D2636] hover:text-[#5B4573] hover:bg-[#F6F4F8]'
            }`}
          >
            Contact
          </Link>
        </nav>

        {/* Zone 3: Outlined Rectangular DONATE Button (Luena Foundation Style) */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={ORGANIZATION_INFO.globalGivingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackDonationCheckoutInitiated(cms.googleAds, { source: 'header_desktop' })
            }
            className="hidden sm:inline-flex items-center justify-center px-6 py-2.5 text-[13px] font-bold uppercase tracking-[0.08em] text-[#36213E] bg-white border-2 border-[#36213E] hover:bg-[#36213E] hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Donate
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#2D2636] hover:bg-[#F6F4F8] transition-colors"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Accessible Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="lg:hidden bg-white border-t border-[#E5E0EA] px-4 sm:px-6 py-5 space-y-1 shadow-xl max-h-[82vh] overflow-y-auto"
          aria-label="Mobile navigation"
        >
          <Link
            to="/"
            className={`block px-3 py-3 text-base font-medium border-b border-[#EFEBF3] ${
              pathname === '/' ? 'text-[#36213E] font-semibold bg-[#F6F4F8]' : 'text-[#2D2636]'
            }`}
          >
            Home
          </Link>

          {/* Mobile About */}
          <div className="border-b border-[#EFEBF3]">
            <button
              type="button"
              onClick={() => setMobileSection((s) => (s === 'about' ? null : 'about'))}
              className="w-full flex items-center justify-between px-3 py-3 text-base font-medium text-[#2D2636]"
            >
              <span>About Us</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  mobileSection === 'about' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileSection === 'about' && (
              <div className="pb-2 pl-6 space-y-1">
                <Link to="/about" className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]">
                  Who We Are
                </Link>
                <Link to="/impact" className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]">
                  Our Impact
                </Link>
                <Link
                  to="/transparency"
                  className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]"
                >
                  Transparency &amp; Accountability
                </Link>
                <Link
                  to="/safeguarding"
                  className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]"
                >
                  Safeguarding Policy
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Programs */}
          <div className="border-b border-[#EFEBF3]">
            <button
              type="button"
              onClick={() => setMobileSection((s) => (s === 'programs' ? null : 'programs'))}
              className="w-full flex items-center justify-between px-3 py-3 text-base font-medium text-[#2D2636]"
            >
              <span>Our Programs</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  mobileSection === 'programs' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileSection === 'programs' && (
              <div className="pb-2 pl-6 space-y-1">
                <Link
                  to="/our-work"
                  className="block py-2 text-sm font-semibold text-[#36213E]"
                >
                  View All Programs
                </Link>
                {cms.programmes.map((prog) => (
                  <Link
                    key={prog.id}
                    to={`/our-work#${prog.slug}`}
                    className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]"
                  >
                    {prog.title}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Partners */}
          <div className="border-b border-[#EFEBF3]">
            <button
              type="button"
              onClick={() => setMobileSection((s) => (s === 'partners' ? null : 'partners'))}
              className="w-full flex items-center justify-between px-3 py-3 text-base font-medium text-[#2D2636]"
            >
              <span>Our Partners</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  mobileSection === 'partners' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileSection === 'partners' && (
              <div className="pb-2 pl-6 space-y-1">
                <Link
                  to="/partners"
                  className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]"
                >
                  Partners &amp; Commitments
                </Link>
                <Link to="/news" className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]">
                  News &amp; Updates
                </Link>
                <Link
                  to="/gallery"
                  className="block py-2 text-sm text-[#5E5569] hover:text-[#36213E]"
                >
                  Photo Gallery
                </Link>
              </div>
            )}
          </div>

          <Link
            to="/talent-unbound"
            className="block px-3 py-3 text-base font-medium text-[#2D2636] border-b border-[#EFEBF3]"
          >
            Talent Unbound
          </Link>
          <Link
            to="/contact"
            className="block px-3 py-3 text-base font-medium text-[#2D2636] border-b border-[#EFEBF3]"
          >
            Contact
          </Link>

          <div className="pt-4 flex flex-col gap-2.5">
            <a
              href={ORGANIZATION_INFO.globalGivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setMobileOpen(false);
                trackDonationCheckoutInitiated(cms.googleAds, { source: 'header_mobile' });
              }}
              className="w-full inline-flex items-center justify-center px-5 py-3 text-sm font-bold uppercase tracking-[0.08em] text-white bg-[#36213E] hover:bg-[#4A355E] transition-colors"
            >
              Donate Now
            </a>
            <Link
              to="/donate"
              className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#36213E] border-2 border-[#36213E] hover:bg-[#F6F4F8]"
            >
              More Ways to Give
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
