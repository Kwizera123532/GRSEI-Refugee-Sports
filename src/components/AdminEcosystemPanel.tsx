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
  const [section, setSection] = useState<'verification' | 'monetization' | 'coins'>('verification');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const next = await fetchAdminEcosystem(accessToken);
    setData(next);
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
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0072CE]">
            Talent Unbound Ecosystem
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">
            Verification, Monetization &amp; Coins
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Review Blue Tick badges, Partner Program eligibility (1k/50k/1k), and Coin top-up references.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0A2240] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <BadgeCheck className="w-4 h-4 text-[#0072CE]" /> Pending Blue Ticks
          </p>
          <p className="text-2xl font-bold text-[#0A2240] tabular-nums mt-1">{pendingVer}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-[#15803D]" /> Partner Apps
          </p>
          <p className="text-2xl font-bold text-[#0A2240] tabular-nums mt-1">{pendingMon}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-500" /> Coin Top-Ups
          </p>
          <p className="text-2xl font-bold text-[#0A2240] tabular-nums mt-1">{pendingCoins}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-rose-500" /> Live / <Music2 className="w-3.5 h-3.5 text-slate-400" /> Sounds
          </p>
          <p className="text-2xl font-bold text-[#0A2240] tabular-nums mt-1">
            {data?.liveRoomsCount || 0} / {data?.soundsCount || 0}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="inline-flex flex-wrap bg-white border border-slate-200 rounded-xl p-1 gap-1">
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
                ? 'bg-[#0A2240] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Queue Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading requests...</p>
        ) : section === 'verification' ? (
          !data?.verificationRequests.length ? (
            <p className="p-8 text-center text-sm text-slate-500">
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
                    <span className="font-semibold text-[#0A2240]">{req.creatorName}</span>
                    <span className="text-xs text-slate-400">{req.creatorEmail}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-md capitalize ${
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
                  <p className="text-sm text-slate-600">{req.reason}</p>
                  {req.socialProofUrl && (
                    <a
                      href={req.socialProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#0072CE] hover:underline break-all"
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
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReview('verification', req.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-50"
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
            <p className="p-8 text-center text-sm text-slate-500">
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
                    <span className="font-semibold text-[#0A2240]">{req.creatorName}</span>
                    <span className="text-xs text-slate-400">{req.creatorEmail}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-md capitalize ${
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
                  <p className="text-xs text-slate-600 tabular-nums">
                    Followers: <strong>{req.followersCount.toLocaleString()}</strong> · Views:{' '}
                    <strong>{req.totalViews.toLocaleString()}</strong> · Likes:{' '}
                    <strong>{req.totalLikes.toLocaleString()}</strong>
                  </p>
                  <p className="text-xs text-slate-500">
                    {req.payoutMethod} — {req.payoutDetails}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReview('monetization', req.id, 'approved')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReview('monetization', req.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))
          )
        ) : !data?.coinRequests.length ? (
          <p className="p-8 text-center text-sm text-slate-500">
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
                  <span className="font-semibold text-[#0A2240]">{req.creatorName}</span>
                  <span className="text-xs text-slate-400">{req.creatorEmail}</span>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-md capitalize ${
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
                <p className="text-sm text-[#0A2240] tabular-nums">
                  <strong>{req.coins.toLocaleString()} coins</strong> · ${req.priceUsd} USD
                </p>
                <p className="text-xs text-slate-500">Ref: {req.reference}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === req.id || req.status === 'approved'}
                  onClick={() => void handleReview('coins', req.id, 'approved')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve &amp; Credit
                </button>
                <button
                  type="button"
                  disabled={busyId === req.id || req.status === 'approved'}
                  onClick={() => void handleReview('coins', req.id, 'rejected')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-50"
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
