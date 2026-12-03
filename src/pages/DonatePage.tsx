import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck, Globe, Lock, HeartHandshake } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ORGANIZATION_INFO } from '../data/defaults';
import { isSafeHttpUrl } from '../lib/supabase';
import { SeoHead } from '../components/SeoHead';
import { DonorboxWidget } from '../components/DonorboxWidget';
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

  const extraActiveProviders = cms.paymentProviders.filter(
    (p) =>
      p.status === 'active' &&
      p.id !== 'betterworld' &&
      p.id !== 'donorbox' &&
      !p.hostedCheckoutUrl.toLowerCase().includes('betterworld.org')
  );

  const selectedLevel =
    PRESET_AMOUNTS.find((item) => item.amount === selectedAmount) || PRESET_AMOUNTS[2];

  return (
    <>
      <SeoHead
        title="Donate – Empowering Young Lives. Building Peace. | GRSEI"
        description="Support GRSEI in Giharo, Burundi securely via our official Donorbox fundraising campaign."
      />

      {/* Page Header */}
      <section className="bg-gradient-to-br from-[#062044] via-[#0A3161] to-[#005CA8] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Official Donorbox Fundraising Campaign
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight">
              {ORGANIZATION_INFO.campaignTitle}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              Every contribution supports safe youth sports, creative workshops, digital literacy, and community cohesion for refugee and vulnerable families in Giharo, Burundi.
            </p>
          </div>
        </div>
      </section>

      {/* Main Donorbox Donation Experience */}
      <section className="py-16 sm:py-24 bg-[#F6F9FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Official Donorbox Instant Popup + Direct Campaign Link */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-8 shadow-sm">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                  Verified Online Giving
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A3161]">
                  Donate Securely via Donorbox
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Donorbox is GRSEI&apos;s official and verified donation platform. Click the Donate button below to open the encrypted popup checkout right on this page, or open our Donorbox campaign page directly.
                </p>
              </div>

              {/* Highlighted Donorbox Widget Box */}
              <div className="p-6 rounded-2xl bg-[#F6F9FC] border border-[#0072CE]/25 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#0A3161]">
                      Instant Donorbox Popup Checkout
                    </p>
                    <p className="text-xs text-slate-600">
                      Opens Donorbox&apos;s hosted encrypted checkout — available payment methods and recurring options appear inside Donorbox.
                    </p>
                  </div>
                  <DonorboxWidget className="min-h-[44px] flex items-center" />
                </div>

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>Encrypted Donorbox checkout — GRSEI never stores card details</span>
                  </span>
                  <a
                    href={ORGANIZATION_INFO.donorboxUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackGoogleAdsConversion(cms.googleAds, 'donation', {
                        value: selectedAmount,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0072CE] hover:text-[#0A3161] hover:underline"
                  >
                    <span>Open Donorbox Campaign Page</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Impact Guide Selector */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Suggested Gift Impact Guide (USD)
                  </p>
                  <p className="text-xs text-slate-600">
                    Explore how different contribution levels empower children, youth, and women in Giharo:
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

                <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start gap-3">
                  <HeartHandshake className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#0A3161] font-mono tabular-nums">
                      ${selectedLevel.amount} USD Impact
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {selectedLevel.note}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Verification, Transparency & Any Extra Active Admin Channels */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                  <h2 className="font-serif text-xl font-semibold text-[#0A3161]">
                    Verified Donation Channel
                  </h2>
                </div>

                <div className="p-4 rounded-xl border border-[#0072CE]/30 bg-[#F6F9FC] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-sans text-sm font-semibold text-[#0A3161] flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                      <span>Donorbox Official Campaign</span>
                    </h3>
                    <span className="text-xs font-semibold text-[#15803D]">
                      Active &amp; Verified
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    All online donations to GRSEI are processed exclusively through our verified Donorbox campaign: Empowering Young Lives. Building Peace.
                  </p>
                  <a
                    href={ORGANIZATION_INFO.donorboxUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                  >
                    <span>Donate on Donorbox</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                {extraActiveProviders.map((provider) => {
                  const hasSafeUrl = isSafeHttpUrl(provider.hostedCheckoutUrl);
                  return (
                    <div
                      key={provider.id}
                      className="p-4 rounded-xl border border-slate-200 bg-[#F6F9FC] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-sans text-sm font-semibold text-[#0A3161]">
                          {provider.name}
                        </h3>
                        <span className="text-xs font-semibold text-[#15803D]">Active</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {provider.description}
                      </p>
                      {hasSafeUrl && (
                        <a
                          href={provider.hostedCheckoutUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
                        >
                          <span>Donate via {provider.name}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {provider.instructions && (
                        <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5 whitespace-pre-line">
                          {provider.instructions}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[#0A3161]">
                  GlobalGiving &amp; A.E.O.E.P Administration Note
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  For full transparency: the GlobalGiving project titled <em>&ldquo;Hope Through Sports Empower Refugee Children&rdquo;</em> was administered under <strong>A.E.O.E.P</strong>, a separate organization that previously served as an umbrella organization. GRSEI is now independently registered in Burundi (Reg. {cms.siteSettings?.registrationNumber || ORGANIZATION_INFO.registrationNumber}), and direct online donations here go through GRSEI&apos;s official Donorbox campaign.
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
                  Foundations, NGOs, or corporate donors seeking direct grant documentation or official registration certificates ({cms.siteSettings?.registrationNumber || ORGANIZATION_INFO.registrationNumber}) may contact us directly.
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
