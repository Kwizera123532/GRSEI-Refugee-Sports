import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailX, AlertCircle, ArrowLeft } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { ORGANIZATION_INFO } from '../data/defaults';

export function UnsubscribePage() {
  const [searchParams] = useSearchParams();
  const initialEmail = (searchParams.get('email') || '').trim().toLowerCase();
  const token = (searchParams.get('token') || '').trim();

  const [emailInput, setEmailInput] = useState(initialEmail);
  const [websiteTrap, setWebsiteTrap] = useState('');
  const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>(
    initialEmail && token ? 'processing' : 'idle'
  );
  const [message, setMessage] = useState('');
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    if (!initialEmail || !token || autoTriggeredRef.current) return;
    autoTriggeredRef.current = true;

    const runOneClick = async () => {
      setStatus('processing');
      try {
        const res = await fetch('/api/newsletter/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: initialEmail, token }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          setStatus('done');
          setMessage(
            `${initialEmail} has been unsubscribed and will no longer receive GRSEI newsletter broadcasts.`
          );
        } else {
          setStatus('error');
          setMessage(
            data.error ||
              'This one-click link could not be verified automatically. Please enter your email below to unsubscribe.'
          );
        }
      } catch {
        setStatus('error');
        setMessage(
          'Unable to reach the server right now. Please try submitting your email below or contact contact@grseirefugeesports.org.'
        );
      }
    };

    void runOneClick();
  }, [initialEmail, token]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    setStatus('processing');
    setMessage('');
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          website_url: websiteTrap,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus('done');
        setMessage(
          `If ${cleanEmail} was subscribed to GRSEI newsletters, it has now been unsubscribed from all future mailings.`
        );
      } else {
        setStatus('error');
        setMessage(data.error || 'Could not process your unsubscribe request.');
      }
    } catch {
      setStatus('error');
      setMessage('Network error while updating your subscription preferences.');
    }
  };

  return (
    <>
      <SeoHead
        title="Newsletter Unsubscribe | GRSEI"
        description="Manage or unsubscribe your email address from GRSEI community newsletters."
      />
      <section className="min-h-[75vh] flex items-center justify-center grsei-wash-warm py-16 px-4">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-6 shadow-sm">
          <div className="text-center space-y-3">
            <div className="inline-flex p-2 rounded-xl bg-[#F8FAFC] border border-slate-200 mx-auto">
              <img
                src={ORGANIZATION_INFO.logoUrl}
                alt="GRSEI Official Logo"
                className="w-12 h-12 object-contain"
              />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#D97706]">
              Giharo Refugee Sports &amp; Entertainment Initiative
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240]">
              Newsletter Preferences
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              We respect your inbox and privacy. Unsubscribing stops all future newsletter updates immediately.
            </p>
          </div>

          {status === 'processing' && (
            <div
              className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-[#0A2240] text-center"
              role="status"
            >
              Updating your newsletter subscription preference...
            </div>
          )}

          {status === 'done' && (
            <div
              className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-2"
              role="status"
            >
              <div className="flex items-center gap-2 font-semibold text-[#15803D]">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Successfully Unsubscribed</span>
              </div>
              <p className="leading-relaxed">{message}</p>
            </div>
          )}

          {status === 'error' && message && (
            <div
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900 flex items-start gap-2.5"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <span>{message}</span>
            </div>
          )}

          {status !== 'done' && (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="unsubscribe-email" className="block text-sm font-medium text-[#0A2240]">
                  Email Address to Unsubscribe
                </label>
                <input
                  id="unsubscribe-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.org"
                  className="w-full px-3.5 py-2.5 text-sm bg-white text-[#0A2240] placeholder:text-slate-400 border border-slate-300 rounded-lg focus:border-[#0072CE]"
                />
              </div>
              <button
                type="submit"
                disabled={status === 'processing'}
                className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <MailX className="w-4 h-4" aria-hidden="true" />
                <span>{status === 'processing' ? 'Unsubscribing...' : 'Unsubscribe From Newsletter'}</span>
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[#0072CE] hover:text-[#0A2240] font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to GRSEI Home</span>
            </Link>
            <span>
              Questions?{' '}
              <a
                href={`mailto:${ORGANIZATION_INFO.generalEmail}`}
                className="text-[#0A2240] font-medium hover:underline"
              >
                {ORGANIZATION_INFO.generalEmail}
              </a>
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
