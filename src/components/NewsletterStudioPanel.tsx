import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  Image as ImageIcon,
  Mail,
  Monitor,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import type {
  FormSubmission,
  GrseiMedia,
  NewsletterCampaign,
  NewsletterDonationDestination,
  NewsletterProgramDonationChoice,
  NewsletterProgramSection,
} from '../types';
import {
  APPROVED_DONATION_PROJECTS,
  GRSEI_WEBSITE_BASE,
  NEWSLETTER_PROGRAM_CATALOG,
  NEWSLETTER_TOPIC_PRESETS,
  createBlankProgramSection,
  getProgramDef,
  renderGrseiNewsletterEmail,
} from '../lib/newsletterTemplate';
import {
  AUTHORIZED_ADMIN_EMAIL,
  fetchNewsletterCampaignsFromSupabase,
  getMediaPublicUrl,
  normalizeMediaType,
  saveNewsletterCampaignsToSupabase,
} from '../lib/supabase';

interface NewsletterStudioPanelProps {
  session: Session;
  submissions: FormSubmission[];
  adminMedia: GrseiMedia[];
  emailRelayStatus: {
    configured: boolean;
    channel: 'smtp' | 'resend' | 'none';
    recipients: string[];
  } | null;
  onRefreshSubmissions: (accessToken: string) => Promise<void>;
  showNotice: (type: 'ok' | 'err', text: string) => void;
}

type StudioSubTab = 'compose' | 'subscribers' | 'history';

const OFFICIAL_GALLERY_FALLBACK_PHOTOS: Array<{ label: string; url: string }> = [
  {
    label: 'GRSEI Community Football Session',
    url: `${GRSEI_WEBSITE_BASE}/assets/aistudio/FB_IMG_1791931508967%20(1).jpg`,
  },
  {
    label: 'GRSEI Packaged Football Jerseys',
    url: `${GRSEI_WEBSITE_BASE}/assets/aistudio/Maillots%20de%20sport%20emball%C3%A9s%20sous%20les%20projecteurs.png`,
  },
  {
    label: 'Women Tailoring & Livelihoods',
    url: `${GRSEI_WEBSITE_BASE}/assets/aistudio/Screenshot%202026-12-03%20022440.jpg`,
  },
  {
    label: 'Children Learning & Community Play',
    url: `${GRSEI_WEBSITE_BASE}/assets/aistudio/Screenshot%202026-12-03%20022630.jpg`,
  },
  {
    label: 'Youth Unity & Peace Workshop',
    url: `${GRSEI_WEBSITE_BASE}/assets/aistudio/Jeunes%20unis%20par%20le%20sport%20et%20la%20paix.png`,
  },
  {
    label: 'Humanitarian Cup & Support Distribution',
    url: `${GRSEI_WEBSITE_BASE}/assets/aistudio/Distribution%20de%20gobelets%20dans%20une%20salle%20communautaire.png`,
  },
];

