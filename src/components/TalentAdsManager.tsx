import React, { useState } from 'react';

const OBJECTIVES = ['Brand awareness', 'Product or service promotion', 'App or website visits', 'Event or competition sponsorship', 'Creator partnership'];
const BUDGETS = ['Under $250', '$250–$999', '$1,000–$4,999', '$5,000–$19,999', '$20,000+', 'Discuss a custom budget'];
const MODELS = ['Fixed campaign sponsorship', 'Performance-based (CPM / CPC)', 'Hybrid (fixed + performance)', 'Not sure — advise me'];

export function TalentAdsManager({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [country, setCountry] = useState('');
  const [objective, setObjective] = useState(OBJECTIVES[0]);
  const [budget, setBudget] = useState(BUDGETS[1]);
  const [model, setModel] = useState(MODELS[2]);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ id: string; emailDelivered: boolean } | null>(null);
  const [error, setError] = useState('');

  async function submitInquiry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const message = [
        'Talent Unbound advertising inquiry',
        `Campaign objective: ${objective}`,
        `Target market / country: ${country}`,
        `Indicative budget: ${budget}`,
        `Preferred pricing: ${model}`,
        '',
        'Campaign details:',
        details.trim(),
      ].join('\n');
      const response = await fetch('/api/partnership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          organization: organization.trim(),
          organizationType: 'Advertiser',
          subject: 'Talent Unbound advertising inquiry',
          message,
          formLoadedAt: Date.now() - 1500,
          website_url: '',
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string; emailDelivered?: boolean };
      if (!response.ok || !data.ok || !data.id) {
        throw new Error(data.error || 'We could not submit your inquiry. Please try again.');
      }
      setResult({ id: data.id, emailDelivered: Boolean(data.emailDelivered) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const fieldClass = 'w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3 text-sm text-white outline-none transition focus:border-fuchsia-400 placeholder:text-slate-500';
  const labelClass = 'mb-1.5 block text-xs font-semibold tracking-wide text-slate-300';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-5 text-white sm:px-6">
      <button type="button" onClick={onBack} className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10">← Back to Talent Unbound</button>
      <div className="overflow-hidden rounded-3xl border border-fuchsia-400/20 bg-gradient-to-br from-[#21102f] via-[#11101e] to-[#10101a] p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-300/25 bg-fuchsia-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-fuchsia-200">Talent Unbound · Global advertising</div>
        <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Put your brand in the spotlight.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Reach a global community through sponsored videos, creator partnerships and branded challenges. Tell the GRSEI advertising team what you want to achieve and request a campaign proposal.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><b className="text-sm">Sponsored videos</b><p className="mt-1 text-xs leading-5 text-slate-400">Clearly labelled brand placements in the discovery experience.</p></div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><b className="text-sm">Creator partnerships</b><p className="mt-1 text-xs leading-5 text-slate-400">Work with suitable creators on disclosed campaigns.</p></div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><b className="text-sm">Branded challenges</b><p className="mt-1 text-xs leading-5 text-slate-400">Sponsor creative competitions, events and community moments.</p></div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-3xl border border-white/10 bg-[#151420] p-5 sm:p-7">
          <h2 className="text-xl font-extrabold">Request an advertising proposal</h2>
          <p className="mt-1 text-xs leading-5 text-slate-400">This sends an inquiry to GRSEI. It does not create a paid campaign or charge your payment method.</p>
          {result ? (
            <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-5">
              <div className="text-lg font-bold text-emerald-200">Inquiry received</div>
              <p className="mt-2 text-sm text-slate-200">Your advertising request has been saved for the GRSEI team.</p>
              <p className="mt-2 break-all text-xs text-slate-400">Reference: {result.id}</p>
              <p className="mt-2 text-xs text-slate-400">{result.emailDelivered ? 'The team notification email was sent.' : 'The inquiry is saved. Email notification was not confirmed, so please keep this reference.'}</p>
              <button type="button" onClick={() => { setResult(null); setName(''); setEmail(''); setOrganization(''); setCountry(''); setDetails(''); }} className="mt-4 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/15">Submit another inquiry</button>
            </div>
          ) : (
            <form onSubmit={submitInquiry} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label><span className={labelClass}>Contact person</span><input className={fieldClass} required maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" /></label>
                <label><span className={labelClass}>Work email</span><input className={fieldClass} type="email" required maxLength={160} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" /></label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label><span className={labelClass}>Company / organization</span><input className={fieldClass} required maxLength={160} value={organization} onChange={e => setOrganization(e.target.value)} placeholder="Organization name" /></label>
                <label><span className={labelClass}>Target country or market</span><input className={fieldClass} required maxLength={120} value={country} onChange={e => setCountry(e.target.value)} placeholder="e.g. Global, Kenya, Netherlands" /></label>
              </div>
              <label className="block"><span className={labelClass}>Campaign objective</span><select className={fieldClass} value={objective} onChange={e => setObjective(e.target.value)}>{OBJECTIVES.map(v => <option key={v} className="bg-[#151420]">{v}</option>)}</select></label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label><span className={labelClass}>Indicative campaign budget (USD)</span><select className={fieldClass} value={budget} onChange={e => setBudget(e.target.value)}>{BUDGETS.map(v => <option key={v} className="bg-[#151420]">{v}</option>)}</select></label>
                <label><span className={labelClass}>Preferred pricing model</span><select className={fieldClass} value={model} onChange={e => setModel(e.target.value)}>{MODELS.map(v => <option key={v} className="bg-[#151420]">{v}</option>)}</select></label>
              </div>
              <label className="block"><span className={labelClass}>Campaign brief</span><textarea className={fieldClass + ' min-h-28 resize-y'} required minLength={15} maxLength={5000} value={details} onChange={e => setDetails(e.target.value)} placeholder="Tell us about your audience, product, preferred dates, creative assets and success measures." /></label>
              {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
              <button type="submit" disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-fuchsia-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Sending inquiry…' : 'Request campaign proposal'}</button>
              <p className="text-[11px] leading-5 text-slate-500">Campaigns are subject to advertiser verification, creative review, a written agreement and confirmed payment. Do not send payment details in this form.</p>
            </form>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-white/10 bg-[#151420] p-5">
            <h2 className="font-extrabold">How advertising works</h2>
            <ol className="mt-4 space-y-4">
              {[
                ['01', 'Tell us your goal', 'Send the brief and intended market.'],
                ['02', 'Receive a proposal', 'GRSEI confirms available inventory, pricing, schedule and measurement.'],
                ['03', 'Approve and pay', 'A written agreement and invoice come before campaign activation.'],
                ['04', 'Launch and measure', 'Approved ads run with clear labels and a campaign report.'],
              ].map(([n, title, copy]) => <li key={n} className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-fuchsia-400/10 text-xs font-black text-fuchsia-200">{n}</span><div><b className="text-sm">{title}</b><p className="mt-1 text-xs leading-5 text-slate-400">{copy}</p></div></li>)}
            </ol>
          </div>
          <div className="rounded-3xl border border-violet-300/15 bg-violet-400/[0.06] p-5">
            <h3 className="font-bold">Self-service Ads Manager</h3>
            <p className="mt-2 text-xs leading-5 text-slate-300">Advertiser sign-up, campaign creation, live delivery, card payments and campaign analytics are planned for a later release. They are not active yet; this proposal form is the current working entry point.</p>
            <span className="mt-4 inline-flex rounded-full border border-violet-200/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-200">Self-service · In development</span>
          </div>
          <p className="px-1 text-[11px] leading-5 text-slate-500">Talent Unbound is a GRSEI platform. Advertising inventory, audience estimates and pricing will only be quoted using verified platform data.</p>
        </aside>
      </div>
    </div>
  );
}
