import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck, Globe, Lock, HeartHandshake, Award } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import { SeoHead } from '../components/SeoHead';
import { trackGoogleAdsConversion } from '../lib/googleAds';

const PRESET_AMOUNTS = [
  { amount: 10, note: 'Provides training bibs or balls for youth sessions' },
  { amount: 25, note: 'Supports creative arts & drumming workshop materials' },
  { amount: 50, note: 'Equips a local youth team or women skills circle' },
  { amount: 100, note: 'Helps fund digital literacy & mentoring activities' },
  { amount: 250, note: 'Sponsors a full community peace tournament day' },
];

export function DonatePage() {
  const { cms } = useCms();
  const [selectedAmount, setSelectedAmount] = useState<number>(50);

  const selectedLevel =
    PRESET_AMOUNTS.find((item) => item.amount === selectedAmount) || PRESET_AMOUNTS[2];

  const handleDonateClick = () => {
    trackGoogleAdsConversion(cms.googleAds, 'donation', {
      value: selectedAmount,
    });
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
                href={ORGANIZATION_INFO.globalGivingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDonateClick}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#062044] bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-lg transition-colors"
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
            {/* Left: Official GlobalGiving Call-to-Action & Impact Guide */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-8 shadow-sm">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                  Official Donation Destination
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A3161]">
                  {ORGANIZATION_INFO.globalGivingProjectName}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  GlobalGiving is GRSEI&apos;s official online donation platform. All contributions are processed securely directly on GlobalGiving&apos;s website—GRSEI never collects credit card details on this site.
                </p>
              </div>

              {/* Highlighted GlobalGiving Project Box */}
              <div className="p-6 rounded-2xl bg-[#F6F9FC] border border-[#0072CE]/25 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md tabular-nums">
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>GlobalGiving Project ID: {ORGANIZATION_INFO.globalGivingProjectId}</span>
                    </div>
                    <p className="text-base font-semibold text-[#0A3161]">
                      {ORGANIZATION_INFO.globalGivingProjectName}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-lg">
                      Click either button below to open our official GlobalGiving donation page in a new browser tab and complete your gift securely.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors shadow-sm"
                  >
                    <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                    <span>DONATE NOW</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#0A3161] bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors"
                  >
                    <span>SUPPORT OUR MISSION</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>Securely processed on GlobalGiving — GRSEI never stores card data</span>
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    Short URL: goto.gg/{ORGANIZATION_INFO.globalGivingProjectId}
                  </span>
                </div>
              </div>

              {/* Impact Guide Selector */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Suggested Gift Impact Guide (USD)
                  </p>
                  <p className="text-xs text-slate-600">
                    Explore how different contribution levels support children and youth in Giharo before giving on GlobalGiving:
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {PRESET_AMOUNTS.map((item) => {
                    const active = selectedAmount === item.amount;
                    return (
                      <button
                        key={item.amount}
                        type="button"
                        onClick={() => setSelectedAmount(item.amount)}
                        className={`py-3 px-3 rounded-xl border text-center font-mono text-base font-semibold tabular-nums transition-colors ${
                          active
                            ? 'bg-[#0A3161] text-white border-[#0A3161]'
                            : 'bg-white text-[#0A3161] border-slate-300 hover:border-[#0072CE]'
                        }`}
                      >
                        ${item.amount}
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-3">
                    <HeartHandshake className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#0A3161] font-mono tabular-nums">
                        ${selectedLevel.amount} USD Impact Guide
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {selectedLevel.note}
                      </p>
                    </div>
                  </div>
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors shrink-0"
                  >
                    <span>Contribute ${selectedLevel.amount} on GlobalGiving</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right: Official GlobalGiving Verification & Legal Transparency */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                  <h2 className="font-serif text-xl font-semibold text-[#0A3161]">
                    Verified Donation Platform
                  </h2>
                </div>

                <div className="p-4 rounded-xl border border-[#0072CE]/30 bg-[#F6F9FC] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-sans text-sm font-semibold text-[#0A3161] flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                      <span>GlobalGiving</span>
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#15803D] tabular-nums">
                      ID: {ORGANIZATION_INFO.globalGivingProjectId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Project Name: <strong>{ORGANIZATION_INFO.globalGivingProjectName}</strong>. All online donations are processed securely by GlobalGiving in a separate encrypted browser tab.
                  </p>
                  <a
                    href={ORGANIZATION_INFO.globalGivingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDonateClick}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                  >
                    <span>Make a Donation on GlobalGiving</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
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
