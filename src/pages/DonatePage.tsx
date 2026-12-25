import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck, Globe, HeartHandshake, Repeat, UtensilsCrossed } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { GENERATED_IMAGES, ORGANIZATION_INFO } from '../data/defaults';
import { SeoHead } from '../components/SeoHead';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';
import { GlobalGivingDonationForm } from '../components/GlobalGivingDonationForm';
import { GlobalGivingWidget } from '../components/GlobalGivingWidget';
import { ResilientImage } from '../components/ResilientImage';

export function DonatePage() {
  const { cms } = useCms();

  const handleDonateClick = () => {
    trackDonationCheckoutInitiated(cms.googleAds, { source: 'donate_page_cta' });
  };

  return (
    <>
      <SeoHead
        title="Christmas & New Year Meal Appeal – Donate Through GlobalGiving | GRSEI"
        description="Help refugee and vulnerable children in Giharo, Burundi share a warm Christmas and New Year meal and support youth sports, education, and peacebuilding via GlobalGiving (Project ID: 80457)."
      />

      {/* Clean Institutional Hero */}
      <section className="bg-gradient-to-br from-[#0A2A5E] to-[#1A4A8A] text-white">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FFD700]">
                <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
                <span>Noël &amp; Bonne Année Appeal · Project ID: {ORGANIZATION_INFO.globalGivingProjectId}</span>
              </p>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                Share a Warm Christmas &amp; New Year Meal With Vulnerable Children
              </h1>
              <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-2xl">
                This festive season, your generosity helps vulnerable and refugee children and families in Giharo celebrate Christmas and welcome the New Year with nourishing food, dignity, and year-round support through sport, learning, and peacebuilding.
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <a
                  href={ORGANIZATION_INFO.globalGivingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleDonateClick}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg transition-colors"
                >
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  <span>Donate Now on GlobalGiving</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleDonateClick}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white border border-white/40 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <Repeat className="w-4 h-4" aria-hidden="true" />
                  <span>Give Monthly</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-white/20 aspect-[16/11] shadow-md">
                <ResilientImage
                  src={GENERATED_IMAGES.academyCare}
                  alt="Youth sharing a community meal at the GRSEI Academy dining hall in Giharo"
                  className="w-full h-full object-cover"
                  fallbackTitle="GRSEI Academy Dining Hall"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main GlobalGiving Donation Experience */}
      <section className="py-16 sm:py-24 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Official GlobalGiving Donation Form */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6 shadow-sm">
              <div className="space-y-2.5 border-b border-slate-200 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A4A8A]">
                    Official GlobalGiving Checkout
                  </p>
                  <span className="font-mono text-xs font-semibold text-[#27AE60] tabular-nums">
                    Project #{ORGANIZATION_INFO.globalGivingProjectId}
                  </span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2A5E]">
                  {ORGANIZATION_INFO.globalGivingProjectName}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Choose a one-time or monthly contribution below ($10 – $85,000 USD). Clicking <strong className="text-[#0A2A5E]">Donate Now</strong> opens GlobalGiving&apos;s official encrypted cart in a new browser tab.
                </p>
              </div>

              <GlobalGivingDonationForm variant="page" showImpactNote />

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <p className="font-semibold text-[#0A2A5E]">Official Project Page</p>
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="text-[#1A4A8A] hover:underline break-all"
                  >
                    globalgiving.org/projects/hope-through-sports-empower-refugee-children/
                  </a>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                  <p className="font-semibold text-[#0A2A5E]">Short Link &amp; Recurring Giving</p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-0.5">
                    <a
                      href={ORGANIZATION_INFO.globalGivingShortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleDonateClick}
                      className="font-mono text-[#1A4A8A] hover:underline"
                    >
                      goto.gg/{ORGANIZATION_INFO.globalGivingProjectId}
                    </a>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <a
                      href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleDonateClick}
                      className="font-semibold text-[#27AE60] hover:underline"
                    >
                      Monthly Giving ↗
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Official GlobalGiving Widget, Button & Governance Clarity */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#27AE60]" aria-hidden="true" />
                    <h2 className="font-serif text-xl font-semibold text-[#0A2A5E]">
                      Official GlobalGiving Widget
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#27AE60] tabular-nums">
                    ID: {ORGANIZATION_INFO.globalGivingProjectId}
                  </span>
                </div>

                <GlobalGivingWidget />

                <div className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col items-center text-center space-y-3">
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#27AE60] shrink-0" aria-hidden="true" />
                    <span>Official GlobalGiving Donate Button</span>
                  </p>
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="inline-block bg-white rounded-lg p-1.5 border border-slate-200 hover:opacity-95 transition-opacity shadow-xs"
                  >
                    <img
                      src={ORGANIZATION_INFO.globalGivingButtonImageUrl}
                      alt="Donate Now on GlobalGiving"
                      className="h-11 w-auto"
                      loading="lazy"
                    />
                  </a>
                  <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
                    <a
                      href={ORGANIZATION_INFO.globalGivingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleDonateClick}
                      className="font-semibold text-[#0A2A5E] hover:text-[#1A4A8A] inline-flex items-center gap-1"
                    >
                      <span>Project Page</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    <span className="text-slate-300" aria-hidden="true">|</span>
                    <a
                      href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleDonateClick}
                      className="font-semibold text-[#27AE60] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Monthly Giving</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[#0A2A5E]">
                  GlobalGiving &amp; A.E.O.E.P Attribution
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  For clear transparency: the GlobalGiving project <em>&ldquo;{ORGANIZATION_INFO.globalGivingProjectName}&rdquo;</em> (Project ID: {ORGANIZATION_INFO.globalGivingProjectId}) was initially established under <strong className="text-[#0A2A5E]">A.E.O.E.P</strong>, a separate organization that previously served as an umbrella partner. GRSEI operates as an independent nonprofit initiative in Giharo, Burundi and directs supporters to this verified GlobalGiving campaign.
                </p>
                <Link
                  to="/transparency#financial"
                  className="inline-block text-xs font-semibold text-[#1A4A8A] hover:underline"
                >
                  Read Financial Stewardship &amp; Safeguarding Policies →
                </Link>
              </div>

              <div className="bg-[#0A2A5E] text-white rounded-2xl p-6 space-y-3">
                <h3 className="font-serif text-lg font-semibold">
                  Institutional Grants &amp; Direct Partnerships
                </h3>
                <p className="text-xs text-slate-200 leading-relaxed">
                  Foundations, NGOs, and corporate supporters seeking grant collaboration, equipment sponsorships, or leadership verification may connect with us directly.
                </p>
                <div className="flex flex-wrap gap-4 pt-1">
                  <Link
                    to="/contact"
                    className="inline-block text-xs font-semibold text-[#E67E22] hover:underline"
                  >
                    Contact GRSEI Leadership →
                  </Link>
                  <Link
                    to="/transparency"
                    className="inline-block text-xs font-semibold text-slate-200 hover:underline"
                  >
                    Safeguarding &amp; Policies →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
