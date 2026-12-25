import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Handshake,
  Megaphone,
  ShoppingBag,
  Users,
  Video,
  X,
} from 'lucide-react';

interface TalentAdvertiseViewProps {
  onBack: () => void;
  defaultName?: string;
  defaultEmail?: string;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

const AD_TYPES = [
  {
    id: 'Sponsored Video Ads',
    title: 'Sponsored Video Ads',
    subtitle: 'Promote your brand',
    icon: Video,
    tileBg: 'from-[#4F46E5] to-[#7C3AED]',
  },
  {
    id: 'Branded Challenges',
    title: 'Branded Challenges',
    subtitle: 'Engage the community',
    icon: Users,
    tileBg: 'from-[#7C3AED] to-[#A855F7]',
  },
  {
    id: 'Brand Promotions',
    title: 'Brand Promotions',
    subtitle: 'Showcase your product',
    icon: ShoppingBag,
    tileBg: 'from-[#EA580C] to-[#F97316]',
  },
  {
    id: 'Creator Partnerships',
    title: 'Creator Partnerships',
    subtitle: 'Work with top creators',
    icon: Handshake,
    tileBg: 'from-[#9333EA] to-[#EC008C]',
  },
];

export function TalentAdvertiseView({
  onBack,
  defaultName = '',
  defaultEmail = '',
  onFlash,
}: TalentAdvertiseViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [adType, setAdType] = useState(AD_TYPES[0].id);
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [brand, setBrand] = useState('');
  const [budget, setBudget] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const openCampaign = (selectedType?: string) => {
    if (selectedType) setAdType(selectedType);
    setSent(false);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      onFlash('err', 'Please enter your name and email.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/talent/ads/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          companyName: brand.trim() || name.trim(),
          adType,
          budgetUsd: budget.trim(),
          notes: notes.trim() || `Interested in launching ${adType} on Talent Unbound.`,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setSent(true);
        setNotes('');
        onFlash('ok', 'Ad request sent directly to GRSEI Support & Admin!');
      } else {
        onFlash('err', data.error || 'Could not send inquiry right now.');
      }
    } catch {
      onFlash('err', 'Network error while sending campaign request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-full bg-[#06020A] text-white pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-bold tracking-tight">Advertise</h2>
        <div className="w-8" />
      </div>

      <div className="p-4 space-y-5">
        {/* Hero Card */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#3B1063] via-[#1C0B30] to-[#0E0718] border border-[#7C3AED]/30 p-6 text-center space-y-3">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-[#EC008C] flex items-center justify-center shadow-[0_0_35px_rgba(236,0,140,0.45)]">
            <Megaphone className="w-10 h-10 text-white -rotate-12" />
          </div>
          <h3 className="text-2xl font-extrabold leading-tight">
            Advertise with
            <br />
            Talent Unbound
          </h3>
          <p className="text-sm text-purple-100/80 max-w-xs mx-auto">
            Reach a global audience with powerful ads
          </p>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={() => openCampaign()}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#EC008C] to-[#FF2E93] shadow-[0_6px_24px_rgba(236,0,140,0.45)] hover:brightness-110 transition-all cursor-pointer"
        >
          Create Ad Campaign
        </button>

        {/* Ad Types */}
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-white px-0.5">Ad Types</h4>
          <div className="space-y-2.5">
            {AD_TYPES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openCampaign(item.id)}
                  className="w-full p-3.5 rounded-xl bg-[#150C21] hover:bg-[#1E1130] border border-white/10 hover:border-[#EC008C]/50 flex items-center gap-3.5 text-left transition-colors cursor-pointer"
                >
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.tileBg} flex items-center justify-center shrink-0 shadow-md`}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{item.title}</p>
                    <p className="text-xs text-purple-200/70 truncate">{item.subtitle}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-purple-200/60 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Campaign Inquiry Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#130A1F] border border-[#7C3AED]/40 rounded-t-3xl sm:rounded-2xl p-5 text-white space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold">Create Ad Campaign</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-purple-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sent ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-sm font-bold">Campaign Request Received</p>
                <p className="text-xs text-purple-100/75">
                  Our partnerships team will reply to {email} shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-6 py-2.5 text-xs font-bold bg-[#EC008C] rounded-xl cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <select
                  value={adType}
                  onChange={(e) => setAdType(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#090412] border border-white/15 text-white focus:border-[#EC008C] focus:outline-none"
                >
                  {AD_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#090412] border border-white/15 text-white placeholder:text-purple-200/40 focus:border-[#EC008C] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Work Email"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#090412] border border-white/15 text-white placeholder:text-purple-200/40 focus:border-[#EC008C] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Brand / Org"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#090412] border border-white/15 text-white placeholder:text-purple-200/40 focus:border-[#EC008C] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="Budget (USD)"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#090412] border border-white/15 text-white placeholder:text-purple-200/40 focus:border-[#EC008C] focus:outline-none"
                  />
                </div>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tell us about your goal or target audience..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#090412] border border-white/15 text-white placeholder:text-purple-200/40 focus:border-[#EC008C] focus:outline-none resize-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#EC008C] to-[#FF2E93] hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Sending...' : 'Submit Campaign Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
