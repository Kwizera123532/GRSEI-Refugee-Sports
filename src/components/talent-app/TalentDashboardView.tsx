import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  ChevronLeft,
  Disc3,
  Eye,
  Globe,
  Music2,
  Plus,
  Radio,
  Settings,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import {
  DIAMOND_TO_USD_RATE,
  PARTNER_PROGRAM_THRESHOLDS,
} from '../../lib/talentEcosystemConfig';
import {
  applyBlueTickVerification,
  applyMonetization,
  createTalentSound,
} from '../../lib/talentSupabase';
import type { TalentSound, TalentStudioStatus } from '../../types';
import { TalentEmblem, formatCompactCount } from './TalentBrandMark';

interface TalentDashboardViewProps {
  accessToken: string;
  myDisplayName: string;
  avatarUrl?: string;
  studio: TalentStudioStatus;
  sounds: TalentSound[];
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenCoinsModal: () => void;
  onOpenLive?: () => void;
  regionLabel?: string;
  enabledPaymentMethods?: {
    mobileMoney?: boolean;
    bankTransfer?: boolean;
    paypal?: boolean;
    card?: boolean;
  };
  onRefreshStudio: () => Promise<void>;
  onRefreshSounds: () => Promise<void>;
  onUseSoundInPost: (sound: TalentSound) => void;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

const SOUND_GENRES = [
  'Afrobeat',
  'Hip-Hop & Rap',
  'Traditional Percussion',
  'Gospel & Choir',
  'Acoustic & Vocals',
  'Comedy Audio',
];

export function TalentDashboardView({
  accessToken,
  myDisplayName,
  avatarUrl,
  studio,
  sounds,
  onBack,
  onOpenSettings,
  onOpenCoinsModal,
  onOpenLive,
  regionLabel = 'Worldwide',
  enabledPaymentMethods,
  onRefreshStudio,
  onRefreshSounds,
  onUseSoundInPost,
  onFlash,
}: TalentDashboardViewProps) {
  const [range, setRange] = useState<'7D' | '30D' | '90D' | '1Y'>('7D');
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'verify' | 'monetize' | 'sounds'>(
    'none'
  );

  // Verification form
  const [verReason, setVerReason] = useState('');
  const [verUrl, setVerUrl] = useState('');
  const [verBusy, setVerBusy] = useState(false);

  // Monetization form
  const [payoutMethod, setPayoutMethod] = useState('Mobile Money (Lumicash / EcoCash)');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [monBusy, setMonBusy] = useState(false);

  // Add sound form
  const [soundTitle, setSoundTitle] = useState('');
  const [soundArtist, setSoundArtist] = useState(myDisplayName);
  const [soundGenre, setSoundGenre] = useState(SOUND_GENRES[0]);
  const [soundBusy, setSoundBusy] = useState(false);

  const engagementRate = useMemo(() => {
    if (studio.totalViews <= 0) return 0;
    return Math.min(100, (studio.totalLikes / studio.totalViews) * 100);
  }, [studio.totalLikes, studio.totalViews]);

  // Overall progress across 1k followers / 50k views / 1k likes
  const programPct = useMemo(() => {
    const f = Math.min(1, studio.followersCount / PARTNER_PROGRAM_THRESHOLDS.followers);
    const v = Math.min(1, studio.totalViews / PARTNER_PROGRAM_THRESHOLDS.views);
    const l = Math.min(1, studio.totalLikes / PARTNER_PROGRAM_THRESHOLDS.likes);
    return Math.round(((f + v + l) / 3) * 100);
  }, [studio.followersCount, studio.totalViews, studio.totalLikes]);

  // Subtle decorative curve scaled cleanly by real engagement rate
  const chartPoints = useMemo(() => {
    const base = engagementRate > 0 ? engagementRate : 4;
    const mult = range === '7D' ? 1 : range === '30D' ? 1.05 : range === '90D' ? 1.12 : 1.18;
    const vals = [0.42, 0.56, 0.5, 0.63, 0.72, 0.68, 0.88].map((r) =>
      Math.max(12, Math.min(92, Math.round(r * (base > 10 ? 90 : 65) * mult)))
    );
    return vals
      .map((y, idx) => `${Math.round((idx / (vals.length - 1)) * 280)},${100 - y}`)
      .join(' ');
  }, [engagementRate, range]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verReason.trim()) return;
    setVerBusy(true);
    const res = await applyBlueTickVerification(accessToken, {
      reason: verReason.trim(),
      socialProofUrl: verUrl.trim() || undefined,
      creatorName: myDisplayName,
    });
    setVerBusy(false);
    if (res.ok) {
      setVerReason('');
      setVerUrl('');
      setActiveDrawer('none');
      onFlash('ok', 'Blue Tick request submitted!');
      await onRefreshStudio();
    } else {
      onFlash('err', res.error || 'Could not submit request.');
    }
  };

