import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  Mail,
  Megaphone,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  createAdminAd,
  deleteAdminAd,
  deleteAdminAdRequest,
  fetchAdminAds,
  updateAdminAdRequestStatus,
  updateAdminAdStatus,
} from '../lib/talentSupabase';
import type { TalentAdRequest, TalentSponsoredAd } from '../types';

interface AdminAdsManagerProps {
  accessToken: string;
  showNotice: (type: 'ok' | 'err', text: string) => void;
}

export function AdminAdsManager({ accessToken, showNotice }: AdminAdsManagerProps) {
  const [ads, setAds] = useState<TalentSponsoredAd[]>([]);
  const [requests, setRequests] = useState<TalentAdRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  // Create form state
  const [companyName, setCompanyName] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [adType, setAdType] = useState('Sponsored Video Ads');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Learn More');
  const [ctaUrl, setCtaUrl] = useState('');
  const [targetRegion, setTargetRegion] = useState('Worldwide');
  const [budgetUsd, setBudgetUsd] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetchAdminAds(accessToken);
    setAds(res.ads);
    setRequests(res.requests);
    setLoading(false);
  }, [accessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !title.trim() || !mediaUrl.trim() || !ctaUrl.trim()) {
      showNotice('err', 'Company, headline, media URL, and link URL are required.');
      return;
    }
    setCreating(true);
    const res = await createAdminAd(accessToken, {
      companyName: companyName.trim(),
      title: title.trim(),
      caption: caption.trim(),
      adType,
      mediaType,
      mediaUrl: mediaUrl.trim(),
      ctaLabel: ctaLabel.trim() || 'Learn More',
      ctaUrl: ctaUrl.trim(),
      targetRegion: targetRegion.trim() || 'Worldwide',
      budgetUsd: budgetUsd ? Number(budgetUsd) : undefined,
      status: 'active',
    });
    setCreating(false);
    if (res.ok) {
      showNotice('ok', 'Sponsored Ad created and LIVE in Talent Unbound feed!');
      setCompanyName('');
      setTitle('');
      setCaption('');
      setMediaUrl('');
      setCtaUrl('');
      setBudgetUsd('');
      await load();
    } else {
      showNotice('err', res.error || 'Could not create Sponsored Ad.');
    }
  };

  const prefillFromRequest = (req: TalentAdRequest) => {
    setCompanyName(req.companyName);
    setTitle(`${req.companyName} · ${req.adType}`);
    setCaption(req.notes.slice(0, 220));
    setAdType(req.adType);
    setBudgetUsd(req.budgetUsd || '');
    showNotice('ok', `Prefilled ad form from ${req.companyName}. Add media & link URL, then publish.`);
  };

  return (
    <div className="p-5 sm:p-6 space-y-8">
      {/* Create New Sponsored Ad Form */}
      <form onSubmit={handleCreate} className="space-y-4 border-b border-slate-200 pb-7">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1A4A8A] flex items-center gap-1.5">
              <Megaphone className="w-4 h-4" /> Create Sponsored Ad (TikTok-Style Feed Ad)
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Active ads appear directly inside the Talent Unbound Home feed marked &ldquo;Sponsored&rdquo;.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0A2A5E] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company / Sponsor Name *"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          />
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ad Headline *"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          />
          <select
            value={adType}
            onChange={(e) => setAdType(e.target.value)}
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          >
            <option>Sponsored Video Ads</option>
            <option>Branded Challenges</option>
            <option>Brand Promotions</option>
            <option>Creator Partnerships</option>
          </select>
        </div>

        <textarea
          rows={2}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Short promotional caption shown in the feed..."
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
        />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as 'image' | 'video')}
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          >
            <option value="image">Image Creative</option>
            <option value="video">Video Creative (MP4)</option>
          </select>
          <input
            type="url"
            required
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="Media URL (https://... or /path) *"
            className="md:col-span-2 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          />
          <input
            type="text"
            value={targetRegion}
            onChange={(e) => setTargetRegion(e.target.value)}
            placeholder="Target Region (Worldwide)"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Button Label (Learn More)"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          />
          <input
            type="url"
            required
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="Destination Link (https://...) *"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          />
          <input
            type="number"
            min="0"
            value={budgetUsd}
            onChange={(e) => setBudgetUsd(e.target.value)}
            placeholder="Campaign Budget USD (optional)"
            className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0A2A5E] hover:bg-[#1A4A8A] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{creating ? 'Publishing...' : 'Publish Sponsored Ad Live'}</span>
        </button>
      </form>

      {/* Active & Paused Sponsored Ads */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#0A2A5E]">
          Live &amp; Saved Sponsored Ads ({ads.length})
        </h3>
        {ads.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No Sponsored Ads created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ads.map((ad) => (
              <div
                key={ad.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${
                          ad.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {ad.status}
                      </span>
                      <span className="text-xs font-bold text-[#1A4A8A]">{ad.companyName}</span>
                    </div>
                    <p className="font-bold text-sm text-[#0A2A5E] mt-1 truncate">{ad.title}</p>
                    <p className="text-xs text-slate-600 line-clamp-2">{ad.caption}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 pt-1 border-t border-slate-200">
                  <span className="inline-flex items-center gap-3 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> {ad.impressions}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MousePointerClick className="w-3.5 h-3.5" /> {ad.clicks}
                    </span>
                    <span>{ad.targetRegion}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const next = ad.status === 'active' ? 'paused' : 'active';
                        if (await updateAdminAdStatus(accessToken, ad.id, next)) {
                          showNotice('ok', `Ad ${next}.`);
                          await load();
                        }
                      }}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-[#0A2A5E] hover:bg-slate-100 cursor-pointer"
                      title={ad.status === 'active' ? 'Pause Ad' : 'Activate Ad'}
                    >
                      {ad.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <a
                      href={ad.ctaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-[#1A4A8A] hover:bg-slate-100"
                      title="Open Destination Link"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        if (await deleteAdminAd(accessToken, ad.id)) {
                          showNotice('ok', 'Ad deleted.');
                          await load();
                        }
                      }}
                      className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                      title="Delete Ad"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming Company Ad Requests */}
      <div className="space-y-3 pt-4 border-t border-slate-200">
        <h3 className="text-sm font-bold text-[#0A2A5E]">
          Company Advertising Requests ({requests.length})
        </h3>
        {requests.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No company ad requests yet. When brands submit the Advertise form in the app, they appear here and alert your GRSEI email.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {requests.map((r) => (
              <div
                key={r.id}
                className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-[#0A2A5E]">{r.companyName}</span>
                    <span className="text-xs text-slate-500">· {r.name}</span>
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-amber-100 text-amber-800">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {r.adType}
                    {r.budgetUsd ? ` · Budget: $${r.budgetUsd}` : ''}
                  </p>
                  <p className="text-xs text-slate-500">{r.notes}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => prefillFromRequest(r)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0A2A5E] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Create Ad
                  </button>
                  <a
                    href={`mailto:${r.email}?subject=${encodeURIComponent(`Talent Unbound Sponsorship — ${r.companyName}`)}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-[#0A2A5E] text-[11px] font-semibold"
                  >
                    <Mail className="w-3 h-3" /> Email
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await updateAdminAdRequestStatus(accessToken, r.id, 'contacted')) {
                        showNotice('ok', 'Marked as contacted.');
                        await load();
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> Contacted
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await deleteAdminAdRequest(accessToken, r.id)) {
                        showNotice('ok', 'Request removed.');
                        await load();
                      }
                    }}
                    className="p-1.5 rounded-lg bg-red-50 text-red-700 cursor-pointer"
                    aria-label="Delete request"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
