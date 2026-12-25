import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Coins,
  Crown,
  Music2,
  Radio,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  fetchAdminEcosystem,
  reviewAdminEcosystem,
} from '../lib/talentSupabase';
import type { AdminEcosystemData } from '../types';

interface AdminEcosystemPanelProps {
  accessToken: string;
  showNotice: (type: 'ok' | 'err', text: string) => void;
}

export function AdminEcosystemPanel({
  accessToken,
  showNotice,
}: AdminEcosystemPanelProps) {
  const [data, setData] = useState<AdminEcosystemData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [section, setSection] = useState<'verification' | 'monetization' | 'coins'>('verification');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const next = await fetchAdminEcosystem(accessToken);
    setData(next);
    setLoadError(next ? null : 'Secure ecosystem data could not be loaded. Check the Worker service and administrator permissions, then refresh.');
    setLoading(false);
  }, [accessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReview = async (
    kind: 'verification' | 'monetization' | 'coins',
    id: string,
    decision: 'approved' | 'rejected'
  ) => {
    setBusyId(id);
    const res = await reviewAdminEcosystem(accessToken, { kind, id, decision });
    setBusyId(null);
    if (res.ok) {
      showNotice(
        'ok',
        `${kind.charAt(0).toUpperCase() + kind.slice(1)} request ${decision}.`
      );
      await load();
    } else {
      showNotice('err', res.error || 'Could not update request.');
    }
  };

  const pendingVer =
    data?.verificationRequests.filter((r) => r.status === 'pending').length || 0;
  const pendingMon =
    data?.monetizationRequests.filter((r) => r.status === 'pending').length || 0;
  const pendingCoins =
    data?.coinRequests.filter((r) => r.status === 'pending').length || 0;

  return (
    <div className="space-y-6">
      <div className="bg-[#09090F] border border-fuchsia-500/20 rounded-2xl p-5 sm:p-6 shadow-[0_0_30px_rgba(217,70,239,0.07)] flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">
            Talent Unbound Ecosystem
          </p>
          <h2 className="font-serif text-2xl font-semibold text-white">
            Verification, Monetization &amp; Coins
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Manage Blue Tick applications, Partner Program eligibility (1k/50k/1k), and Coin top-up requests.
          </p>
          <p className="text-xs text-amber-300/90 mt-2">
            Important: a submitted payment reference is not proof of cleared funds. Verify the transaction in the receiving account before approving and crediting Coins.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#0D0D16] border border-white/10 rounded-2xl p-4">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <BadgeCheck className="w-4 h-4 text-fuchsia-300" /> Pending Blue Ticks
          </p>
          <p className="text-2xl font-bold text-white tabular-nums mt-1">{pendingVer}</p>
        </div>
        <div className="bg-[#0D0D16] border border-white/10 rounded-2xl p-4">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-[#15803D]" /> Partner Apps
          </p>
          <p className="text-2xl font-bold text-white tabular-nums mt-1">{pendingMon}</p>
        </div>
        <div className="bg-[#0D0D16] border border-white/10 rounded-2xl p-4">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-500" /> Coin Top-Ups
          </p>
          <p className="text-2xl font-bold text-white tabular-nums mt-1">{pendingCoins}</p>
        </div>
        <div className="bg-[#0D0D16] border border-white/10 rounded-2xl p-4">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-rose-500" /> Live / <Music2 className="w-3.5 h-3.5 text-slate-400" /> Sounds
          </p>
          <p className="text-2xl font-bold text-white tabular-nums mt-1">
            {data?.liveRoomsCount || 0} / {data?.soundsCount || 0}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="inline-flex flex-wrap bg-[#0D0D16] border border-white/10 rounded-xl p-1 gap-1">
        {(
          [
            { id: 'verification', label: `Blue Tick (${data?.verificationRequests.length || 0})` },
            { id: 'monetization', label: `Monetization (${data?.monetizationRequests.length || 0})` },
            { id: 'coins', label: `Coin Top-Ups (${data?.coinRequests.length || 0})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer ${
              section === t.id
                ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white'
                : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Queue Cards */}
      <div className="bg-[#09090F] border border-white/10 rounded-2xl divide-y divide-white/10 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading requests...</p>
        ) : loadError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-rose-300">{loadError}</p>
            <button type="button" onClick={() => void load()} className="px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/15">Try again</button>
          </div>
        ) : section === 'verification' ? (
          !data?.verificationRequests.length ? (
            <p className="p-8 text-center text-sm text-slate-400">
              No Blue Tick verification requests yet.
            </p>
          ) : (
            data.verificationRequests.map((req) => (
              <div
                key={req.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-white">{req.creatorName}</span>
                    <span className="text-xs text-slate-400">{req.creatorEmail}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-md capitalize ${
                        req.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : req.status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300">{req.reason}</p>
                  {req.socialProofUrl && (
                    <a
                      href={req.socialProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-fuchsia-300 hover:underline break-all"
                    >
                      {req.socialProofUrl}
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReview('verification', req.id, 'approved')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:brightness-110 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReview('verification', req.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))
          )
        ) : section === 'monetization' ? (
          !data?.monetizationRequests.length ? (
            <p className="p-8 text-center text-sm text-slate-400">
              No Partner Program applications yet.
            </p>
          ) : (
            data.monetizationRequests.map((req) => (
              <div
                key={req.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-white">{req.creatorName}</span>
                    <span className="text-xs text-slate-400">{req.creatorEmail}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-md capitalize ${
                        req.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : req.status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 tabular-nums">
                    Followers: <strong>{req.followersCount.toLocaleString()}</strong> · Views:{' '}
                    <strong>{req.totalViews.toLocaleString()}</strong> · Likes:{' '}
                    <strong>{req.totalLikes.toLocaleString()}</strong>
                  </p>
                  <p className="text-xs text-slate-400">
                    {req.payoutMethod} — {req.payoutDetails}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReview('monetization', req.id, 'approved')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:brightness-110 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReview('monetization', req.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))
          )
        ) : !data?.coinRequests.length ? (
          <p className="p-8 text-center text-sm text-slate-400">
            No Coin top-up requests yet.
          </p>
        ) : (
          data.coinRequests.map((req) => (
            <div
              key={req.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-white">{req.creatorName}</span>
                  <span className="text-xs text-slate-400">{req.creatorEmail}</span>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-md capitalize ${
                      req.status === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : req.status === 'rejected'
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
                <p className="text-sm text-white tabular-nums">
                  <strong>{req.coins.toLocaleString()} coins</strong> · ${req.priceUsd} USD
                </p>
                <p className="text-xs text-slate-400">Ref: {req.reference}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === req.id || req.status === 'approved'}
                  onClick={() => void handleReview('coins', req.id, 'approved')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:brightness-110 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve &amp; Credit
                </button>
                <button
                  type="button"
                  disabled={busyId === req.id || req.status === 'approved'}
                  onClick={() => void handleReview('coins', req.id, 'rejected')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
