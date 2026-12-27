import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Coins,
  Crown,
  Diamond,
  Disc3,
  Eye,
  Heart,
  Music2,
  Plus,
  Search,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  COIN_PACKAGES,
  PARTNER_PROGRAM_THRESHOLDS,
} from '../lib/talentEcosystemConfig';
import {
  applyBlueTickVerification,
  applyMonetization,
  createTalentSound,
  requestCoinPackage,
} from '../lib/talentSupabase';
import type { TalentSound, TalentStudioStatus } from '../types';

interface TalentCreatorStudioProps {
  accessToken: string;
  myDisplayName: string;
  studio: TalentStudioStatus;
  sounds: TalentSound[];
  onRefreshStudio: () => Promise<void>;
  onRefreshSounds: () => Promise<void>;
  onUseSoundInPost: (sound: TalentSound) => void;
  onOpenCoinsModal: () => void;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

const SOUND_GENRES = [
  'Afrobeat',
  'Hip-Hop & Rap',
  'Traditional Percussion',
  'Gospel & Choir',
  'Acoustic & Vocals',
  'Comedy Audio',
  'Dance Mix',
];

function ProgressRow({
  label,
  current,
  target,
  icon: Icon,
}: {
  label: string;
  current: number;
  target: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const pct = Math.min(100, Math.round((current / Math.max(target, 1)) * 100));
  const met = current >= target;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs sm:text-sm">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A2A5E]">
          <Icon className="w-4 h-4 text-[#1A4A8A]" />
          {label}
        </span>
        <span className="tabular-nums font-semibold">
          <span className={met ? 'text-[#27AE60]' : 'text-[#0A2A5E]'}>
            {current.toLocaleString()}
          </span>{' '}
          <span className="text-slate-400">/ {target.toLocaleString()}</span>
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            met
              ? 'bg-gradient-to-r from-[#27AE60] to-[#22C55E]'
              : 'bg-gradient-to-r from-[#0A2A5E] to-[#1A4A8A]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function TalentCreatorStudio({
  accessToken,
  myDisplayName,
  studio,
  sounds,
  onRefreshStudio,
  onRefreshSounds,
  onUseSoundInPost,
  onOpenCoinsModal,
  onFlash,
}: TalentCreatorStudioProps) {
  const [subTab, setSubTab] = useState<'monetize' | 'sounds' | 'wallet'>('monetize');

  // Verification request state
  const [verReason, setVerReason] = useState('');
  const [verProofUrl, setVerProofUrl] = useState('');
  const [verBusy, setVerBusy] = useState(false);

  // Monetization application state
  const [payoutMethod, setPayoutMethod] = useState('Mobile Money (Lumicash / EcoCash)');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [monBusy, setMonBusy] = useState(false);

  // Coins inline request state
  const [selectedPkg, setSelectedPkg] = useState(COIN_PACKAGES[1].id);
  const [coinRef, setCoinRef] = useState('');
  const [coinBusy, setCoinBusy] = useState(false);

  // Sounds library state
  const [soundSearch, setSoundSearch] = useState('');
  const [showAddSound, setShowAddSound] = useState(false);
  const [soundTitle, setSoundTitle] = useState('');
  const [soundArtist, setSoundArtist] = useState(myDisplayName);
  const [soundGenre, setSoundGenre] = useState(SOUND_GENRES[0]);
  const [soundDuration, setSoundDuration] = useState(30);
  const [soundAudioUrl, setSoundAudioUrl] = useState('');
  const [soundBusy, setSoundBusy] = useState(false);

  const filteredSounds = useMemo(() => {
    const q = soundSearch.trim().toLowerCase();
    if (!q) return sounds;
    return sounds.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artistName.toLowerCase().includes(q) ||
        s.genre.toLowerCase().includes(q)
    );
  }, [sounds, soundSearch]);

