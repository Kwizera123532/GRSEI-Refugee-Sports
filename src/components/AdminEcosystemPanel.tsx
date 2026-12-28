import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Coins,
  CreditCard,
  Crown,
  Globe,
  Music2,
  Radio,
  RefreshCw,
  Save,
  Smartphone,
  X,
} from 'lucide-react';
import {
  endLiveRoom,
  fetchAdminEcosystem,
  fetchLiveRooms,
  reviewAdminEcosystem,
} from '../lib/talentSupabase';
import type {
  AdminEcosystemData,
  CmsState,
  TalentAppControlConfig,
  TalentLiveRoom,
} from '../types';
import {
  approvePayPalAdminPayout,
  fetchPayPalAdminPayouts,
  readRecordStringField,
  readWalletNumericField,
  rejectPayPalAdminPayout,
  settlePayPalMobilePayout,
} from '../lib/talentPayPal';
import { AdminAdsManager } from './AdminAdsManager';

interface AdminEcosystemPanelProps {
  accessToken: string;
  cms?: CmsState;
  onSaveCms?: (nextState: CmsState) => Promise<void>;
  showNotice: (type: 'ok' | 'err', text: string) => void;
}

const DEFAULT_APP_CONTROL: Required<TalentAppControlConfig> = {
  appVersion: '1.0.0',
  minVersion: '1.0.0',
  announcement: '',
  maintenanceMode: false,
  regionLabel: 'Worldwide',
  paymentMethods: {
    mobileMoney: true,
    bankTransfer: true,
    paypal: true,
    card: true,
  },
  paymentNote:
    'Submit your payment reference below. GRSEI verifies and credits your wallet safely.',
};

