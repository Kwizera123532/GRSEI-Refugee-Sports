import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  Coins,
  Copy,
  Crown,
  Download,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  History,
  Info,
  Lock,
  MonitorUp,
  Radio,
  Receipt,
  Share2,
  ShieldCheck,
  Sparkles,
  Video,
  Wallet,
} from 'lucide-react';
import type { TalentStudioStatus } from '../../types';
import {
  LIVE_PAYOUTS_ENABLED,
  PAYPAL_ENV_LABEL,
  PREMIUM_MONTHLY_PRICE_USD,
  computePayoutPreview,
  readRecordStringField,
  readWalletNumericField,
  type PayPalWalletState,
} from '../../lib/talentPayPal';
import { DIAMOND_TO_USD_RATE } from '../../lib/talentEcosystemConfig';
import { TalentEmblem, formatCompactCount } from './TalentBrandMark';

export type HubPanelKind =
  | 'wallet'
  | 'gifts'
  | 'earnings'
  | 'transactions'
  | 'withdrawals'
  | 'activity'
  | 'watch_history'
  | 'offline_videos'
  | 'saved_videos'
  | 'favorites'
  | 'qr_code'
  | 'academy'
  | 'live_centre'
  | 'account_check'
  | 'creator_benefits';

interface TalentHubPanelProps {
  kind: HubPanelKind;
  displayName: string;
  handle: string;
  avatarUrl?: string;
  studio: TalentStudioStatus;
  paypalWallet?: PayPalWalletState | null;
  subscriptionBusy?: boolean;
  onStartSubscription?: () => void;
  savedCount: number;
  likedCount: number;
  isSignedIn: boolean;
  onBack: () => void;
  onOpenCoinsModal: () => void;
  onOpenLiveRoom: () => void;
  onOpenMonetize: () => void;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

const ACADEMY_LESSONS = [
  {
    title: 'Lighting & Framing Vertical Videos',
    category: 'Video Creation',
    desc: 'Film facing a window or ring light, keep your subject centered, and capture clean audio so viewers stay longer.',
  },
  {
    title: 'Growing Your Global Audience',
    category: 'Audience Growth',
    desc: 'Post consistently, answer comments quickly, and use clear titles and hashtags relevant to your craft.',
  },
  {
    title: 'Editing Longer Storytelling Videos',
    category: 'Editing',
    desc: 'Start with your strongest hook in the first 3 seconds. Talent Unbound supports unlimited video lengths.',
  },
  {
    title: 'Monetization & Payout Eligibility',
    category: 'Monetization',
    desc: 'Reach 1,000 followers, 50,000 verified views, and 1,000 likes. A 15% platform service fee applies to payouts.',
  },
  {
    title: 'Hosting Safe & Engaging LIVE Rooms',
    category: 'LIVE',
    desc: 'Welcome viewers by name, set a clear LIVE title and goal, and use moderator controls to keep chat respectful.',
  },
  {
    title: 'Creator Privacy & Account Security',
    category: 'Safety',
    desc: 'Verify your email code, use a strong password, and remember your Creator Studio & Wallet stay strictly private.',
  },
];

export function TalentHubPanel({
  kind,
  displayName,
  handle,
  avatarUrl,
  studio,
  paypalWallet,
  subscriptionBusy,
  onStartSubscription,
  savedCount,
  likedCount,
  isSignedIn,
  onBack,
  onOpenCoinsModal,
  onOpenLiveRoom,
  onOpenMonetize,
  onFlash,
}: TalentHubPanelProps) {
  const [withdrawAmount, setWithdrawAmount] = useState('25');
  const [liveMode, setLiveMode] = useState<'camera' | 'game' | 'screen'>('camera');

  const payoutPreview = useMemo(() => {
    const n = Number(withdrawAmount);
    return computePayoutPreview(n);
  }, [withdrawAmount]);

  // Prefer real Supabase tu_* wallet/balance rows when present; never fabricate balances.
  const serverCoinBalance = readWalletNumericField(paypalWallet?.coinWallet, [
    'balance',
    'coin_balance',
    'coins',
    'available_coins',
  ]);
  const displayCoins = serverCoinBalance !== null ? serverCoinBalance : studio.coinBalance;

  const serverCreatorUsd = readWalletNumericField(paypalWallet?.creatorBalance, [
    'available_usd',
    'balance_usd',
    'available_balance_usd',
    'available_balance',
    'balance',
  ]);
  const estimatedDiamondsUsd =
    serverCreatorUsd !== null
      ? serverCreatorUsd.toFixed(2)
      : ((studio.earnedDiamonds || 0) * DIAMOND_TO_USD_RATE).toFixed(2);

  const subStatus = readRecordStringField(paypalWallet?.subscription, ['status'], 'none').toLowerCase();
  const hasActiveSubscription = subStatus === 'active' || subStatus === 'trialing';
  const subRenewalRaw = readRecordStringField(paypalWallet?.subscription, [
    'current_period_end',
    'next_billing_time',
    'expires_at',
  ]);

  // Deterministic visual QR matrix based on profile handle
  const qrCells = useMemo(() => {
    const cells: boolean[] = [];
    const seed = handle || 'talentunbound';
    for (let r = 0; r < 11; r += 1) {
      for (let c = 0; c < 11; c += 1) {
        const corner =
          (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
        if (corner) {
          cells.push(true);
        } else {
          const ch = seed.charCodeAt((r * 11 + c) % seed.length);
          cells.push(((ch + r * 7 + c * 13) % 3) !== 0);
        }
      }
    }
    return cells;
  }, [handle]);

  const titleMap: Record<HubPanelKind, string> = {
    wallet: 'My Wallet & Balance',
    gifts: 'Gifts & Diamonds',
    earnings: 'Creator Earnings',
    transactions: 'Transaction History',
    withdrawals: 'Withdrawals',
    activity: 'Activity Centre',
    watch_history: 'Watch History',
    offline_videos: 'Offline Videos',
    saved_videos: 'Saved Videos',
    favorites: 'Favorites',
    qr_code: 'Your QR Code',
    academy: 'Creator Academy',
    live_centre: 'Go LIVE Centre',
    account_check: 'Account Check',
    creator_benefits: 'Creator Benefits',
  };

  const isWalletSection =
    kind === 'wallet' ||
    kind === 'gifts' ||
    kind === 'earnings' ||
    kind === 'transactions' ||
    kind === 'withdrawals';

  const profileShareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/talent-unbound`
      : 'https://www.grseirefugeesports.org/talent-unbound';

  return (
    <div className="min-h-full bg-[#06020A] text-white pb-28">
      <div className="sticky top-0 z-20 px-4 py-3 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-extrabold">{titleMap[kind]}</h2>
      </div>

      <div className="p-4 space-y-4">
        {/* ================= WALLET / GIFTS / EARNINGS / TRANSACTIONS / WITHDRAWALS ================= */}
        {isWalletSection && (
          <>
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#340E59] via-[#210A38] to-[#130621] border border-[#EC008C]/50 shadow-[0_0_32px_rgba(236,0,140,0.28)] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-purple-200/80 flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-[#FF2E93]" />
                    {serverCreatorUsd !== null
                      ? 'Available Balance'
                      : 'Available Balance (Estimated)'}
                  </p>
                  <p className="text-3xl font-black tabular-nums mt-1">${estimatedDiamondsUsd}</p>
                  <p className="text-[11px] text-purple-200/70 mt-0.5 tabular-nums">
                    {displayCoins.toLocaleString()} coins · {studio.earnedDiamonds.toLocaleString()} diamonds earned
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenCoinsModal}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-extrabold shadow-[0_6px_20px_rgba(236,0,140,0.52)] hover:brightness-110 cursor-pointer shrink-0"
                >
                  Add Coins
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl bg-[#140A24]/90 border border-[#A855F7]/35 shadow-[0_0_14px_rgba(124,58,237,0.16)] p-3">
                  <p className="text-[10px] text-purple-200/75 flex items-center gap-1">
                    <Gift className="w-3 h-3 text-[#FF2E93]" /> Coins Balance
                  </p>
                  <p className="text-base font-extrabold tabular-nums mt-0.5">{displayCoins.toLocaleString()}</p>
                </div>
                <div className="rounded-xl bg-[#140A24]/90 border border-[#A855F7]/35 shadow-[0_0_14px_rgba(124,58,237,0.16)] p-3">
                  <p className="text-[10px] text-purple-200/75 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-[#00E676]" /> Earned Diamonds
                  </p>
                  <p className="text-base font-extrabold tabular-nums mt-0.5">{studio.earnedDiamonds.toLocaleString()}</p>
                </div>
              </div>
              <p className="text-[10px] text-purple-200/60">
                Billing environment: <strong>{PAYPAL_ENV_LABEL}</strong> ·{' '}
                {serverCoinBalance !== null
                  ? 'Synced with tu_coin_wallets'
                  : 'Showing account studio ledger until Sandbox wallet row is created'}
              </p>
            </div>

            {/* Premium Membership ($15/month via PayPal Sandbox) */}
            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#1F0B35] to-[#12061E] border border-[#7C3AED]/45 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-300" />
                    Talent Unbound Premium
                  </p>
                  <p className="text-[11px] text-purple-200/75 mt-0.5">
                    ${PREMIUM_MONTHLY_PRICE_USD}/month · {PAYPAL_ENV_LABEL}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                    hasActiveSubscription
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : subStatus !== 'none'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-white/10 text-purple-200/75'
                  }`}
                >
                  {subStatus === 'none' ? 'Not Active' : subStatus}
                </span>
              </div>
              {subRenewalRaw && (
                <p className="text-[10px] text-purple-200/65">
                  Period end: {new Date(subRenewalRaw).toLocaleDateString()}
                </p>
              )}
              {!hasActiveSubscription && onStartSubscription && (
                <button
                  type="button"
                  disabled={subscriptionBusy}
                  onClick={onStartSubscription}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC008C] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {subscriptionBusy
                    ? 'Connecting to PayPal Sandbox...'
                    : `Subscribe $${PREMIUM_MONTHLY_PRICE_USD}/mo (${PAYPAL_ENV_LABEL})`}
                </button>
              )}
              <p className="text-[10px] text-purple-200/55">
                Membership activates only after confirmed server-side PayPal webhook/order verification.
              </p>
            </div>