  const handleMonetizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutDetails.trim()) return;
    setMonBusy(true);
    const res = await applyMonetization(accessToken, {
      payoutMethod,
      payoutDetails: payoutDetails.trim(),
      creatorName: myDisplayName,
    });
    setMonBusy(false);
    if (res.ok) {
      setPayoutDetails('');
      setActiveDrawer('none');
      onFlash('ok', 'Partner Program application sent!');
      await onRefreshStudio();
    } else {
      onFlash('err', res.error || 'Not eligible yet.');
    }
  };

  const handleAddSound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!soundTitle.trim() || !soundArtist.trim()) return;
    setSoundBusy(true);
    const res = await createTalentSound(accessToken, {
      title: soundTitle.trim(),
      artistName: soundArtist.trim(),
      genre: soundGenre,
      durationSeconds: 30,
      workWithArtists: true,
    });
    setSoundBusy(false);
    if (res.ok) {
      setSoundTitle('');
      onFlash('ok', 'Sound added to library!');
      await onRefreshSounds();
    } else {
      onFlash('err', res.error || 'Could not add sound.');
    }
  };

  // Honest estimate display using shared DIAMOND_TO_USD_RATE constant
  const estimatedBalanceUsd = (studio.earnedDiamonds * DIAMOND_TO_USD_RATE).toFixed(2);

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
        <h2 className="text-base font-bold">Creator Dashboard</h2>
        <button
          type="button"
          onClick={onOpenSettings}
          className="p-1.5 -mr-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Creator Identity Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={myDisplayName}
                className="w-12 h-12 rounded-full object-cover ring-2 ring-[#EC008C]"
              />
            ) : (
              <TalentEmblem size={48} />
            )}
            <div className="min-w-0">
              <p className="text-base font-bold truncate flex items-center gap-1">
                <span className="truncate">{myDisplayName}</span>
                {studio.verifiedBadge && (
                  <BadgeCheck className="w-4 h-4 text-[#1D9BF0] shrink-0" />
                )}
              </p>
              <button
                type="button"
                onClick={() =>
                  setActiveDrawer(activeDrawer === 'verify' ? 'none' : 'verify')
                }
                className="mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#7C3AED]/30 text-purple-100 border border-[#A855F7]/40 cursor-pointer"
              >
                <BadgeCheck className="w-3 h-3 text-[#1D9BF0]" />
                {studio.verifiedBadge
                  ? 'Verified Creator'
                  : studio.verificationStatus === 'pending'
                  ? 'Verification Pending'
                  : 'Apply Blue Tick'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenLive && (
              <button
                type="button"
                onClick={onOpenLive}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-white shadow cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                LIVE
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setActiveDrawer(activeDrawer === 'sounds' ? 'none' : 'sounds')
              }
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-[#1D102D] border border-[#7C3AED]/40 hover:border-[#EC008C] cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5 text-[#EC008C]" />
              Sounds
            </button>
          </div>
        </div>

        {/* Worldwide Status Strip */}
        <div className="px-3.5 py-2 rounded-xl bg-[#120A1E] border border-white/10 flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-purple-100 font-semibold">
            <Globe className="w-3.5 h-3.5 text-[#1D9BF0]" />
            {regionLabel} Creator Studio
          </span>
          <span className="text-emerald-400 font-bold">Active</span>
        </div>

        {/* 2-Column KPI Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#2B124C] via-[#1B0C33] to-[#130824] border border-[#A855F7]/40 shadow-[0_0_24px_rgba(124,58,237,0.18)] space-y-1">
            <p className="text-xs text-purple-200/80">Total Views</p>
            <p className="text-2xl font-extrabold tabular-nums">
              {formatCompactCount(studio.totalViews)}
            </p>
            <p className="text-[11px] text-[#00E676] inline-flex items-center gap-1 font-semibold">
              <Eye className="w-3 h-3" /> {studio.postsCount} posts
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#2B124C] via-[#1B0C33] to-[#130824] border border-[#A855F7]/40 shadow-[0_0_24px_rgba(124,58,237,0.18)] space-y-1">
            <p className="text-xs text-purple-200/80">Followers</p>
            <p className="text-2xl font-extrabold tabular-nums">
              {formatCompactCount(studio.followersCount)}
            </p>
            <p className="text-[11px] text-[#00E676] inline-flex items-center gap-1 font-semibold">
              <Users className="w-3 h-3" /> {formatCompactCount(studio.totalLikes)} likes
            </p>
          </div>
        </div>

        {/* Engagement Rate Chart Card */}
        <div className="rounded-2xl p-4 bg-[#150C21] border border-[#7C3AED]/35 shadow-[0_0_26px_rgba(124,58,237,0.14)] space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-purple-200/75">Engagement Rate</p>
              <p className="text-xl font-extrabold tabular-nums mt-0.5">
                {engagementRate.toFixed(1)}%
              </p>
            </div>
            <TrendingUp className="w-5 h-5 text-[#1D9BF0]" />
          </div>

          <svg viewBox="0 0 280 100" className="w-full h-24 overflow-visible">
            <defs>
              <linearGradient id="tuChartStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7C3AED" />
                <stop offset="55%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#EC008C" />
              </linearGradient>
              <linearGradient id="tuChartFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#A855F7" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#150C21" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              fill="url(#tuChartFill)"
              points={`0,100 ${chartPoints} 280,100`}
            />
            <polyline
              fill="none"
              stroke="url(#tuChartStroke)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={chartPoints}
            />
          </svg>

          <div className="grid grid-cols-4 gap-2 pt-1">
            {(['7D', '30D', '90D', '1Y'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  range === r
                    ? 'bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-white shadow-[0_0_16px_rgba(236,0,140,0.48)]'
                    : 'bg-[#1F1132] border border-[#7C3AED]/25 text-purple-200/75 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Creator Program Progress (1k followers / 50k views / 1k likes) */}
        <button
          type="button"
          onClick={() =>
            setActiveDrawer(activeDrawer === 'monetize' ? 'none' : 'monetize')
          }
          className="w-full text-left rounded-2xl p-4 bg-[#150C21] border border-[#7C3AED]/35 hover:border-[#EC008C]/60 shadow-[0_0_22px_rgba(124,58,237,0.12)] space-y-2.5 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-purple-200/75">Creator Fan Gift Progress</p>
                <p className="text-lg font-extrabold tabular-nums">{programPct}%</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#2B0E49] border border-[#A855F7]/35 text-purple-100">
              {studio.monetizationStatus === 'approved'
                ? 'Active'
                : studio.eligibleForMonetization
                ? 'Apply'
                : 'Details'}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#EC008C] shadow-[0_0_12px_rgba(236,0,140,0.45)] transition-all duration-500"
              style={{ width: `${programPct}%` }}
            />
          </div>
          <p className="text-[11px] text-purple-200/65 tabular-nums">
            Goal: 1K followers ({studio.followersCount}) · 50K views ({formatCompactCount(studio.totalViews)}) · 1K likes ({studio.totalLikes})
          </p>
        </button>

        {/* Full-Width Electric Violet Go Live CTA (matches Official Showcase) */}
        {onOpenLive && (
          <button
            type="button"
            onClick={onOpenLive}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#9333EA] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(124,58,237,0.52)] hover:brightness-110 transition-all cursor-pointer"
          >
            <Radio className="w-4.5 h-4.5" />
            Go Live
          </button>
        )}

        {/* My Wallet Card */}
        <div className="rounded-2xl p-4 bg-[#150C21] border border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-purple-200/75">
                My Wallet · {studio.coinBalance.toLocaleString()} coins
              </p>
              <p className="text-xl font-extrabold tabular-nums">${estimatedBalanceUsd}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenCoinsModal}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#EC008C] to-[#FF2E93] shadow-[0_4px_16px_rgba(236,0,140,0.4)] hover:brightness-110 cursor-pointer"
          >
            Get Coins
          </button>
        </div>

        {/* Expandable Drawers */}
        {activeDrawer === 'verify' && !studio.verifiedBadge && (
          <form
            onSubmit={handleVerifySubmit}
            className="rounded-2xl p-4 bg-[#1B0E2C] border border-[#1D9BF0]/40 space-y-3"
          >
            <p className="text-sm font-bold text-white flex items-center gap-1.5">
              <BadgeCheck className="w-4 h-4 text-[#1D9BF0]" />
              Blue Tick Verification
            </p>
            {studio.verificationStatus === 'pending' ? (
              <p className="text-xs text-amber-300">
                Your verification request is under review.
              </p>
            ) : (
              <>
                <textarea
                  required
                  rows={2}
                  value={verReason}
                  onChange={(e) => setVerReason(e.target.value)}
                  placeholder="Share why your creator account should be verified..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#090412] border border-white/15 text-white focus:border-[#EC008C] focus:outline-none resize-none"
                />
                <input
                  type="url"
                  value={verUrl}
                  onChange={(e) => setVerUrl(e.target.value)}
                  placeholder="Social link (optional)"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#090412] border border-white/15 text-white focus:border-[#EC008C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={verBusy}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#1D9BF0] text-white cursor-pointer disabled:opacity-50"
                >
                  {verBusy ? 'Submitting...' : 'Submit Verification Request'}
                </button>
              </>
            )}
          </form>
        )}

        {activeDrawer === 'monetize' && (
          <div className="rounded-2xl p-4 bg-[#1B0E2C] border border-[#EC008C]/40 space-y-3">
            <p className="text-sm font-bold text-white">Partner Program Monetization</p>
            <p className="text-xs text-purple-200/75">
              Reach 1,000 followers, 50,000 total views, and 1,000 likes to unlock payouts.
            </p>
            <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2">
              Service Fee Notice: A <strong>15% Talent Unbound platform service fee</strong> applies to creator payouts. Any payment-provider transfer fees are charged separately by the provider.
            </p>
            {studio.monetizationStatus === 'approved' ? (
              <p className="text-xs text-emerald-400 font-semibold">
                Your account is monetized!
              </p>
            ) : studio.monetizationStatus === 'pending' ? (
              <p className="text-xs text-amber-300 font-semibold">
                Application under review by GRSEI.
              </p>
            ) : studio.eligibleForMonetization ? (
              <form onSubmit={handleMonetizeSubmit} className="space-y-2.5">
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#090412] border border-white/15 text-white"
                >
                  {enabledPaymentMethods?.mobileMoney !== false && (
                    <option>Mobile Money (M-Pesa / Lumicash / EcoCash / MTN MoMo / Airtel)</option>
                  )}
                  {enabledPaymentMethods?.bankTransfer !== false && (
                    <option>International Bank Transfer (SWIFT / IBAN)</option>
                  )}
                  {enabledPaymentMethods?.paypal !== false && (
                    <option>PayPal Worldwide Payout</option>
                  )}
                  {enabledPaymentMethods?.card !== false && (
                    <option>Global Card (Visa / Mastercard)</option>
                  )}
                </select>
                <input
                  type="text"
                  required
                  value={payoutDetails}
                  onChange={(e) => setPayoutDetails(e.target.value)}
                  placeholder="Account name & number"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#090412] border border-white/15 text-white"
                />
                <button
                  type="submit"
                  disabled={monBusy}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#EC008C] text-white cursor-pointer disabled:opacity-50"
                >
                  {monBusy ? 'Submitting...' : 'Apply for Monetization'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-purple-200/60">
                Keep posting Shorts and going LIVE to reach all three milestones.
              </p>
            )}
          </div>
        )}

        {activeDrawer === 'sounds' && (
          <div className="rounded-2xl p-4 bg-[#1B0E2C] border border-[#7C3AED]/40 space-y-3">
            <p className="text-sm font-bold text-white flex items-center gap-1.5">
              <Music2 className="w-4 h-4 text-[#EC008C]" />
              Sounds · Work With Artists
            </p>
            <form onSubmit={handleAddSound} className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={soundTitle}
                onChange={(e) => setSoundTitle(e.target.value)}
                placeholder="Track title"
                className="px-3 py-2 text-xs rounded-lg bg-[#090412] border border-white/15 text-white"
              />
              <input
                type="text"
                required
                value={soundArtist}
                onChange={(e) => setSoundArtist(e.target.value)}
                placeholder="Artist name"
                className="px-3 py-2 text-xs rounded-lg bg-[#090412] border border-white/15 text-white"
              />
              <select
                value={soundGenre}
                onChange={(e) => setSoundGenre(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg bg-[#090412] border border-white/15 text-white"
              >
                {SOUND_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={soundBusy}
                className="px-3 py-2 text-xs font-bold rounded-lg bg-[#EC008C] text-white inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {sounds.map((s) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-xl bg-[#0D0616] border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#EC008C] flex items-center justify-center shrink-0">
                      <Disc3 className="w-4 h-4 text-white" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{s.title}</p>
                      <p className="text-[11px] text-purple-200/70 truncate">
                        {s.artistName} · {s.usesCount || 0} uses
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUseSoundInPost(s)}
                    className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-[#EC008C] text-white shrink-0 cursor-pointer"
                  >
                    Use
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
