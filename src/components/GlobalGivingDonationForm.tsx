import React, { useState } from 'react';
import {
  HeartHandshake,
  ExternalLink,
  Lock,
  Repeat,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { ORGANIZATION_INFO } from '../data/defaults';
import { useCms } from '../context/CmsContext';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';

const PRESET_AMOUNTS = [10, 25, 50, 100, 150, 200, 500, 3000] as const;
const MIN_DONATION_USD = 10;
const MAX_DONATION_USD = 85000;

interface GlobalGivingDonationFormProps {
  variant?: 'card' | 'page';
  showImpactNote?: boolean;
}

const AMOUNT_IMPACTS: Record<number, string> = {
  10: 'Provides training bibs or footballs for youth sport sessions',
  25: 'Supports creative arts, music, and workshop supplies for children',
  50: 'Equips a local youth team or women-led livelihood group',
  100: 'Supports digital literacy and youth mentorship circles in Giharo',
  150: 'Funds protective gear and coaching equipment for multiple youth teams',
  200: 'Supports community peacebuilding workshops and family outreach',
  500: 'Equips a full community sports and creative arts learning cycle',
  3000: 'Sponsors major multi-school youth sports & peacebuilding programmes',
};

export function GlobalGivingDonationForm({
  variant = 'card',
  showImpactNote = true,
}: GlobalGivingDonationFormProps) {
  const { cms } = useCms();
  const [frequency, setFrequency] = useState<'ONCE' | 'MONTH'>('ONCE');
  const [selectedPreset, setSelectedPreset] = useState<number | null>(50);
  const [amountInput, setAmountInput] = useState<string>('50');
  const [validationError, setValidationError] = useState<string | null>(null);

  const parsedAmount = Number(amountInput);
  const isValidAmount =
    amountInput.trim() !== '' &&
    Number.isFinite(parsedAmount) &&
    parsedAmount >= MIN_DONATION_USD &&
    parsedAmount <= MAX_DONATION_USD;

  const handleSelectPreset = (amount: number) => {
    setSelectedPreset(amount);
    setAmountInput(String(amount));
    setValidationError(null);
  };

  const handleCustomAmountChange = (val: string) => {
    setAmountInput(val);
    const num = Number(val);
    const matchedPreset = PRESET_AMOUNTS.find((p) => p === num) ?? null;
    setSelectedPreset(matchedPreset);

    if (val.trim() === '') {
      setValidationError('Please enter a donation amount between $10 and $85,000 USD.');
      return;
    }
    if (!Number.isFinite(num) || num < MIN_DONATION_USD) {
      setValidationError(`Minimum online donation on GlobalGiving is $${MIN_DONATION_USD} USD.`);
      return;
    }
    if (num > MAX_DONATION_USD) {
      setValidationError(
        `Maximum single online donation is $${MAX_DONATION_USD.toLocaleString()} USD.`
      );
      return;
    }
    setValidationError(null);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (!isValidAmount) {
      e.preventDefault();
      setValidationError(
        `Please enter a valid amount between $${MIN_DONATION_USD} and $${MAX_DONATION_USD.toLocaleString()} USD.`
      );
      return;
    }
    setValidationError(null);
    trackDonationCheckoutInitiated(cms.googleAds, {
      value: parsedAmount,
      source: `globalgiving_form_${variant}_${frequency.toLowerCase()}`,
    });
  };

  const formattedSelected = isValidAmount
    ? `$${parsedAmount.toLocaleString('en-US', {
        minimumFractionDigits: Number.isInteger(parsedAmount) ? 0 : 2,
        maximumFractionDigits: 2,
      })} USD`
    : 'Enter amount ($10 – $85,000)';

  const impactDescription =
    selectedPreset && AMOUNT_IMPACTS[selectedPreset]
      ? AMOUNT_IMPACTS[selectedPreset]
      : 'Directly supports refugee and vulnerable children through sports, education, talent development, and peacebuilding.';

  const hiddenFields = (freqValue: 'ONCE' | 'MONTH') => (
    <>
      <input type="hidden" name="cmd" value="addItem" />
      <input type="hidden" name="projid" value={ORGANIZATION_INFO.globalGivingProjectId} />
      <input type="hidden" name="frequency" value={freqValue} />
      <input type="hidden" name="rf" value="ggWidget_custom_donation_form" />
    </>
  );

  const formControls = (
    <div className="space-y-4">
      {/* Frequency Toggle: Give once / Give monthly */}
      <div
        role="group"
        aria-label="Donation frequency"
        className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#071122] border border-white/12"
      >
        <button
          type="button"
          onClick={() => setFrequency('ONCE')}
          aria-pressed={frequency === 'ONCE'}
          className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
            frequency === 'ONCE'
              ? 'bg-[#0072CE] text-white shadow-sm'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Give once</span>
        </button>
        <button
          type="button"
          onClick={() => setFrequency('MONTH')}
          aria-pressed={frequency === 'MONTH'}
          className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
            frequency === 'MONTH'
              ? 'bg-[#15803D] text-white shadow-sm'
              : 'text-slate-300 hover:text-emerald-300'
          }`}
        >
          <Repeat className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Give monthly</span>
        </button>
      </div>

      {/* Suggested Amounts Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Select Amount (USD)
          </span>
          <span className="font-mono text-[11px] text-slate-400">Min $10 · Max $85,000</span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {PRESET_AMOUNTS.map((amt) => {
            const active = selectedPreset === amt && parsedAmount === amt;
            return (
              <button
                key={amt}
                type="button"
                onClick={() => handleSelectPreset(amt)}
                aria-pressed={active}
                className={`py-2.5 px-2 rounded-lg border text-center font-mono text-xs sm:text-sm font-semibold tabular-nums transition-colors ${
                  active
                    ? 'bg-[#0072CE] text-white border-[#38BDF8] shadow-sm'
                    : 'bg-[#0F213E] text-slate-100 border-white/15 hover:border-[#38BDF8] hover:bg-[#142B4F]'
                }`}
              >
                ${amt.toLocaleString('en-US')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Donation Amount Input (bound directly to GlobalGiving form field) */}
      <div className="space-y-1.5">
        <label
          htmlFor={`gg-amount-${variant}-${frequency}`}
          className="block text-xs font-semibold text-slate-200"
        >
          Custom Donation Amount (USD)
        </label>
        <div className="relative flex items-center">
          <span
            className="absolute left-3.5 text-sm font-mono font-semibold text-slate-400 pointer-events-none"
            aria-hidden="true"
          >
            $
          </span>
          <input
            id={`gg-amount-${variant}-${frequency}`}
            name="amount"
            type="number"
            min={MIN_DONATION_USD}
            max={MAX_DONATION_USD}
            step="any"
            required
            value={amountInput}
            onChange={(e) => handleCustomAmountChange(e.target.value)}
            placeholder="Enter amount (10 - 85000)"
            aria-invalid={Boolean(validationError)}
            className="w-full pl-8 pr-16 py-2.5 text-sm font-mono font-semibold text-white bg-[#071122] border border-white/15 rounded-lg focus:outline-none focus:border-[#38BDF8] tabular-nums"
          />
          <span className="absolute right-3.5 text-xs font-mono font-semibold text-slate-400 pointer-events-none">
            USD
          </span>
        </div>

        {validationError && (
          <p role="alert" className="text-xs text-red-400 flex items-center gap-1.5 pt-0.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </p>
        )}
      </div>

      {/* Selected Amount Summary Before Proceeding */}
      <div className="p-3.5 rounded-xl bg-[#071122] border border-white/12 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>
              {frequency === 'MONTH' ? 'Monthly recurring gift' : 'One-time gift'}
            </span>
          </span>
          <span className="font-mono text-sm font-bold text-[#F59E0B] tabular-nums">
            {formattedSelected}
            {isValidAmount && frequency === 'MONTH' ? ' / month' : ''}
          </span>
        </div>
        {showImpactNote && (
          <p className="text-[11px] text-slate-400 leading-relaxed">{impactDescription}</p>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={!isValidAmount}
        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-[0_8px_24px_-6px_rgba(21,128,61,0.7)]"
      >
        <HeartHandshake className="w-4 h-4" aria-hidden="true" />
        <span>
          {isValidAmount
            ? `Donate Now · $${parsedAmount.toLocaleString('en-US')}${frequency === 'MONTH' ? '/mo' : ''}`
            : 'Donate Now'}
        </span>
        <ExternalLink className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* Monthly direct link + Security assurance */}
      <div className="space-y-2 pt-1 text-[11px] text-slate-300 leading-relaxed">
        {frequency === 'MONTH' && (
          <p>
            Prefer to choose monthly tiers directly on GlobalGiving?{' '}
            <a
              href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackDonationCheckoutInitiated(cms.googleAds, {
                  value: isValidAmount ? parsedAmount : 25,
                  source: 'globalgiving_monthly_link',
                })
              }
              className="font-semibold text-emerald-400 hover:underline"
            >
              Open GlobalGiving Monthly Giving Page ↗
            </a>
          </p>
        )}
        <p className="flex items-start gap-1.5">
          <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Submits directly to GlobalGiving&apos;s official secure checkout for{' '}
            <strong className="text-white">{ORGANIZATION_INFO.globalGivingProjectName}</strong> (Project ID:{' '}
            <span className="font-mono text-[#F59E0B]">{ORGANIZATION_INFO.globalGivingProjectId}</span>). GRSEI
            never collects or stores payment card details on this server.
          </span>
        </p>
      </div>
    </div>
  );

  /* Two separate documented GlobalGiving forms: ONCE vs MONTH */
  if (frequency === 'MONTH') {
    return (
      <form
        key="gg-form-month"
        action={ORGANIZATION_INFO.globalGivingCartEndpoint}
        method="post"
        target="_blank"
        rel="noopener noreferrer"
        onSubmit={handleFormSubmit}
        noValidate
      >
        {hiddenFields('MONTH')}
        {formControls}
      </form>
    );
  }

  return (
    <form
      key="gg-form-once"
      action={ORGANIZATION_INFO.globalGivingCartEndpoint}
      method="post"
      target="_blank"
      rel="noopener noreferrer"
      onSubmit={handleFormSubmit}
      noValidate
    >
      {hiddenFields('ONCE')}
      {formControls}
    </form>
  );
}