export function AdminEcosystemPanel({
  accessToken,
  cms,
  onSaveCms,
  showNotice,
}: AdminEcosystemPanelProps) {
  const [data, setData] = useState<AdminEcosystemData | null>(null);
  const [liveRooms, setLiveRooms] = useState<TalentLiveRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<
    'verification' | 'monetization' | 'coins' | 'paypal_payouts' | 'live_now' | 'ads' | 'app_control'
  >('verification');
  const [paypalPayouts, setPaypalPayouts] = useState<Array<Record<string, unknown>>>([]);
  const [paypalPayoutsError, setPaypalPayoutsError] = useState<string | null>(null);
  const [paypalPayoutsLoading, setPaypalPayoutsLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  const savedCfg = cms?.talentUnbound?.appControl || {};
  const [appVersion, setAppVersion] = useState(savedCfg.appVersion || DEFAULT_APP_CONTROL.appVersion);
  const [minVersion, setMinVersion] = useState(savedCfg.minVersion || DEFAULT_APP_CONTROL.minVersion);
  const [announcement, setAnnouncement] = useState(savedCfg.announcement || '');
  const [maintenanceMode, setMaintenanceMode] = useState(Boolean(savedCfg.maintenanceMode));
  const [regionLabel, setRegionLabel] = useState(
    savedCfg.regionLabel || DEFAULT_APP_CONTROL.regionLabel
  );
  const [paymentNote, setPaymentNote] = useState(
    savedCfg.paymentNote || DEFAULT_APP_CONTROL.paymentNote
  );
  const [payMobileMoney, setPayMobileMoney] = useState(
    savedCfg.paymentMethods?.mobileMoney !== false
  );
  const [payBank, setPayBank] = useState(savedCfg.paymentMethods?.bankTransfer !== false);
  const [payPaypal, setPayPaypal] = useState(savedCfg.paymentMethods?.paypal !== false);
  const [payCard, setPayCard] = useState(savedCfg.paymentMethods?.card !== false);

  useEffect(() => {
    const c = cms?.talentUnbound?.appControl;
    if (!c) return;
    setAppVersion(c.appVersion || '1.0.0');
    setMinVersion(c.minVersion || '1.0.0');
    setAnnouncement(c.announcement || '');
    setMaintenanceMode(Boolean(c.maintenanceMode));
    setRegionLabel(c.regionLabel || 'Worldwide');
    setPaymentNote(c.paymentNote || DEFAULT_APP_CONTROL.paymentNote);
    setPayMobileMoney(c.paymentMethods?.mobileMoney !== false);
    setPayBank(c.paymentMethods?.bankTransfer !== false);
    setPayPaypal(c.paymentMethods?.paypal !== false);
    setPayCard(c.paymentMethods?.card !== false);
  }, [cms?.talentUnbound?.appControl]);

  const loadPayPalPayouts = useCallback(async () => {
    setPaypalPayoutsLoading(true);
    setPaypalPayoutsError(null);
    const res = await fetchPayPalAdminPayouts(accessToken);
    if (!res.ok) {
      setPaypalPayouts([]);
      setPaypalPayoutsError(res.error || 'Could not load PayPal Sandbox payout queue.');
    } else {
      const d = res.data;
      let rows: unknown[] = [];
      if (Array.isArray(d)) rows = d;
      else if (d && typeof d === 'object') {
        const o = d as Record<string, unknown>;
        const c = o.payouts ?? o.requests ?? o.items ?? o.data;
        if (Array.isArray(c)) rows = c;
      }
      setPaypalPayouts(
        rows.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      );
    }
    setPaypalPayoutsLoading(false);
  }, [accessToken]);

  const load = useCallback(async () => {
    setLoading(true);
    const [next, rooms] = await Promise.all([
      fetchAdminEcosystem(accessToken),
      fetchLiveRooms(),
    ]);
    setData(next);
    setLiveRooms(rooms);
    setLoading(false);
    if (section === 'paypal_payouts') {
      await loadPayPalPayouts();
    }
  }, [accessToken, section, loadPayPalPayouts]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePayPalPayoutAction = async (
    action: 'approve' | 'reject' | 'settle',
    payoutId: string
  ) => {
    setBusyId(payoutId);
    const res =
      action === 'approve'
        ? await approvePayPalAdminPayout(accessToken, { payoutRequestId: payoutId })
        : action === 'reject'
        ? await rejectPayPalAdminPayout(accessToken, {
            payoutRequestId: payoutId,
            reason: 'Rejected by GRSEI admin review',
          })
        : await settlePayPalMobilePayout(accessToken, {
            payoutRequestId: payoutId,
            reference: `MANUAL-${Date.now()}`,
          });
    setBusyId(null);
    if (res.ok) {
      showNotice('ok', `PayPal Sandbox payout ${action} completed.`);
      await loadPayPalPayouts();
    } else {
      showNotice('err', res.error || `PayPal payout ${action} failed.`);
    }
  };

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

  const handleEndLive = async (roomId: string) => {
    setBusyId(roomId);
    const ok = await endLiveRoom(accessToken, roomId);
    setBusyId(null);
    if (ok) {
      showNotice('ok', 'LIVE room ended.');
      await load();
    } else {
      showNotice('err', 'Could not end LIVE room.');
    }
  };

  const handleSaveAppControl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cms || !onSaveCms || !cms.talentUnbound) {
      showNotice('err', 'CMS is not loaded yet.');
      return;
    }
    setSavingConfig(true);
    try {
      const nextCms: CmsState = {
        ...cms,
        talentUnbound: {
          ...cms.talentUnbound,
          appControl: {
            appVersion: appVersion.trim() || '1.0.0',
            minVersion: minVersion.trim() || '1.0.0',
            announcement: announcement.trim(),
            maintenanceMode,
            regionLabel: regionLabel.trim() || 'Worldwide',
            paymentMethods: {
              mobileMoney: payMobileMoney,
              bankTransfer: payBank,
              paypal: payPaypal,
              card: payCard,
            },
            paymentNote: paymentNote.trim() || DEFAULT_APP_CONTROL.paymentNote,
          },
        },
      };
      await onSaveCms(nextCms);
      showNotice('ok', 'Talent Unbound APK remote control saved & live!');
    } finally {
      setSavingConfig(false);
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
          <p className="text-xs font-bold uppercase tracking-wider text-[#1A4A8A]">
            Talent Unbound Global APK Control
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#0A2A5E]">
            Verification, Monetization, Payments &amp; Live Control
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Changes saved here update the live Talent Unbound app &amp; APK immediately worldwide.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0A2A5E] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <BadgeCheck className="w-4 h-4 text-[#1A4A8A]" /> Pending Blue Ticks
          </p>
          <p className="text-2xl font-bold text-[#0A2A5E] tabular-nums mt-1">{pendingVer}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-[#27AE60]" /> Partner Apps
          </p>
          <p className="text-2xl font-bold text-[#0A2A5E] tabular-nums mt-1">{pendingMon}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-500" /> Coin Top-Ups
          </p>
          <p className="text-2xl font-bold text-[#0A2A5E] tabular-nums mt-1">{pendingCoins}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-rose-500" /> Live / <Music2 className="w-3.5 h-3.5 text-slate-400" /> Sounds
          </p>
          <p className="text-2xl font-bold text-[#0A2A5E] tabular-nums mt-1">
            {liveRooms.length} / {data?.soundsCount || 0}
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
            { id: 'paypal_payouts', label: `PayPal Payouts (${paypalPayouts.length})` },
            { id: 'live_now', label: `LIVE Now (${liveRooms.length})` },
            { id: 'ads', label: 'Sponsored Ads' },
            { id: 'app_control', label: 'App Control & Payments' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer ${
              section === t.id
                ? 'bg-[#0A2A5E] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
        {section === 'ads' ? (
          <AdminAdsManager accessToken={accessToken} showNotice={showNotice} />
        ) : section === 'paypal_payouts' ? (
          <div className="divide-y divide-slate-100">
            <div className="p-4 bg-amber-50 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>PayPal Sandbox Payout Queue:</strong> Reads <code>paypal-admin-payouts</code> live. 15% platform service fee applies; live payouts stay disabled until Sandbox settlement is verified.
              </span>
              <button
                type="button"
                onClick={() => void loadPayPalPayouts()}
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-200 font-semibold text-amber-900 cursor-pointer"
              >
                Reload Queue
              </button>
            </div>
            {paypalPayoutsLoading ? (
              <p className="p-8 text-center text-sm text-slate-500">Loading PayPal Sandbox payouts...</p>
            ) : paypalPayoutsError ? (
              <p className="p-8 text-center text-sm text-red-700">{paypalPayoutsError}</p>
            ) : paypalPayouts.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No PayPal Sandbox payout requests found.
              </p>
            ) : (
              paypalPayouts.map((row, idx) => {
                const pid = readRecordStringField(row, ['id', 'payout_request_id'], `pp-${idx}`);
                const status = readRecordStringField(row, ['status'], 'pending');
                const method = readRecordStringField(row, ['method', 'payout_method'], 'paypal');
                const dest = readRecordStringField(row, ['destination', 'paypal_email', 'account_ref'], '—');
                const gross = readWalletNumericField(row, ['gross_amount_usd', 'amount_usd', 'amount']);
                const fee = readWalletNumericField(row, ['platform_fee_usd', 'fee_usd']);
                const net = readWalletNumericField(row, ['net_amount_usd', 'payout_amount_usd']);
                return (
                  <div
                    key={pid}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[#0A2A5E] break-all">{pid}</span>
                        <span className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-slate-100 text-slate-700 capitalize">
                          {status}
                        </span>
                        <span className="text-xs text-slate-500 uppercase">{method}</span>
                      </div>
                      <p className="text-xs text-slate-600 tabular-nums">
                        Gross: <strong>{gross !== null ? `$${gross.toFixed(2)}` : '—'}</strong> · Fee (15%):{' '}
                        <strong>{fee !== null ? `$${fee.toFixed(2)}` : '—'}</strong> · Net:{' '}
                        <strong>{net !== null ? `$${net.toFixed(2)}` : '—'}</strong>
                      </p>
                      <p className="text-xs text-slate-500 break-all">Destination: {dest}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === pid}
                        onClick={() => void handlePayPalPayoutAction('approve', pid)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === pid}
                        onClick={() => void handlePayPalPayoutAction('settle', pid)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1A4A8A] hover:bg-[#0A2A5E] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        Settle Mobile
                      </button>
                      <button
                        type="button"
                        disabled={busyId === pid}
                        onClick={() => void handlePayPalPayoutAction('reject', pid)}
                        className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : section === 'app_control' ? (
          <form onSubmit={handleSaveAppControl} className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0A2A5E] mb-1.5 flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5" /> Current APK Version
                </label>
                <input
                  type="text"
                  value={appVersion}
                  onChange={(e) => setAppVersion(e.target.value)}
                  placeholder="1.0.0"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2A5E] mb-1.5">
                  Min Required Version
                </label>
                <input
                  type="text"
                  value={minVersion}
                  onChange={(e) => setMinVersion(e.target.value)}
                  placeholder="1.0.0"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2A5E] mb-1.5 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Reach / Region
                </label>
                <input
                  type="text"
                  value={regionLabel}
                  onChange={(e) => setRegionLabel(e.target.value)}
                  placeholder="Worldwide"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-[#0A2A5E]">
                Global In-App Announcement Banner (shown inside APK Home)
              </label>
              <input
                type="text"
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="e.g., Talent Unbound Global Challenge is LIVE! Join now."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
              />
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="w-4 h-4 accent-[#0A2A5E]"
                />
                <span>Enable Maintenance Notice inside Talent Unbound App</span>
              </label>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1A4A8A] flex items-center gap-1.5">
                <CreditCard className="w-4 h-4" /> Enabled Worldwide Payment Methods
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(
                  [
                    ['Mobile Money (M-Pesa / Lumicash / EcoCash / MTN)', payMobileMoney, setPayMobileMoney],
                    ['International Bank (SWIFT / IBAN)', payBank, setPayBank],
                    ['PayPal Global', payPaypal, setPayPaypal],
                    ['Card (Visa / Mastercard)', payCard, setPayCard],
                  ] as const
                ).map(([label, checked, setter]) => (
                  <label
                    key={label}
                    className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs font-semibold cursor-pointer ${
                      checked
                        ? 'bg-emerald-50 border-emerald-200 text-[#0A2A5E]'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setter(e.target.checked)}
                      className="mt-0.5 accent-[#27AE60]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2A5E] mb-1.5">
                  Payment Instructions Shown in App Wallet
                </label>
                <textarea
                  rows={2}
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0A2A5E] hover:bg-[#1A4A8A] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingConfig ? 'Saving Live...' : 'Save & Push to APK Live'}</span>
            </button>
          </form>
        ) : loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading data...</p>
        ) : section === 'live_now' ? (
          !liveRooms.length ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No active LIVE rooms right now.
            </p>
          ) : (
            liveRooms.map((room) => (
              <div
                key={room.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 text-rose-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                      LIVE
                    </span>
                    <span className="font-semibold text-[#0A2A5E]">{room.title}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Host: <strong>{room.hostName}</strong> · {room.category} ·{' '}
                    {room.viewersCount || 0} viewers
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === room.id}
                  onClick={() => void handleEndLive(room.id)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  End LIVE
                </button>
              </div>
            ))
          )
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
                    <span className="font-semibold text-[#0A2A5E]">{req.creatorName}</span>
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
                      className="text-xs text-[#1A4A8A] hover:underline break-all"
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
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg cursor-pointer disabled:opacity-50"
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
                    <span className="font-semibold text-[#0A2A5E]">{req.creatorName}</span>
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
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg cursor-pointer disabled:opacity-50"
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
                  <span className="font-semibold text-[#0A2A5E]">{req.creatorName}</span>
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
                <p className="text-sm text-[#0A2A5E] tabular-nums">
                  <strong>{req.coins.toLocaleString()} coins</strong> · ${req.priceUsd} USD
                </p>
                <p className="text-xs text-slate-500">Ref: {req.reference}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === req.id || req.status === 'approved'}
                  onClick={() => void handleReview('coins', req.id, 'approved')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-lg cursor-pointer disabled:opacity-50"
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
