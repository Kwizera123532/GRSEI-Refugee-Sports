import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck, Globe, HeartHandshake, Award, Repeat } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import { SeoHead } from '../components/SeoHead';
import {
  trackGoogleAdsConversion,
  trackGoogleAdsPageViewConversion,
} from '../lib/googleAds';
import { GlobalGivingDonationForm } from '../components/GlobalGivingDonationForm';
import { GlobalGivingWidget } from '../components/GlobalGivingWidget';

export function DonatePage() {
  const { cms } = useCms();

  useEffect(() => {
    trackGoogleAdsPageViewConversion(cms.googleAds, '/donate');
  }, [cms.googleAds]);

  const handleDonateClick = () => {
    trackGoogleAdsConversion(cms.googleAds, 'donation');
  };

  return (
    <>
      <SeoHead
        title="Support Refugee Children Through Sports – GlobalGiving | GRSEI"
        description="Support GRSEI – Giharo Refugee Sports & Entertainment Initiative through our official GlobalGiving project Hope Through Sports Empower Refugee Children (Project ID: 80457)."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#062044] via-[#0A3161] to-[#005CA8] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Official GlobalGiving Project · Project ID: {ORGANIZATION_INFO.globalGivingProjectId}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
              SUPPORT REFUGEE CHILDREN THROUGH SPORTS
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              Your donation helps GRSEI empower refugee and vulnerable children and young people through sports, education, talent development, peacebuilding, and community engagement.
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href={ORGANIZATION_INFO.globalGivingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDonateClick}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors shadow-sm"
              >
                <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                <span>DONATE NOW</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDonateClick}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#062044] bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-lg transition-colors"
              >
                <Repeat className="w-4 h-4" aria-hidden="true" />
                <span>GIVE MONTHLY</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={ORGANIZATION_INFO.globalGivingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDonateClick}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm sm:text-base font-semibold text-white border border-white/35 bg-[#0072CE]/25 hover:bg-[#0072CE]/45 rounded-lg transition-colors"
              >
                <span>SUPPORT OUR MISSION</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main GlobalGiving Donation Experience */}
      <section className="py-16 sm:py-24 bg-[#F6F9FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Complete Embedded Official GlobalGiving Donation Form */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6 shadow-sm">
              <div className="space-y-2.5 border-b border-slate-100 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                    Official GlobalGiving Donation Form
                  </p>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md tabular-nums">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Project ID: {ORGANIZATION_INFO.globalGivingProjectId}</span>
                  </span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A3161]">
                  {ORGANIZATION_INFO.globalGivingProjectName}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Select a one-time or monthly contribution and choose an amount below ($10 – $85,000 USD). Clicking <strong>Donate Now</strong> submits directly to GlobalGiving&apos;s secure cart in a new browser tab.
                </p>
              </div>

              <GlobalGivingDonationForm variant="page" showImpactNote />

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F6F9FC] border border-slate-200">
                  <p className="font-semibold text-[#0A3161]">Official Project URL</p>
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="text-[#0072CE] hover:underline break-all"
                  >
                    globalgiving.org/projects/hope-through-sports-empower-refugee-children/
                  </a>
                </div>
                <div className="p-3 rounded-lg bg-[#F6F9FC] border border-slate-200">
                  <p className="font-semibold text-[#0A3161]">Short Link &amp; Recurring Giving</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <a
                      href={ORGANIZATION_INFO.globalGivingShortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleDonateClick}
                      className="font-mono text-[#0072CE] hover:underline"
                    >
                      goto.gg/{ORGANIZATION_INFO.globalGivingProjectId}
                    </a>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <a
                      href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleDonateClick}
                      className="font-semibold text-[#15803D] hover:underline"
                    >
                      Monthly Giving ↗
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Official GlobalGiving Widget, Button & Legal Transparency */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                    <h2 className="font-serif text-xl font-semibold text-[#0A3161]">
                      Official GlobalGiving Widget
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#15803D] tabular-nums">
                    ID: {ORGANIZATION_INFO.globalGivingProjectId}
                  </span>
                </div>

                {/* Live Official GlobalGiving JavaScript Widget (isolated + fallback) */}
                <GlobalGivingWidget />

                {/* Official GlobalGiving Donate Now Button Graphic */}
                <div className="p-4 rounded-xl border border-[#0072CE]/25 bg-[#F6F9FC] flex flex-col items-center text-center space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#15803D] shrink-0" aria-hidden="true" />
                    <span>Official GlobalGiving Donate Button</span>
                  </p>
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="inline-block hover:opacity-90 transition-opacity"
                  >
                    <img
                      src={ORGANIZATION_INFO.globalGivingButtonImageUrl}
                      alt="Donate Now"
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
                      className="font-semibold text-[#0A3161] hover:text-[#0072CE] inline-flex items-center gap-1"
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
                      className="font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Monthly Giving</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[#0A3161]">
                  GlobalGiving &amp; A.E.O.E.P Governance Note
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  For full legal transparency: the GlobalGiving project <em>&ldquo;{ORGANIZATION_INFO.globalGivingProjectName}&rdquo;</em> (Project ID: {ORGANIZATION_INFO.globalGivingProjectId}) was set up under <strong>A.E.O.E.P</strong>, a separate organization that previously served as an umbrella organization. GRSEI operates independently in Burundi under official registration <strong>{cms.siteSettings?.registrationNumber || ORGANIZATION_INFO.registrationNumber}</strong>, and uses this GlobalGiving project as its official online fundraising destination.
                </p>
                <Link
                  to="/transparency#financial"
                  className="inline-block text-xs font-semibold text-[#0072CE] hover:underline"
                >
                  Read Financial Transparency &amp; Safeguarding Policies →
                </Link>
              </div>

              <div className="bg-[#0A3161] text-white rounded-2xl p-6 space-y-3">
                <h3 className="font-serif text-lg font-semibold">
                  Institutional Grants &amp; Direct Partnerships
                </h3>
                <p className="text-xs text-slate-200 leading-relaxed">
                  Foundations, NGOs, or institutional sponsors seeking grant documentation or official Burundi registration certificates ({cms.siteSettings?.registrationNumber || ORGANIZATION_INFO.registrationNumber}) may contact us directly.
                </p>
                <div className="flex flex-wrap gap-4 pt-1">
                  <Link
                    to="/contact"
                    className="inline-block text-xs font-semibold text-[#F59E0B] hover:underline"
                  >
                    Contact GRSEI Leadership →
                  </Link>
                  <Link
                    to="/transparency"
                    className="inline-block text-xs font-semibold text-white hover:underline"
                  >
                    Governance Charter →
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