            {/* 15% Platform Service Fee Breakdown Calculator */}
            <div className="rounded-2xl p-4 bg-[#150C21] border border-amber-400/35 space-y-3">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-[11px] text-amber-100/90 leading-relaxed">
                  <strong>15% Platform Service Fee Disclosure:</strong> Talent Unbound charges a{' '}
                  <strong>15% platform service fee</strong> on eligible creator withdrawals. Any
                  payment-provider fees (PayPal, Mobile Money, Bank, or Card) are charged separately
                  by the payment provider.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-purple-200/80 shrink-0">
                  Preview USD:
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#090412] border border-white/15 text-xs text-white focus:outline-none focus:border-[#EC008C]"
                />
              </div>
              <div className="rounded-xl bg-black/35 border border-white/10 p-3 text-xs space-y-1.5 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-purple-200/70">Requested Withdrawal</span>
                  <span className="font-bold">${payoutPreview.grossUsd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-300">Talent Unbound Service Fee (15%)</span>
                  <span className="font-bold text-amber-300">-${payoutPreview.platformFeeUsd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-white/10">
                  <span className="font-bold text-white">Net Before Provider Fee</span>
                  <span className="font-extrabold text-emerald-400">
                    ${payoutPreview.netBeforeProviderFeeUsd.toFixed(2)}
                  </span>
                </div>
              </div>
              {!LIVE_PAYOUTS_ENABLED && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 p-3 flex items-start gap-2 text-[11px] text-rose-200">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                  <span>
                    <strong>Live Payouts Disabled:</strong> Automatic creator payouts are kept disabled until end-to-end Sandbox settlement and webhook reconciliation are verified.
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={onOpenMonetize}
                className="w-full py-2.5 rounded-xl bg-[#2A1047] border border-[#7C3AED]/50 text-xs font-bold hover:bg-[#37165B] cursor-pointer"
              >
                Open Monetization &amp; Payout Settings
              </button>
              <p className="text-[10px] text-purple-200/60">
                {payoutPreview.providerFeeNote} Supported methods: PayPal, Mobile Money (Lumicash, EcoCash, M-Pesa, MTN MoMo, Airtel), Bank Transfer, and Card.
              </p>
            </div>

            {/* Real Supabase tu_creator_payout_requests + tu_coin_ledger */}
            {paypalWallet &&
              (paypalWallet.payoutRequests.length > 0 || paypalWallet.ledger.length > 0) && (
                <div className="rounded-2xl p-4 bg-[#150C21] border border-[#7C3AED]/30 space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-200/75 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-[#7C3AED]" />
                    Verified Sandbox Ledger &amp; Payouts
                  </h3>
                  <div className="divide-y divide-white/8">
                    {paypalWallet.payoutRequests.slice(0, 10).map((p, idx) => {
                      const id = readRecordStringField(p, ['id'], `payout-${idx}`);
                      const status = readRecordStringField(p, ['status'], 'pending');
                      const amt = readWalletNumericField(p, ['gross_amount_usd', 'amount_usd', 'amount']);
                      const created = readRecordStringField(p, ['created_at']);
                      return (
                        <div key={id} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">
                              Payout Request{amt !== null ? ` · $${amt.toFixed(2)}` : ''}
                            </p>
                            <p className="text-[10px] text-purple-200/60">
                              {created ? new Date(created).toLocaleDateString() : '—'} · tu_creator_payout_requests
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold uppercase shrink-0">
                            {status}
                          </span>
                        </div>
                      );
                    })}
                    {paypalWallet.ledger.slice(0, 10).map((l, idx) => {
                      const id = readRecordStringField(l, ['id'], `ledger-${idx}`);
                      const entryType = readRecordStringField(l, ['entry_type', 'type', 'kind'], 'ledger');
                      const delta = readWalletNumericField(l, ['delta', 'coins', 'amount']);
                      const created = readRecordStringField(l, ['created_at']);
                      return (
                        <div key={id} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate capitalize">
                              {entryType.replace(/_/g, ' ')}
                            </p>
                            <p className="text-[10px] text-purple-200/60">
                              {created ? new Date(created).toLocaleDateString() : '—'} · tu_coin_ledger
                            </p>
                          </div>
                          {delta !== null && (
                            <span
                              className={`text-xs font-extrabold tabular-nums shrink-0 ${
                                delta >= 0 ? 'text-emerald-400' : 'text-rose-300'
                              }`}
                            >
                              {delta >= 0 ? '+' : ''}
                              {delta}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Real Transaction History */}
            <div className="rounded-2xl p-4 bg-[#150C21] border border-white/10 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-200/75 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-[#EC008C]" />
                Recent Requests &amp; Transactions
              </h3>
              {studio.recentRequests.length === 0 ? (
                <p className="text-xs text-purple-200/60 py-4 text-center">
                  No verified transactions yet. Balances never include fabricated entries.
                </p>
              ) : (
                <div className="divide-y divide-white/8">
                  {studio.recentRequests.map((r) => (
                    <div key={r.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{r.detail}</p>
                        <p className="text-[10px] text-purple-200/60">
                          {new Date(r.createdAt).toLocaleDateString()} · {r.kind}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                          r.status === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : r.status === 'rejected'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================= YOUR QR CODE ================= */}
        {kind === 'qr_code' && (
          <div className="rounded-3xl p-6 bg-gradient-to-b from-[#2B0C4D] to-[#12061E] border border-[#EC008C]/40 text-center space-y-4">
            <div className="flex flex-col items-center gap-2">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-16 h-16 rounded-full object-cover ring-2 ring-[#EC008C]"
                />
              ) : (
                <TalentEmblem size={64} />
              )}
              <p className="text-lg font-extrabold">{displayName}</p>
              <p className="text-xs text-purple-200/70">@{handle}</p>
            </div>
            <div className="mx-auto w-48 h-48 p-3 rounded-2xl bg-[#06020A] border-2 border-[#EC008C]/60 grid grid-cols-11 gap-0.5">
              {qrCells.map((on, idx) => (
                <span
                  key={idx}
                  className={`rounded-[2px] ${
                    on ? 'bg-gradient-to-tr from-[#EC008C] to-[#A855F7]' : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(profileShareUrl).then(
                    () => onFlash('ok', 'Profile link copied!'),
                    () => onFlash('err', 'Could not copy link.')
                  );
                }}
                className="py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Link
              </button>
              <button
                type="button"
                onClick={() => {
                  if (navigator.share) {
                    void navigator.share({ title: displayName, text: `@${handle} on Talent Unbound`, url: profileShareUrl }).catch(() => null);
                  } else {
                    void navigator.clipboard?.writeText(profileShareUrl);
                    onFlash('ok', 'Share link copied!');
                  }
                }}
                className="py-2.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
            </div>
          </div>
        )}

        {/* ================= PERSONAL TOOLS (ACTIVITY, HISTORY, SAVED, FAVORITES, OFFLINE) ================= */}
        {(kind === 'activity' ||
          kind === 'watch_history' ||
          kind === 'offline_videos' ||
          kind === 'saved_videos' ||
          kind === 'favorites') && (
          <div className="space-y-3">
            <div className="rounded-2xl p-4 bg-[#150C21] border border-white/10 space-y-2.5">
              {kind === 'offline_videos' ? (
                <>
                  <Download className="w-7 h-7 text-[#EC008C]" />
                  <h3 className="text-sm font-extrabold">Offline Video Caching</h3>
                  <p className="text-xs text-purple-200/75 leading-relaxed">
                    Full offline MP4 downloads require native Android storage permissions inside the
                    installed APK. Web/PWA mode caches app shells for faster startup.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    {kind === 'saved_videos' ? (
                      <Bookmark className="w-5 h-5 text-[#EC008C]" />
                    ) : kind === 'favorites' ? (
                      <Heart className="w-5 h-5 text-rose-400" />
                    ) : kind === 'watch_history' ? (
                      <History className="w-5 h-5 text-purple-300" />
                    ) : (
                      <Activity className="w-5 h-5 text-[#EC008C]" />
                    )}
                    <h3 className="text-sm font-extrabold">{titleMap[kind]}</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                      <p className="text-[10px] text-purple-200/65">Saved Videos</p>
                      <p className="text-lg font-extrabold tabular-nums">{savedCount}</p>
                    </div>
                    <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                      <p className="text-[10px] text-purple-200/65">Liked Videos</p>
                      <p className="text-lg font-extrabold tabular-nums">{likedCount}</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-purple-200/65 pt-1">
                    Open your Profile → <strong>Liked</strong> or <strong>Saved</strong> tabs to browse all items you have interacted with privately.
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {/* ================= GO LIVE CENTRE ================= */}
        {kind === 'live_centre' && (
          <div className="space-y-4">
            <div className="rounded-3xl p-5 bg-gradient-to-b from-[#3A0C5A] via-[#1B0A2E] to-[#0D0518] border border-[#A855F7]/45 shadow-[0_0_32px_rgba(124,58,237,0.28)] text-center space-y-2.5">
              <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-tr from-[#EC008C] to-[#7C3AED] flex items-center justify-center shadow-[0_0_32px_rgba(236,0,140,0.68)]">
                <Radio className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-extrabold">Start Your LIVE</h3>
              <p className="text-xs text-purple-200/80 max-w-xs mx-auto">
                Connect with your audience in real time with LIVE chat, virtual gifts, and moderator controls.
              </p>
            </div>

            <div className="space-y-2">
              {(
                [
                  ['camera', 'Camera LIVE', 'Go live using your phone camera', Video],
                  ['game', 'Game Streaming', 'Stream mobile gaming sessions', Gamepad2],
                  ['screen', 'Screen Share', 'Share your screen with viewers', MonitorUp],
                ] as const
              ).map(([id, label, desc, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLiveMode(id)}
                  className={`w-full p-3.5 rounded-2xl border flex items-center gap-3 text-left cursor-pointer transition-all ${
                    liveMode === id
                      ? 'bg-[#2A0F44] border-[#EC008C] shadow-[0_0_20px_rgba(236,0,140,0.28)]'
                      : 'bg-[#150C21] border-[#7C3AED]/30 hover:border-[#A855F7]/60'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#7C3AED] to-[#EC008C] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold">{label}</p>
                    <p className="text-[11px] text-purple-200/70">{desc}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-100/90 leading-relaxed">
              <strong>Live Streaming Notice:</strong> Room setup, real-time audience chat, and virtual gifting work immediately. External RTMP/WebRTC video relay credentials (e.g., LiveKit / Mux / Agora) are required for multi-viewer live camera video broadcast.
            </div>

            <button
              type="button"
              onClick={onOpenLiveRoom}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-sm font-extrabold shadow-[0_6px_24px_rgba(236,0,140,0.45)] cursor-pointer"
            >
              {isSignedIn ? 'Open LIVE Rooms & Setup' : 'Sign In to Go LIVE'}
            </button>
          </div>
        )}

        {/* ================= ACCOUNT CHECK & CREATOR BENEFITS ================= */}
        {(kind === 'account_check' || kind === 'creator_benefits') && (
          <div className="space-y-3">
            <div className="rounded-2xl p-4 bg-[#150C21] border border-emerald-500/35 flex items-center gap-3">
              {kind === 'account_check' ? (
                <ShieldCheck className="w-8 h-8 text-emerald-400 shrink-0" />
              ) : (
                <Award className="w-8 h-8 text-amber-300 shrink-0" />
              )}
              <div>
                <p className="text-sm font-extrabold">
                  {kind === 'account_check' ? 'Account Status: Good Standing' : 'Creator Benefits'}
                </p>
                <p className="text-xs text-purple-200/75">
                  {isSignedIn
                    ? 'Your private Creator Studio & Wallet are protected.'
                    : 'Sign in to check your personal creator eligibility.'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-[#150C21] border border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-purple-200/75">Followers Progress</span>
                <span className="font-bold tabular-nums">{studio.followersCount} / 1,000</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200/75">Verified Views</span>
                <span className="font-bold tabular-nums">{formatCompactCount(studio.totalViews)} / 50K</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200/75">Total Likes</span>
                <span className="font-bold tabular-nums">{studio.totalLikes} / 1,000</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <span className="text-purple-200/75">Monetization Eligibility</span>
                <span className={studio.eligibleForMonetization ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {studio.monetizationStatus === 'approved'
                    ? 'Active'
                    : studio.eligibleForMonetization
                    ? 'Eligible to Apply'
                    : 'In Progress'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200/75">Unlimited Video Length</span>
                <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================= CREATOR ACADEMY ================= */}
        {kind === 'academy' && (
          <div className="space-y-3">
            <div className="rounded-2xl p-4 bg-gradient-to-r from-[#2A0E47] to-[#170A27] border border-[#7C3AED]/40 flex items-center gap-3">
              <GraduationCap className="w-7 h-7 text-[#EC008C] shrink-0" />
              <div>
                <p className="text-sm font-extrabold">Creator Academy</p>
                <p className="text-[11px] text-purple-200/75">
                  Practical guides to help you film, grow, monetize, and stay safe.
                </p>
              </div>
            </div>
            {ACADEMY_LESSONS.map((lesson) => (
              <div
                key={lesson.title}
                className="rounded-2xl p-4 bg-[#150C21] border border-white/10 space-y-1.5"
              >
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F472B6] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> {lesson.category}
                </p>
                <h3 className="text-sm font-bold text-white">{lesson.title}</h3>
                <p className="text-xs text-purple-200/75 leading-relaxed">{lesson.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