function createNewEmptyDraft(): NewsletterCampaign {
  const nowIso = new Date().toISOString();
  const monthLabel = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  return {
    id: `nl-${Date.now()}`,
    issueLabel: `GRSEI Community Update · ${monthLabel}`,
    title: '',
    subject: '',
    topicFocus: '',
    welcomeMessage: '',
    heroImageUrl: '',
    selectedProgramIds: ['football-for-hope'],
    programSections: [createBlankProgramSection('football-for-hope')],
    mainCtaLabel: 'Visit GRSEI Website',
    mainCtaUrl: `${GRSEI_WEBSITE_BASE}/programmes`,
    donationDestination: 'hope-through-sports',
    status: 'draft',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function escapeCsvCell(raw: string | undefined | null): string {
  const str = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function NewsletterStudioPanel({
  session,
  submissions,
  adminMedia,
  emailRelayStatus,
  onRefreshSubmissions,
  showNotice,
}: NewsletterStudioPanelProps) {
  const [subTab, setSubTab] = useState<StudioSubTab>('compose');

  // Campaign Archive & Draft state
  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [draft, setDraft] = useState<NewsletterCampaign>(() => createNewEmptyDraft());
  const [savingDraft, setSavingDraft] = useState(false);

  // Preview & Send state
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [sendingTest, setSendingTest] = useState(false);
  const [showSendConfirmModal, setShowSendConfirmModal] = useState(false);
  const [sendPreviewConfirmed, setSendPreviewConfirmed] = useState(false);
  const [senderEmail, setSenderEmail] = useState<
    'noreply@grseirefugeesports.org' | 'info@grseirefugeesports.org' | 'contact@grseirefugeesports.org'
  >('noreply@grseirefugeesports.org');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  // Photo picker modal state
  const [photoPickerTarget, setPhotoPickerTarget] = useState<
    { kind: 'hero' } | { kind: 'program'; programId: string } | null
  >(null);

  // Subscribers management state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'unsubscribed'>('all');
  const [dateRangePreset, setDateRangePreset] = useState<'all' | '7d' | '30d' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Subscriber import state
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);

  // Subscriber delete confirmations
  const [deletingSingleId, setDeletingSingleId] = useState<string | null>(null);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deleteAllAck, setDeleteAllAck] = useState(false);
  const [deleteAllConfirmInput, setDeleteAllConfirmInput] = useState('');
  const [deletingAll, setDeletingAll] = useState(false);

  // Load saved drafts & sent history
  const loadCampaignArchive = useCallback(async () => {
    setCampaignsLoading(true);
    try {
      const res = await fetch('/api/admin/newsletter/campaigns', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (Array.isArray(data.campaigns)) {
          setCampaigns(data.campaigns as NewsletterCampaign[]);
          setCampaignsLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to Supabase media storage on Cloudflare Workers
    }

    const supaCampaigns = await fetchNewsletterCampaignsFromSupabase();
    setCampaigns(supaCampaigns);
    setCampaignsLoading(false);
  }, [session.access_token]);

  useEffect(() => {
    void loadCampaignArchive();
  }, [loadCampaignArchive]);

  const persistCampaignList = async (nextList: NewsletterCampaign[]): Promise<boolean> => {
    let savedNode = false;
    try {
      const res = await fetch('/api/admin/newsletter/campaigns', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ campaigns: nextList }),
      });
      if (res.ok) {
        savedNode = true;
      }
    } catch {
      // Continue to Supabase sync
    }

    const supaRes = await saveNewsletterCampaignsToSupabase(nextList);
    if (savedNode || supaRes.ok) {
      setCampaigns(nextList);
      return true;
    }
    showNotice('err', supaRes.error || 'Could not save newsletter archive.');
    return false;
  };

  // Subscribers computed stats
  const newsletterSubscribers = useMemo(
    () => submissions.filter((s) => s.type === 'newsletter'),
    [submissions]
  );

  const subscriberStats = useMemo(() => {
    const active = newsletterSubscribers.filter(
      (s) => s.subscriptionStatus !== 'unsubscribed' && s.organizationType !== 'unsubscribed'
    );
    const unsubscribed = newsletterSubscribers.filter(
      (s) => s.subscriptionStatus === 'unsubscribed' || s.organizationType === 'unsubscribed'
    );
    return {
      total: newsletterSubscribers.length,
      activeCount: active.length,
      unsubscribedCount: unsubscribed.length,
      activeList: active,
    };
  }, [newsletterSubscribers]);

  const filteredSubscribers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    return newsletterSubscribers.filter((sub) => {
      const isUnsub =
        sub.subscriptionStatus === 'unsubscribed' || sub.organizationType === 'unsubscribed';
      if (statusFilter === 'active' && isUnsub) return false;
      if (statusFilter === 'unsubscribed' && !isUnsub) return false;

      if (q) {
        const hay = `${sub.name} ${sub.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (dateRangePreset !== 'all') {
        const createdMs = new Date(sub.createdAt).getTime();
        if (!Number.isNaN(createdMs)) {
          if (dateRangePreset === '7d' && now - createdMs > 7 * 86_400_000) return false;
          if (dateRangePreset === '30d' && now - createdMs > 30 * 86_400_000) return false;
          if (dateRangePreset === 'custom') {
            if (customStartDate) {
              const startMs = new Date(`${customStartDate}T00:00:00`).getTime();
              if (!Number.isNaN(startMs) && createdMs < startMs) return false;
            }
            if (customEndDate) {
              const endMs = new Date(`${customEndDate}T23:59:59`).getTime();
              if (!Number.isNaN(endMs) && createdMs > endMs) return false;
            }
          }
        }
      }
      return true;
    });
  }, [
    newsletterSubscribers,
    searchQuery,
    statusFilter,
    dateRangePreset,
    customStartDate,
    customEndDate,
  ]);

  // Available gallery photos for visual picker
  const availablePhotoOptions = useMemo(() => {
    const uploaded = adminMedia
      .filter((item) => normalizeMediaType(item) === 'photo' && item.file_path)
      .map((item) => ({
        label: item.title || 'Gallery Photo',
        url: getMediaPublicUrl(item.file_path) || '',
      }))
      .filter((item) => Boolean(item.url));
    return [...uploaded, ...OFFICIAL_GALLERY_FALLBACK_PHOTOS];
  }, [adminMedia]);

  // Live rendered HTML preview
  const renderedPreview = useMemo(
    () =>
      renderGrseiNewsletterEmail(draft, {
        unsubscribeUrl: `${GRSEI_WEBSITE_BASE}/unsubscribe`,
        previewMode: true,
      }),
    [draft]
  );

  // Program selection & editing helpers
  const toggleProgramSelection = (programId: string) => {
    const exists = draft.selectedProgramIds.includes(programId);
    if (exists) {
      setDraft({
        ...draft,
        selectedProgramIds: draft.selectedProgramIds.filter((id) => id !== programId),
        programSections: draft.programSections.filter((s) => s.programId !== programId),
        updatedAt: new Date().toISOString(),
      });
    } else {
      const nextSections = [...draft.programSections];
      if (!nextSections.some((s) => s.programId === programId)) {
        nextSections.push(createBlankProgramSection(programId));
      }
      setDraft({
        ...draft,
        selectedProgramIds: [...draft.selectedProgramIds, programId],
        programSections: nextSections,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const updateProgramSection = (
    programId: string,
    patch: Partial<NewsletterProgramSection>
  ) => {
    setDraft({
      ...draft,
      programSections: draft.programSections.map((sec) =>
        sec.programId === programId ? { ...sec, ...patch } : sec
      ),
      updatedAt: new Date().toISOString(),
    });
  };

  const applyTopicPreset = (presetId: string) => {
    const preset = NEWSLETTER_TOPIC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const alreadySelected = draft.selectedProgramIds.includes(preset.programId);
    const nextIds = alreadySelected
      ? draft.selectedProgramIds
      : [...draft.selectedProgramIds, preset.programId];
    const nextSections = alreadySelected
      ? draft.programSections
      : [...draft.programSections, createBlankProgramSection(preset.programId)];

    setDraft({
      ...draft,
      topicFocus: preset.topicFocus,
      selectedProgramIds: nextIds,
      programSections: nextSections,
      donationDestination: preset.suggestedDonationDestination,
      updatedAt: new Date().toISOString(),
    });
    showNotice('ok', `Topic preset "${preset.label}" applied.`);
  };

  const handleSaveDraft = async () => {
    const nowIso = new Date().toISOString();
    const record: NewsletterCampaign = {
      ...draft,
      title: draft.title.trim() || draft.subject.trim() || 'Untitled GRSEI Newsletter Draft',
      subject: draft.subject.trim() || draft.title.trim() || 'GRSEI Community Update',
      status: 'draft',
      updatedAt: nowIso,
    };

    setSavingDraft(true);
    const existingIdx = campaigns.findIndex((c) => c.id === record.id && c.status === 'draft');
    const nextList =
      existingIdx >= 0
        ? campaigns.map((c, i) => (i === existingIdx ? record : c))
        : [record, ...campaigns];

    const ok = await persistCampaignList(nextList);
    setSavingDraft(false);
    if (ok) {
      setDraft(record);
      showNotice('ok', 'Newsletter draft saved.');
    }
  };

  const handleSendTestEmail = async () => {
    if (!draft.subject.trim() && !draft.title.trim()) {
      showNotice('err', 'Please add a newsletter title or email subject before sending a test.');
      return;
    }

    setSendingTest(true);
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          testSend: true,
          senderEmail,
          campaign: {
            ...draft,
            title: draft.title.trim() || draft.subject.trim(),
            subject: draft.subject.trim() || draft.title.trim(),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showNotice('err', data.error || 'Could not send test email.');
      } else {
        showNotice(
          'ok',
          `Test email sent to administrator (${data.recipient || AUTHORIZED_ADMIN_EMAIL}). Please check your inbox before broadcasting.`
        );
      }
    } catch {
      showNotice('err', 'Network error while sending test email.');
    } finally {
      setSendingTest(false);
    }
  };

  const handleOpenSendModal = () => {
    if (!draft.subject.trim() && !draft.title.trim()) {
      showNotice('err', 'Please provide a newsletter title and email subject first.');
      return;
    }
    const hasBody =
      Boolean(draft.welcomeMessage.trim()) ||
      draft.programSections.some(
        (s) =>
          s.headline.trim() ||
          s.featuredStory.trim() ||
          s.programUpdate.trim() ||
          s.communityStory.trim() ||
          s.achievements.trim() ||
          s.upcomingActivities.trim()
      );
    if (!hasBody) {
      showNotice(
        'err',
        'Please write a welcome message or fill at least one programme update before sending.'
      );
      return;
    }
    if (subscriberStats.activeCount === 0) {
      showNotice('err', 'There are currently 0 active subscribers to send to.');
      return;
    }
    setSendPreviewConfirmed(false);
    setShowSendConfirmModal(true);
  };

  const handleConfirmSendNewsletter = async () => {
    if (!sendPreviewConfirmed) return;
    setSendingBroadcast(true);

    const cleanCampaign: NewsletterCampaign = {
      ...draft,
      title: draft.title.trim() || draft.subject.trim(),
      subject: draft.subject.trim() || draft.title.trim(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          confirmed: true,
          testSend: false,
          senderEmail,
          campaign: cleanCampaign,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showNotice('err', data.error || 'Failed to send newsletter broadcast.');
        return;
      }

      const sentAt = new Date().toISOString();
      const archivedRecord: NewsletterCampaign = {
        ...cleanCampaign,
        id: cleanCampaign.status === 'sent' ? `nl-${Date.now()}` : cleanCampaign.id,
        status: 'sent',
        sentAt,
        updatedAt: sentAt,
        sentCount: typeof data.sentCount === 'number' ? data.sentCount : 0,
        failedBatches: typeof data.failedBatches === 'number' ? data.failedBatches : 0,
        sendMethod: typeof data.sendMethod === 'string' ? data.sendMethod : 'resend-batch',
      };

      const existingIdx = campaigns.findIndex((c) => c.id === archivedRecord.id);
      const nextList =
        existingIdx >= 0
          ? campaigns.map((c, i) => (i === existingIdx ? archivedRecord : c))
          : [archivedRecord, ...campaigns];
      await persistCampaignList(nextList);

      setShowSendConfirmModal(false);
      setSendPreviewConfirmed(false);
      showNotice(
        'ok',
        `Newsletter delivered to ${data.sentCount || 0} active subscriber(s)${
          data.skippedUnsubscribed > 0
            ? ` (${data.skippedUnsubscribed} unsubscribed excluded)`
            : ''
        }${
          data.failedBatches > 0 ? ` · ${data.failedBatches} batch(es) reported errors` : ''
        }.`
      );
      setDraft(createNewEmptyDraft());
    } catch {
      showNotice('err', 'Network error sending newsletter broadcast.');
    } finally {
      setSendingBroadcast(false);
    }
  };

  // Subscriber Import & Management Handlers
  const handleImportSubscribers = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawLines = importText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const parsed: Array<{ email: string; name?: string }> = [];
    for (const entry of rawLines) {
      const bracketMatch = entry.match(/^(.*?)<([^<>@\s]+@[^<>@\s]+\.[^<>@\s]+)>$/);
      if (bracketMatch) {
        parsed.push({
          name: bracketMatch[1].replace(/["']/g, '').trim(),
          email: bracketMatch[2].trim().toLowerCase(),
        });
      } else {
        const tokens = entry.split(/\s+/);
        for (const tok of tokens) {
          const clean = tok.replace(/^[<"']+|[>"',;]+$/g, '').trim().toLowerCase();
          if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
            parsed.push({ email: clean });
          }
        }
      }
    }

    if (parsed.length === 0) {
      showNotice('err', 'Please paste at least one valid email address to add.');
      return;
    }
    if (parsed.length > 500) {
      showNotice('err', 'Please import up to 500 email addresses per batch.');
      return;
    }

    setImporting(true);
    try {
      const res = await fetch('/api/admin/newsletter/subscribers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ subscribers: parsed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showNotice('err', data.error || 'Could not add subscribers.');
      } else {
        await onRefreshSubmissions(session.access_token);
        setImportText('');
        setShowImportPanel(false);
        const notes: string[] = [`Added ${data.addedCount || 0} subscriber(s)`];
        if (data.skippedDuplicates > 0) notes.push(`${data.skippedDuplicates} duplicates skipped`);
        if (data.skippedUnsubscribed > 0)
          notes.push(`${data.skippedUnsubscribed} unsubscribed respected & excluded`);
        showNotice('ok', `${notes.join(' · ')}.`);
      }
    } catch {
      showNotice('err', 'Network error while importing subscribers.');
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteSingleSubscriber = async (sub: FormSubmission) => {
    setDeletingSingleId(sub.id);
    try {
      const res = await fetch(`/api/admin/submissions/${encodeURIComponent(sub.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(sub.id);
          return next;
        });
        await onRefreshSubmissions(session.access_token);
        showNotice('ok', `Removed ${sub.email} from newsletter subscribers.`);
      } else {
        const data = await res.json().catch(() => ({}));
        showNotice('err', data.error || 'Could not delete subscriber.');
      }
    } catch {
      showNotice('err', 'Network error deleting subscriber.');
    } finally {
      setDeletingSingleId(null);
    }
  };

  const handleBulkDeleteSubscribers = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    setBulkDeleting(true);
    try {
      const res = await fetch('/api/admin/newsletter/subscribers/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSelectedIds(new Set());
        setShowBulkDeleteModal(false);
        await onRefreshSubmissions(session.access_token);
        showNotice('ok', `Deleted ${data.deletedCount ?? ids.length} selected subscriber(s).`);
      } else {
        showNotice('err', data.error || 'Bulk delete failed.');
      }
    } catch {
      showNotice('err', 'Network error during bulk delete.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleDeleteAllSubscribers = async () => {
    if (deleteAllConfirmInput !== 'DELETE ALL' || !deleteAllAck) return;
    setDeletingAll(true);
    try {
      const res = await fetch('/api/admin/newsletter/subscribers/delete-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ confirmText: 'DELETE ALL' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSelectedIds(new Set());
        setShowDeleteAllModal(false);
        setDeleteAllConfirmInput('');
        setDeleteAllAck(false);
        await onRefreshSubmissions(session.access_token);
        showNotice(
          'ok',
          `Deleted all ${data.deletedCount ?? 0} newsletter subscribers. Contact & Partnership messages were preserved.`
        );
      } else {
        showNotice('err', data.error || 'Failed to delete all subscribers.');
      }
    } catch {
      showNotice('err', 'Network error deleting all subscribers.');
    } finally {
      setDeletingAll(false);
    }
  };

  const handleExportSubscribersCsv = () => {
    const rows = [
      ['ID', 'Name', 'Email', 'Status', 'Subscribed At', 'Unsubscribed At', 'Source'],
      ...filteredSubscribers.map((sub) => {
        const isUnsub =
          sub.subscriptionStatus === 'unsubscribed' || sub.organizationType === 'unsubscribed';
        return [
          escapeCsvCell(sub.id),
          escapeCsvCell(sub.name),
          escapeCsvCell(sub.email),
          escapeCsvCell(isUnsub ? 'unsubscribed' : 'active'),
          escapeCsvCell(sub.createdAt),
          escapeCsvCell(sub.unsubscribedAt || ''),
          escapeCsvCell(sub.emailChannel || 'website'),
        ];
      }),
    ];

    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `grsei-newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showNotice('ok', `Exported ${filteredSubscribers.length} subscriber record(s) to CSV.`);
  };

  const toggleSelectFiltered = () => {
    const filteredIds = filteredSubscribers.map((s) => s.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedIds.has(id));
    if (allSelected) {
      const next = new Set(selectedIds);
      filteredIds.forEach((id) => next.delete(id));
      setSelectedIds(next);
    } else {
      const next = new Set(selectedIds);
      filteredIds.forEach((id) => next.add(id));
      setSelectedIds(next);
    }
  };

  const handleEditOrDuplicateCampaign = (item: NewsletterCampaign, duplicate: boolean) => {
    const nowIso = new Date().toISOString();
    setDraft({
      ...item,
      id: duplicate ? `nl-${Date.now()}` : item.id,
      title: duplicate ? `${item.title} (Copy)` : item.title,
      status: 'draft',
      sentAt: undefined,
      sentCount: undefined,
      failedBatches: undefined,
      sendMethod: undefined,
      createdAt: duplicate ? nowIso : item.createdAt,
      updatedAt: nowIso,
    });
    setSubTab('compose');
    showNotice('ok', duplicate ? 'Duplicated into a new draft.' : 'Loaded campaign into editor.');
  };

  const handleDeleteArchiveItem = async (id: string) => {
    const next = campaigns.filter((c) => c.id !== id);
    const ok = await persistCampaignList(next);
    if (ok) {
      showNotice('ok', 'Removed campaign from newsletter archive.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Overview KPI Strip */}
      <div className="grsei-card-3d rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#E67E22]">
              GRSEI Branded Communications
            </p>
            <h2 className="font-serif text-2xl font-semibold text-white">
              Newsletter Studio &amp; Subscriber Management
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Compose mobile-responsive GRSEI newsletters across all 9 community programmes with verified GlobalGiving buttons, live desktop &amp; mobile preview, one-click unsubscribe compliance, and privacy-first subscriber controls.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void onRefreshSubmissions(session.access_token);
              void loadCampaignArchive();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh Data</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-[#071122] border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Total Subscribers</span>
              <Users className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold text-white mt-1 tabular-nums">
              {subscriberStats.total}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#071122] border border-emerald-500/25">
            <div className="flex items-center justify-between text-emerald-300 text-xs">
              <span>Active Recipients</span>
              <UserCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold text-emerald-400 mt-1 tabular-nums">
              {subscriberStats.activeCount}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#071122] border border-amber-500/25">
            <div className="flex items-center justify-between text-amber-300 text-xs">
              <span>Unsubscribed (Suppressed)</span>
              <UserMinus className="w-4 h-4 text-amber-400" aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold text-amber-300 mt-1 tabular-nums">
              {subscriberStats.unsubscribedCount}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#071122] border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Drafts &amp; Archive</span>
              <Archive className="w-4 h-4 text-[#E67E22]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold text-white mt-1 tabular-nums">
              {campaigns.length}
            </p>
          </div>
        </div>

        {emailRelayStatus && !emailRelayStatus.configured && (
          <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-500/35 text-xs text-amber-200">
            Email relay secret (<code className="font-mono">RESEND_API_KEY</code> or SMTP) is not active in this runtime. You can draft, preview, and manage subscribers now; configure your email secret to deliver live emails.
          </div>
        )}

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setSubTab('compose')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              subTab === 'compose'
                ? 'bg-[#1A4A8A] text-white'
                : 'bg-[#071122] text-slate-300 border border-white/10 hover:text-white'
            }`}
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>Compose &amp; Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('subscribers')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              subTab === 'subscribers'
                ? 'bg-[#1A4A8A] text-white'
                : 'bg-[#071122] text-slate-300 border border-white/10 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Subscribers ({subscriberStats.total})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              subTab === 'history'
                ? 'bg-[#1A4A8A] text-white'
                : 'bg-[#071122] text-slate-300 border border-white/10 hover:text-white'
            }`}
          >
            <Archive className="w-4 h-4" aria-hidden="true" />
            <span>Drafts &amp; History ({campaigns.length})</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: COMPOSE & LIVE PREVIEW */}
      {subTab === 'compose' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Newsletter Builder */}
          <div className="xl:col-span-6 space-y-6">
            {/* Topic Presets & Header Metadata */}
            <div className="grsei-card-3d rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-serif text-lg font-semibold text-white">
                  1. Newsletter Header &amp; Topic Focus
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(createNewEmptyDraft());
                    showNotice('ok', 'Started a clean blank newsletter draft.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#071122] border border-white/15 rounded-lg hover:bg-white/10"
                >
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Blank Draft</span>
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#E67E22]" aria-hidden="true" />
                  <span>Quick Topic Presets (optional):</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {NEWSLETTER_TOPIC_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyTopicPreset(preset.id)}
                      className="px-2.5 py-1 text-[11px] font-medium text-sky-200 bg-[#071122] border border-white/15 rounded-md hover:border-[#38BDF8] hover:text-white transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Newsletter Title *
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g. Good News from Giharo"
                    className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Email Subject Line *
                  </label>
                  <input
                    type="text"
                    value={draft.subject}
                    onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                    placeholder="e.g. GRSEI Update: Youth Sports & Creative Growth"
                    className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Issue Label / Date
                  </label>
                  <input
                    type="text"
                    value={draft.issueLabel}
                    onChange={(e) => setDraft({ ...draft, issueLabel: e.target.value })}
                    placeholder="e.g. Issue #12 · December 2026"
                    className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Newsletter Subtitle / Topic Focus
                  </label>
                  <input
                    type="text"
                    value={draft.topicFocus}
                    onChange={(e) => setDraft({ ...draft, topicFocus: e.target.value })}
                    placeholder="Optional subtitle shown under banner title"
                    className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-300">
                    Hero Banner Photo URL (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() => setPhotoPickerTarget({ kind: 'hero' })}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#38BDF8] hover:underline"
                  >
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Choose from GRSEI Photos</span>
                  </button>
                </div>
                <input
                  type="url"
                  value={draft.heroImageUrl}
                  onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
                  placeholder="https://www.grseirefugeesports.org/..."
                  className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  Short Introduction / Welcome Message
                </label>
                <textarea
                  rows={3}
                  value={draft.welcomeMessage}
                  onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
                  placeholder="Write your real welcome greeting to supporters and community partners..."
                  className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                />
              </div>
            </div>

            {/* Program Selector (All 9 GRSEI Programmes) */}
            <div className="grsei-card-3d rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="font-serif text-lg font-semibold text-white">
                  2. Select Programme Updates ({draft.selectedProgramIds.length}/9)
                </h3>
                <p className="text-xs text-slate-400">
                  Check one or multiple GRSEI programme areas to include in this newsletter. Only fields you enter will appear in the email.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {NEWSLETTER_PROGRAM_CATALOG.map((prog) => {
                  const checked = draft.selectedProgramIds.includes(prog.id);
                  return (
                    <label
                      key={prog.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#0A3161]/45 border-[#38BDF8]/50 text-white'
                          : 'bg-[#071122] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProgramSelection(prog.id)}
                        className="mt-0.5 w-4 h-4 rounded"
                      />
                      <span className="text-xs leading-snug">
                        <strong className="block font-semibold">{prog.shortTitle}</strong>
                        <span className="text-[11px] text-slate-400">{prog.topicDescription}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Selected Programme Content Editors */}
            {draft.programSections.map((section, idx) => {
              const def = getProgramDef(section.programId);
              return (
                <div
                  key={section.programId}
                  className="grsei-card-3d rounded-2xl p-5 sm:p-6 space-y-4 border-l-4"
                  style={{ borderLeftColor: def.accentHex }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#E67E22]">
                        Programme Story #{idx + 1}
                      </p>
                      <h4 className="font-serif text-base font-semibold text-white">
                        {def.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleProgramSelection(section.programId)}
                      className="text-xs text-red-300 hover:underline"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Section Headline
                    </label>
                    <input
                      type="text"
                      value={section.headline}
                      onChange={(e) =>
                        updateProgramSection(section.programId, { headline: e.target.value })
                      }
                      placeholder={`Headline for ${def.shortTitle}`}
                      className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Featured Story
                    </label>
                    <textarea
                      rows={3}
                      value={section.featuredStory}
                      onChange={(e) =>
                        updateProgramSection(section.programId, { featuredStory: e.target.value })
                      }
                      placeholder="Write real event details, context, or story..."
                      className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">
                        Programme Update
                      </label>
                      <textarea
                        rows={2}
                        value={section.programUpdate}
                        onChange={(e) =>
                          updateProgramSection(section.programId, { programUpdate: e.target.value })
                        }
                        placeholder="Verified activity or training update..."
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">
                        Community Story / Quote
                      </label>
                      <textarea
                        rows={2}
                        value={section.communityStory}
                        onChange={(e) =>
                          updateProgramSection(section.programId, { communityStory: e.target.value })
                        }
                        placeholder="Real community voice or reflection..."
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">
                        Achievements / Milestones
                      </label>
                      <textarea
                        rows={2}
                        value={section.achievements}
                        onChange={(e) =>
                          updateProgramSection(section.programId, { achievements: e.target.value })
                        }
                        placeholder="Verified milestones only..."
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">
                        Upcoming Activities
                      </label>
                      <textarea
                        rows={2}
                        value={section.upcomingActivities}
                        onChange={(e) =>
                          updateProgramSection(section.programId, {
                            upcomingActivities: e.target.value,
                          })
                        }
                        placeholder="Upcoming matchdays, workshops, or events..."
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-medium text-slate-300">
                          Photo URL (Optional)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoPickerTarget({ kind: 'program', programId: section.programId })
                          }
                          className="text-[11px] text-[#38BDF8] hover:underline"
                        >
                          Pick Photo
                        </button>
                      </div>
                      <input
                        type="url"
                        value={section.imageUrl}
                        onChange={(e) =>
                          updateProgramSection(section.programId, { imageUrl: e.target.value })
                        }
                        placeholder="https://..."
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">
                        Video URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={section.videoUrl}
                        onChange={(e) =>
                          updateProgramSection(section.programId, { videoUrl: e.target.value })
                        }
                        placeholder="https://youtu.be/..."
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">
                        Button Label
                      </label>
                      <input
                        type="text"
                        value={section.ctaLabel}
                        onChange={(e) =>
                          updateProgramSection(section.programId, { ctaLabel: e.target.value })
                        }
                        placeholder="LEARN MORE"
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-medium text-slate-300">
                        GRSEI Page Link
                      </label>
                      <input
                        type="url"
                        value={section.websiteUrl}
                        onChange={(e) =>
                          updateProgramSection(section.programId, { websiteUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Section Donation Button (Approved GlobalGiving Links Only)
                    </label>
                    <select
                      value={section.donationChoice}
                      onChange={(e) =>
                        updateProgramSection(section.programId, {
                          donationChoice: e.target.value as NewsletterProgramDonationChoice,
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg"
                    >
                      <option value="none">None (Show LEARN MORE website link only)</option>
                      <option value="hope-through-sports">
                        {APPROVED_DONATION_PROJECTS['hope-through-sports'].title}
                      </option>
                      <option value="safe-home-50-children">
                        {APPROVED_DONATION_PROJECTS['safe-home-50-children'].title}
                      </option>
                    </select>
                  </div>
                </div>
              );
            })}

            {/* Footer Donation Destination & Main CTA */}
            <div className="grsei-card-3d rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="font-serif text-lg font-semibold text-white">
                3. Donation Banner &amp; Footer Links
              </h3>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">
                  Approved GlobalGiving Donation Banner
                </label>
                <select
                  value={draft.donationDestination}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      donationDestination: e.target.value as NewsletterDonationDestination,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg"
                >
                  <option value="hope-through-sports">
                    GRSEI – Hope Through Sports Empower Refugee Children (GlobalGiving #80457)
                  </option>
                  <option value="safe-home-50-children">
                    A.E.O.E.P. – A Safe Home and Future for 50 Children (GlobalGiving)
                  </option>
                  <option value="both">Both Approved GlobalGiving Projects</option>
                  <option value="none">No Donation Banner (Show Website Link Button Instead)</option>
                </select>
              </div>

              {draft.donationDestination === 'none' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Main CTA Button Text
                    </label>
                    <input
                      type="text"
                      value={draft.mainCtaLabel}
                      onChange={(e) => setDraft({ ...draft, mainCtaLabel: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Main CTA Website Link
                    </label>
                    <input
                      type="url"
                      value={draft.mainCtaUrl}
                      onChange={(e) => setDraft({ ...draft, mainCtaUrl: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Email Preview & Send Controls */}
          <div className="xl:col-span-6 space-y-4 xl:sticky xl:top-6">
            <div className="grsei-card-3d rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <h3 className="font-serif text-lg font-semibold text-white">
                    Live Email Preview
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 bg-[#071122] p-1 rounded-lg border border-white/10">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md ${
                      previewDevice === 'desktop'
                        ? 'bg-[#1A4A8A] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md ${
                      previewDevice === 'mobile'
                        ? 'bg-[#1A4A8A] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#071122] border border-white/10 text-xs text-slate-300 space-y-1">
                <p>
                  <strong className="text-slate-400">Subject:</strong>{' '}
                  <span className="text-white font-medium">{renderedPreview.subject}</span>
                </p>
                <p>
                  <strong className="text-slate-400">Recipients:</strong>{' '}
                  <span className="text-emerald-400 font-semibold tabular-nums">
                    {subscriberStats.activeCount} active
                  </span>
                  {subscriberStats.unsubscribedCount > 0 && (
                    <span className="text-amber-300">
                      {' '}
                      · {subscriberStats.unsubscribedCount} unsubscribed excluded
                    </span>
                  )}
                </p>
              </div>

              <div className="bg-[#DCE4EE] rounded-xl p-3 flex justify-center overflow-x-auto">
                <iframe
                  title="GRSEI Newsletter Live Preview"
                  srcDoc={renderedPreview.html}
                  sandbox="allow-popups allow-popups-to-escape-sandbox"
                  className="bg-white rounded-lg shadow-lg border border-slate-300 transition-all duration-200"
                  style={{
                    width: previewDevice === 'mobile' ? '375px' : '100%',
                    maxWidth: '660px',
                    height: '620px',
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingDraft}
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#005CA8] border border-white/15 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingDraft ? 'Saving...' : 'Save Draft'}</span>
                </button>

                <button
                  type="button"
                  disabled={sendingTest}
                  onClick={() => void handleSendTestEmail()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-sky-100 bg-[#071122] hover:bg-white/10 border border-[#38BDF8]/40 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{sendingTest ? 'Sending Test...' : 'Send Test to Admin'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(renderedPreview.html);
                    showNotice('ok', 'Copied formatted newsletter HTML.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-200 bg-[#071122] border border-white/15 rounded-lg hover:bg-white/10"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy HTML</span>
                </button>

                <button
                  type="button"
                  disabled={subscriberStats.activeCount === 0 || sendingBroadcast}
                  onClick={handleOpenSendModal}
                  className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] disabled:opacity-50 rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Send Newsletter ({subscriberStats.activeCount})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SUBSCRIBERS & PRIVACY MANAGEMENT */}
      {subTab === 'subscribers' && (
        <div className="grsei-card-3d rounded-2xl p-6 space-y-5">
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-semibold text-white">
                Subscriber Directory &amp; Compliance Controls
              </h3>
              <p className="text-xs text-slate-400">
                Unsubscribed addresses are permanently respected and never emailed or re-added automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowImportPanel((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#040914] bg-[#E67E22] hover:bg-[#E67E22] hover:text-white rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showImportPanel ? 'Close Import' : 'Add / Import Subscribers'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportSubscribersCsv}
                disabled={filteredSubscribers.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-[#071122] border border-white/15 rounded-lg hover:bg-white/10 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                disabled={subscriberStats.activeList.length === 0}
                onClick={() => {
                  const emails = Array.from(
                    new Set(subscriberStats.activeList.map((s) => s.email.toLowerCase()))
                  );
                  void navigator.clipboard?.writeText(emails.join(', '));
                  showNotice('ok', `Copied ${emails.length} active subscriber emails.`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-[#071122] border border-white/15 rounded-lg hover:bg-white/10 disabled:opacity-50"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Active Emails</span>
              </button>
            </div>
          </div>

          {showImportPanel && (
            <form
              onSubmit={handleImportSubscribers}
              className="p-4 rounded-xl bg-[#071122] border border-white/15 space-y-3"
            >
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-white">
                  Add or Import Newsletter Subscribers (up to 500 emails per batch)
                </label>
                <p className="text-[11px] text-slate-400">
                  Paste email addresses separated by lines or commas (e.g.{' '}
                  <span className="font-mono">partner@org.org</span> or{' '}
                  <span className="font-mono">Jane Doe &lt;jane@org.org&gt;</span>). Existing duplicates and unsubscribed contacts are skipped automatically.
                </p>
              </div>
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={'info@partner1.org\nJane Doe <jane@partner2.org>'}
                className="w-full px-3.5 py-2 text-xs font-mono bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
              />
              <button
                type="submit"
                disabled={importing}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1A4A8A] hover:bg-[#005CA8] disabled:opacity-50 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{importing ? 'Importing...' : 'Import Valid Subscribers'}</span>
              </button>
            </form>
          )}

          {/* Filters & Bulk Actions */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-4 rounded-xl bg-[#071122] border border-white/10">
            <div className="md:col-span-5 space-y-1">
              <label className="block text-[11px] font-medium text-slate-400">
                Search Email or Name
              </label>
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by email or subscriber name..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
                />
              </div>
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="block text-[11px] font-medium text-slate-400">
                Subscription Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | 'active' | 'unsubscribed')
                }
                className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
              >
                <option value="all">All Statuses ({subscriberStats.total})</option>
                <option value="active">Active Only ({subscriberStats.activeCount})</option>
                <option value="unsubscribed">
                  Unsubscribed ({subscriberStats.unsubscribedCount})
                </option>
              </select>
            </div>
            <div className="md:col-span-4 space-y-1">
              <label className="block text-[11px] font-medium text-slate-400">
                Subscription Date Filter
              </label>
              <select
                value={dateRangePreset}
                onChange={(e) =>
                  setDateRangePreset(e.target.value as 'all' | '7d' | '30d' | 'custom')
                }
                className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
              >
                <option value="all">All Dates</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="custom">Custom Date Range</option>
              </select>
            </div>

            {dateRangePreset === 'custom' && (
              <div className="md:col-span-12 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-400">From Date</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-400">To Date</label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Bulk & Delete-All Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-300 tabular-nums">
              Showing <strong>{filteredSubscribers.length}</strong> of{' '}
              <strong>{subscriberStats.total}</strong> subscribers ·{' '}
              <span className="text-sky-300 font-semibold">{selectedIds.size} selected</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setShowBulkDeleteModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-200 bg-red-950/70 hover:bg-red-900 border border-red-500/40 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>DELETE SELECTED SUBSCRIBERS ({selectedIds.size})</span>
                </button>
              )}
              {subscriberStats.total > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteAllAck(false);
                    setDeleteAllConfirmInput('');
                    setShowDeleteAllModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-300 bg-[#071122] hover:bg-red-950/70 border border-red-500/35 rounded-lg transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>DELETE ALL SUBSCRIBERS</span>
                </button>
              )}
            </div>
          </div>

          {/* Subscribers Table */}
          {filteredSubscribers.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-white/15 bg-[#071122] rounded-xl text-sm text-slate-300">
              No newsletter subscribers match the active filter.
            </div>
          ) : (
            <div className="overflow-x-auto border border-white/10 rounded-xl bg-[#071122]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#050B14] text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all visible subscribers"
                        checked={
                          filteredSubscribers.length > 0 &&
                          filteredSubscribers.every((s) => selectedIds.has(s.id))
                        }
                        onChange={toggleSelectFiltered}
                        className="w-4 h-4 rounded"
                      />
                    </th>
                    <th className="py-3 px-3">Subscriber</th>
                    <th className="py-3 px-3">Email Address</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Subscribed Date</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredSubscribers.map((sub) => {
                    const isUnsub =
                      sub.subscriptionStatus === 'unsubscribed' ||
                      sub.organizationType === 'unsubscribed';
                    const checked = selectedIds.has(sub.id);
                    return (
                      <tr
                        key={sub.id}
                        className={`hover:bg-white/[0.03] transition-colors ${
                          checked ? 'bg-[#1A4A8A]/10' : ''
                        }`}
                      >
                        <td className="py-3 px-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${sub.email}`}
                            checked={checked}
                            onChange={() => {
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(sub.id)) next.delete(sub.id);
                                else next.add(sub.id);
                                return next;
                              });
                            }}
                            className="w-4 h-4 rounded"
                          />
                        </td>
                        <td className="py-3 px-3 font-medium text-white">
                          {sub.name || 'Newsletter Subscriber'}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-200">{sub.email}</td>
                        <td className="py-3 px-3">
                          {isUnsub ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/35 text-amber-300 font-semibold">
                              Unsubscribed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/35 text-emerald-300 font-semibold">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-300 tabular-nums">
                          {new Date(sub.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            disabled={deletingSingleId === sub.id}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Permanently delete ${sub.email} from newsletter subscribers?`
                                )
                              ) {
                                void handleDeleteSingleSubscriber(sub);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-red-300 hover:bg-red-950/70 border border-red-500/35 rounded-md disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>{deletingSingleId === sub.id ? 'Removing...' : 'Delete'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: DRAFTS & SENT HISTORY */}
      {subTab === 'history' && (
        <div className="grsei-card-3d rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-semibold text-white">
                Newsletter Drafts &amp; Sent Archive
              </h3>
              <p className="text-xs text-slate-400">
                Delivery counts reflect verified provider API responses only. Open, click, and donation conversion reports should be viewed directly in Resend and GlobalGiving.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraft(createNewEmptyDraft());
                setSubTab('compose');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1A4A8A] hover:bg-[#005CA8] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create New Newsletter</span>
            </button>
          </div>

          {campaignsLoading ? (
            <p className="text-sm text-slate-400 py-8 text-center">Loading newsletter archive...</p>
          ) : campaigns.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-white/15 bg-[#071122] rounded-xl text-sm text-slate-300">
              No saved drafts or sent newsletters yet. Click Save Draft in the Compose tab to preserve an issue here.
            </div>
          ) : (
            <div className="space-y-4">
              {campaigns.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-xl bg-[#071122] border border-white/12 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold uppercase ${
                          item.status === 'sent'
                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/35'
                            : 'bg-sky-950/70 text-sky-300 border border-sky-500/35'
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {item.status === 'sent' && item.sentAt
                          ? `Sent ${new Date(item.sentAt).toLocaleString()}`
                          : `Updated ${new Date(item.updatedAt).toLocaleString()}`}
                      </span>
                      {item.status === 'sent' && typeof item.sentCount === 'number' && (
                        <span className="text-emerald-400 font-semibold tabular-nums">
                          · {item.sentCount} delivered
                          {item.failedBatches ? ` (${item.failedBatches} failed batches)` : ''}
                        </span>
                      )}
                    </div>
                    <h4 className="font-serif text-lg font-semibold text-white truncate">
                      {item.title || item.subject}
                    </h4>
                    <p className="text-xs text-slate-300 truncate">
                      Subject: {item.subject} · Programmes:{' '}
                      {item.selectedProgramIds.length > 0
                        ? item.selectedProgramIds
                            .map((pid) => getProgramDef(pid).shortTitle)
                            .join(', ')
                        : 'General Update'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => handleEditOrDuplicateCampaign(item, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1A4A8A] hover:bg-[#005CA8] rounded-lg"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit Draft</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEditOrDuplicateCampaign(item, true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#050B14] border border-white/15 rounded-lg hover:bg-white/10"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Remove this entry from the newsletter archive?')) {
                          void handleDeleteArchiveItem(item.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-300 bg-[#050B14] border border-red-500/35 rounded-lg hover:bg-red-950/60"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: EXPLICIT SEND CONFIRMATION */}
      {showSendConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#071122] border border-white/15 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#E67E22]">
                  Confirm Newsletter Broadcast
                </p>
                <h3 className="font-serif text-xl font-semibold text-white mt-1">
                  Ready to Send Newsletter?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSendConfirmModal(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#050B14] border border-white/10 space-y-2 text-xs text-slate-200">
              <p>
                <strong className="text-slate-400">Title:</strong> {draft.title || draft.subject}
              </p>
              <p>
                <strong className="text-slate-400">Subject:</strong> {renderedPreview.subject}
              </p>
              <p>
                <strong className="text-slate-400">Active Recipients:</strong>{' '}
                <span className="text-emerald-400 font-semibold tabular-nums">
                  {subscriberStats.activeCount} active subscribers
                </span>
              </p>
              {subscriberStats.unsubscribedCount > 0 && (
                <p className="text-amber-300">
                  {subscriberStats.unsubscribedCount} unsubscribed contact(s) are automatically skipped.
                </p>
              )}
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <label
                  htmlFor="newsletter-sender-select"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                >
                  From / Reply-To Email
                </label>
                <select
                  id="newsletter-sender-select"
                  value={senderEmail}
                  onChange={(e) =>
                    setSenderEmail(
                      e.target.value as
                        | 'noreply@grseirefugeesports.org'
                        | 'info@grseirefugeesports.org'
                        | 'contact@grseirefugeesports.org'
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0A2A5E] border border-white/15 text-xs text-white"
                >
                  <option value="noreply@grseirefugeesports.org">
                    GRSEI Refugee Sports Entertainment Initiative &lt;noreply@grseirefugeesports.org&gt; (Recommended)
                  </option>
                  <option value="info@grseirefugeesports.org">
                    GRSEI Refugee Sports Entertainment Initiative &lt;info@grseirefugeesports.org&gt;
                  </option>
                  <option value="contact@grseirefugeesports.org">
                    GRSEI Refugee Sports Entertainment Initiative &lt;contact@grseirefugeesports.org&gt;
                  </option>
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={sendPreviewConfirmed}
                onChange={(e) => setSendPreviewConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded"
              />
              <span>
                I have reviewed the Desktop &amp; Mobile preview and confirm sending this newsletter to{' '}
                <strong>{subscriberStats.activeCount}</strong> active subscriber(s).
              </span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSendConfirmModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-300 border border-white/15 rounded-lg hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!sendPreviewConfirmed || sendingBroadcast}
                onClick={() => void handleConfirmSendNewsletter()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#27AE60] hover:bg-[#219150] disabled:opacity-50 rounded-lg"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{sendingBroadcast ? 'Delivering Emails...' : 'Confirm & Send Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BULK DELETE SELECTED SUBSCRIBERS */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#071122] border border-red-500/40 p-6 space-y-4 shadow-2xl">
            <h3 className="font-serif text-lg font-semibold text-white">
              Delete {selectedIds.size} Selected Subscriber(s)?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This action permanently removes the selected newsletter subscriber records from your database. Consider exporting a CSV backup first if needed.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-300 border border-white/15 rounded-lg hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={() => void handleBulkDeleteSubscribers()}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg"
              >
                {bulkDeleting ? 'Deleting...' : `Confirm Delete (${selectedIds.size})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELETE ALL SUBSCRIBERS */}
      {showDeleteAllModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#071122] border border-red-500/50 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              <h3 className="font-serif text-xl font-semibold text-white">
                Delete ALL Newsletter Subscribers?
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This permanently removes all <strong>{subscriberStats.total}</strong> newsletter subscriber records (both active and unsubscribed). Contact Form and Partnership Inquiry messages in your Inbox are NOT affected.
            </p>

            <label className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteAllAck}
                onChange={(e) => setDeleteAllAck(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded"
              />
              <span>
                I understand this action cannot be undone and want to permanently clear the subscriber list.
              </span>
            </label>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-300">
                Type <code className="font-mono text-red-300">DELETE ALL</code> to confirm:
              </label>
              <input
                type="text"
                value={deleteAllConfirmInput}
                onChange={(e) => setDeleteAllConfirmInput(e.target.value)}
                placeholder="DELETE ALL"
                className="w-full px-3 py-2 text-sm font-mono bg-[#050B14] text-white border border-red-500/40 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteAllModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-300 border border-white/15 rounded-lg hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  !deleteAllAck || deleteAllConfirmInput !== 'DELETE ALL' || deletingAll
                }
                onClick={() => void handleDeleteAllSubscribers()}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-40 rounded-lg"
              >
                {deletingAll ? 'Deleting All...' : 'Permanently Delete All Subscribers'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PICK PHOTO FROM GRSEI GALLERY / ASSETS */}
      {photoPickerTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#071122] border border-white/15 p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-serif text-lg font-semibold text-white">
                Select GRSEI Photo for Newsletter
              </h3>
              <button
                type="button"
                onClick={() => setPhotoPickerTarget(null)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto pr-1">
              {availablePhotoOptions.map((photo, index) => (
                <button
                  key={`${photo.url}-${index}`}
                  type="button"
                  onClick={() => {
                    if (photoPickerTarget.kind === 'hero') {
                      setDraft({ ...draft, heroImageUrl: photo.url });
                    } else {
                      updateProgramSection(photoPickerTarget.programId, {
                        imageUrl: photo.url,
                      });
                    }
                    setPhotoPickerTarget(null);
                    showNotice('ok', 'Photo selected for newsletter.');
                  }}
                  className="text-left rounded-xl overflow-hidden border border-white/15 bg-[#050B14] hover:border-[#38BDF8] transition-colors"
                >
                  <img
                    src={photo.url}
                    alt={photo.label}
                    className="w-full h-24 object-cover"
                  />
                  <p className="p-2 text-[11px] text-slate-200 truncate">{photo.label}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