  const handleApplyVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verReason.trim()) {
      onFlash('err', 'Share a short reason for your verification request.');
      return;
    }
    setVerBusy(true);
    const res = await applyBlueTickVerification(accessToken, {
      reason: verReason.trim(),
      socialProofUrl: verProofUrl.trim() || undefined,
      creatorName: myDisplayName,
    });
    setVerBusy(false);
    if (res.ok) {
      setVerReason('');
      setVerProofUrl('');
      onFlash('ok', 'Verification request submitted for review.');
      await onRefreshStudio();
    } else {
      onFlash('err', res.error || 'Could not submit request.');
    }
  };

  const handleApplyMonetization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutDetails.trim()) {
      onFlash('err', 'Enter your payout account or phone number.');
      return;
    }
    setMonBusy(true);
    const res = await applyMonetization(accessToken, {
      payoutMethod,
      payoutDetails: payoutDetails.trim(),
      creatorName: myDisplayName,
    });
    setMonBusy(false);
    if (res.ok) {
      setPayoutDetails('');
      onFlash('ok', 'Partner Program application submitted!');
      await onRefreshStudio();
    } else {
      onFlash('err', res.error || 'Not eligible yet.');
    }
  };

  const handleRequestCoins = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coinRef.trim()) {
      onFlash('err', 'Enter your payment reference or receipt code.');
      return;
    }
    setCoinBusy(true);
    const res = await requestCoinPackage(accessToken, {
      packageId: selectedPkg,
      reference: coinRef.trim(),
      creatorName: myDisplayName,
    });
    setCoinBusy(false);
    if (res.ok) {
      setCoinRef('');
      onFlash('ok', 'Coin top-up request sent. Coins credit once verified.');
      await onRefreshStudio();
    } else {
      onFlash('err', res.error || 'Could not submit top-up request.');
    }
  };

  const handleAddSound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!soundTitle.trim() || !soundArtist.trim()) {
      onFlash('err', 'Enter sound title and artist name.');
      return;
    }
    setSoundBusy(true);
    const res = await createTalentSound(accessToken, {
      title: soundTitle.trim(),
      artistName: soundArtist.trim(),
      genre: soundGenre,
      durationSeconds: soundDuration,
      audioUrl: soundAudioUrl.trim() || undefined,
      workWithArtists: true,
    });
    setSoundBusy(false);
    if (res.ok) {
      setSoundTitle('');
      setSoundAudioUrl('');
      setShowAddSound(false);
      onFlash('ok', 'Sound added to Work With Artists library!');
      await onRefreshSounds();
    } else {
      onFlash('err', res.error || 'Could not add sound.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Followers</p>
          <p className="text-2xl font-bold text-[#0A2A5E] tabular-nums mt-1">
            {studio.followersCount.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Views</p>
          <p className="text-2xl font-bold text-[#0A2A5E] tabular-nums mt-1">
            {studio.totalViews.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Coins Balance</p>
          <p className="text-2xl font-bold text-amber-600 tabular-nums mt-1 flex items-center gap-1.5">
            <Coins className="w-5 h-5" />
            {studio.coinBalance.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Gift Diamonds</p>
          <p className="text-2xl font-bold text-[#1A4A8A] tabular-nums mt-1 flex items-center gap-1.5">
            <Diamond className="w-5 h-5" />
            {studio.earnedDiamonds.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Studio Sub-Navigation */}
      <div className="inline-flex flex-wrap bg-white border border-slate-200 rounded-xl p-1 gap-1">
        {(
          [
            { id: 'monetize', label: 'Monetization & Blue Tick', icon: Crown },
            { id: 'sounds', label: 'Sounds · Work With Artists', icon: Music2 },
            { id: 'wallet', label: 'Coins & Wallet', icon: Wallet },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0A2A5E] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0A2A5E]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* MONETIZATION & BLUE TICK TAB */}
      {subTab === 'monetize' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Partner Program Progress */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#27AE60]">
                  Partner Program
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#0A2A5E] mt-0.5">
                  Creator Monetization Eligibility
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Reach all three milestones below to unlock ad-share &amp; creator payouts.
                </p>
              </div>
              {studio.monetizationStatus === 'approved' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4" />
                  Monetized Partner
                </span>
              ) : studio.monetizationStatus === 'pending' ? (
                <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200">
                  Under Review
                </span>
              ) : null}
            </div>

            <div className="space-y-4">
              <ProgressRow
                label="Followers"
                current={studio.followersCount}
                target={PARTNER_PROGRAM_THRESHOLDS.followers}
                icon={Users}
              />
              <ProgressRow
                label="Total Views"
                current={studio.totalViews}
                target={PARTNER_PROGRAM_THRESHOLDS.views}
                icon={Eye}
              />
              <ProgressRow
                label="Total Likes"
                current={studio.totalLikes}
                target={PARTNER_PROGRAM_THRESHOLDS.likes}
                icon={Heart}
              />
            </div>

            {studio.monetizationStatus === 'approved' ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                Your account is active in the Talent Unbound Partner Program. Virtual gifts received during LIVE streams appear in your Diamonds balance above.
              </div>
            ) : studio.monetizationStatus === 'pending' ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Your Partner Program application is currently under review by the Talent Unbound team.
              </div>
            ) : studio.eligibleForMonetization ? (
              <form
                onSubmit={handleApplyMonetization}
                className="pt-4 border-t border-slate-100 space-y-3"
              >
                <p className="text-sm font-semibold text-[#27AE60] inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Congratulations! You qualify to apply.
                </p>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2A5E] focus:outline-none"
                >
                  <option>Mobile Money (Lumicash / EcoCash)</option>
                  <option>Bank Transfer</option>
                  <option>PayPal / International Payout</option>
                </select>
                <input
                  type="text"
                  required
                  value={payoutDetails}
                  onChange={(e) => setPayoutDetails(e.target.value)}
                  placeholder="Account name & number / email"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2A5E] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={monBusy}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {monBusy ? 'Submitting...' : 'Apply for Partner Program'}
                </button>
              </form>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-600">
                Keep posting videos of any length, collaborating with artist sounds, and going LIVE to reach{' '}
                <strong>1,000 followers</strong>, <strong>50,000 views</strong>, and{' '}
                <strong>1,000 likes</strong>.
              </div>
            )}
          </div>

          {/* Blue Tick Verification */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1A4A8A]">
                  <BadgeCheck className="w-4 h-4" />
                  Blue Tick Verification
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#0A2A5E]">
                  Verified Creator Badge
                </h3>
              </div>
              {studio.verifiedBadge && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-[#1A4A8A] text-xs font-bold border border-sky-200">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Verified creators display the blue check next to their name across the feed, creator directory, profile, and LIVE rooms.
            </p>

            {studio.verifiedBadge ? (
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sm text-[#0A2A5E] flex items-center gap-2.5">
                <BadgeCheck className="w-5 h-5 text-[#1A4A8A] shrink-0" />
                <span>Your official Blue Tick badge is active!</span>
              </div>
            ) : studio.verificationStatus === 'pending' ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Your Blue Tick request is pending review. You will see the badge automatically once approved.
              </div>
            ) : (
              <form onSubmit={handleApplyVerification} className="space-y-3">
                <textarea
                  required
                  rows={3}
                  value={verReason}
                  onChange={(e) => setVerReason(e.target.value)}
                  maxLength={500}
                  placeholder="Tell us about your creative work and community presence..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2A5E] focus:outline-none resize-none"
                />
                <input
                  type="url"
                  value={verProofUrl}
                  onChange={(e) => setVerProofUrl(e.target.value)}
                  placeholder="Social link or portfolio URL (optional)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2A5E] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={verBusy}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#1A4A8A] hover:bg-[#005EA8] disabled:opacity-50 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span>{verBusy ? 'Submitting...' : 'Request Blue Tick'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SOUNDS — WORK WITH ARTISTS TAB */}
      {subTab === 'sounds' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1A4A8A]">
                Work With Artists
              </p>
              <h3 className="font-serif text-2xl font-semibold text-[#0A2A5E]">
                Original Sounds Library
              </h3>
              <p className="text-sm text-slate-500">
                Attach artist sounds to your Shorts or register your own beat for other creators to use.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSound((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0A2A5E] hover:bg-[#1A4A8A] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddSound ? 'Cancel' : 'Add Your Sound'}</span>
            </button>
          </div>

          {showAddSound && (
            <form
              onSubmit={handleAddSound}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <input
                type="text"
                required
                value={soundTitle}
                onChange={(e) => setSoundTitle(e.target.value)}
                maxLength={120}
                placeholder="Sound / Track Title"
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2A5E] focus:outline-none"
              />
              <input
                type="text"
                required
                value={soundArtist}
                onChange={(e) => setSoundArtist(e.target.value)}
                maxLength={100}
                placeholder="Artist Name"
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2A5E] focus:outline-none"
              />
              <select
                value={soundGenre}
                onChange={(e) => setSoundGenre(e.target.value)}
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2A5E] focus:outline-none"
              >
                {SOUND_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={5}
                max={180}
                value={soundDuration}
                onChange={(e) => setSoundDuration(Number(e.target.value) || 30)}
                placeholder="Duration (seconds)"
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2A5E] focus:outline-none"
              />
              <input
                type="url"
                value={soundAudioUrl}
                onChange={(e) => setSoundAudioUrl(e.target.value)}
                placeholder="Optional audio preview link (https://...)"
                className="sm:col-span-2 px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2A5E] focus:outline-none"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={soundBusy}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {soundBusy ? 'Publishing...' : 'Publish Sound'}
                </button>
              </div>
            </form>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={soundSearch}
              onChange={(e) => setSoundSearch(e.target.value)}
              placeholder="Search tracks, genres, or artists..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:border-[#0A2A5E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSounds.length === 0 ? (
              <p className="text-sm text-slate-500 col-span-full text-center py-6">
                No sounds match your search.
              </p>
            ) : (
              filteredSounds.map((sound) => (
                <div
                  key={sound.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-[#0A2A5E]/30 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0A2A5E] to-[#1A4A8A] text-[#FFD700] flex items-center justify-center shrink-0">
                      <Disc3 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0A2A5E] truncate">
                        {sound.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {sound.artistName} · {sound.genre} · {sound.durationSeconds}s
                      </p>
                      <p className="text-[11px] font-medium text-[#27AE60] tabular-nums">
                        {sound.usesCount || 0} posts using this sound
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUseSoundInPost(sound)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg shrink-0 cursor-pointer"
                  >
                    Use Sound
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* COINS & WALLET TAB */}
      {subTab === 'wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
                  Gift Coins
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#0A2A5E]">
                  Top Up Coins
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Select a package and submit your transfer reference. Coins are credited once verified by our team.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCoinsModal}
                className="text-xs font-semibold text-[#1A4A8A] hover:underline shrink-0 cursor-pointer"
              >
                Quick Modal
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {COIN_PACKAGES.map((pkg) => {
                const active = selectedPkg === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkg(pkg.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-400'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-500">{pkg.label}</p>
                    <p className="text-lg font-bold text-[#0A2A5E] tabular-nums flex items-center gap-1 mt-0.5">
                      <Coins className="w-4 h-4 text-amber-500" />
                      {pkg.coins.toLocaleString()}
                      {pkg.bonusCoins > 0 && (
                        <span className="text-[11px] font-semibold text-[#27AE60]">
                          +{pkg.bonusCoins}
                        </span>
                      )}
                    </p>
                    <p className="text-sm font-bold text-amber-700 mt-1">${pkg.priceUsd} USD</p>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleRequestCoins} className="space-y-3">
              <input
                type="text"
                required
                value={coinRef}
                onChange={(e) => setCoinRef(e.target.value)}
                maxLength={140}
                placeholder="Payment reference (Lumicash / EcoCash / Bank / Receipt code)"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2A5E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={coinBusy}
                className="w-full py-2.5 text-sm font-semibold text-[#0A2A5E] bg-gradient-to-r from-[#FFD700] via-[#E67E22] to-[#E67E22] hover:brightness-105 disabled:opacity-50 rounded-xl cursor-pointer"
              >
                {coinBusy ? 'Submitting Request...' : 'Submit Coin Top-Up Request'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-serif text-xl font-semibold text-[#0A2A5E]">
              Recent Activity
            </h3>
            {studio.recentRequests.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No verification, monetization, or coin requests yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {studio.recentRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0A2A5E] capitalize">{req.kind}</p>
                      <p className="text-slate-500 truncate">{req.detail}</p>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-md font-bold capitalize shrink-0 ${
                        req.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : req.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
