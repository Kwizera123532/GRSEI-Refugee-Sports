import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  LogOut,
  Upload,
  Youtube,
  Trash2,
  Eye,
  EyeOff,
  Edit3,
  Plus,
  Inbox,
  FileText,
  CreditCard,
  Download,
  CheckCircle2,
  RefreshCw,
  Save,
  X,
  Mail,
  Handshake,
  Send,
  Newspaper,
  ImagePlus,
  Award,
  Play,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Camera,
  Lock,
} from 'lucide-react';
import {
  AUTHORIZED_ADMIN_EMAIL,
  extractYouTubeId,
  fetchAllAdminMedia,
  getMediaPublicUrl,
  getYouTubeThumbnailUrl,
  isAuthorizedAdmin,
  isSafeHttpUrl,
  MEDIA_TABLE,
  normalizeMediaType,
  saveCmsToSupabase,
  STORAGE_BUCKET,
  supabase,
  uploadFileToStorage,
} from '../lib/supabase';
import {
  fetchAuthProviderStatus,
  isBackendUnavailableStatus,
  fetchAllTalentAdminFromSupabase,
  updateCreatorStatusInSupabase,
  toggleTalentPostInSupabase,
  deleteTalentPostInSupabase,
  type AuthProviderStatus,
} from '../lib/talentSupabase';
import { DEFAULT_CMS_STATE, ORGANIZATION_INFO, PROGRAMME_CATEGORIES } from '../data/defaults';
import { useCms } from '../context/CmsContext';
import type {
  CmsState,
  FormSubmission,
  GrseiMedia,
  PartnerReference,
  StoryItem,
  TalentCreator,
  TalentCreatorStory,
  TalentPost,
  TeamMember,
} from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { AdminSiteEditor } from '../components/AdminSiteEditor';
import {
  isValidGaMeasurementId,
  isValidGoogleAdsId,
  resolveGoogleAdsConfig,
} from '../lib/googleAds';

type AdminTab =
  | 'media'
  | 'content'
  | 'stories_team'
  | 'submissions'
  | 'talent'
  | 'payments_export';

const NEWS_CATEGORIES = [
  'Community Update',
  'Sports & Tournaments',
  'Creative Arts & Culture',
  'Digital Skills & Youth',
  'Women & Livelihoods',
  'Peacebuilding & Events',
  'Partnership Announcement',
];

export function AdminPage() {
  const { cms, refreshMedia, refreshCms, updateCmsLocal } = useCms();

  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginEmail, setLoginEmail] = useState(AUTHORIZED_ADMIN_EMAIL);
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('media');
  const [statusNotice, setStatusNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Media manager state
  const [adminMedia, setAdminMedia] = useState<GrseiMedia[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaMode, setMediaMode] = useState<'upload' | 'youtube'>('upload');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<string>(PROGRAMME_CATEGORIES[0]);
  const [newPublished, setNewPublished] = useState(true);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const newMediaFileInputRef = useRef<HTMLInputElement | null>(null);

  // Editing existing media item
  const [editingMedia, setEditingMedia] = useState<GrseiMedia | null>(null);
  const [savingMediaEdit, setSavingMediaEdit] = useState(false);

  // Editable CMS draft
  const [cmsDraft, setCmsDraft] = useState<CmsState>(cms);
  const [savingCms, setSavingCms] = useState(false);

  // Submissions inbox
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [emailRelayStatus, setEmailRelayStatus] = useState<{
    configured: boolean;
    channel: 'smtp' | 'resend' | 'none';
    recipients: string[];
  } | null>(null);

  // Talent Unbound Verification & Moderation
  const [talentCreators, setTalentCreators] = useState<TalentCreator[]>([]);
  const [talentPosts, setTalentPosts] = useState<TalentPost[]>([]);
  const [talentLoading, setTalentLoading] = useState(false);
  const [talentTablesReady, setTalentTablesReady] = useState(true);
  const [authProviders, setAuthProviders] = useState<AuthProviderStatus>({
    email: true,
    google: false,
    facebook: false,
    mailerAutoconfirm: false,
    loaded: false,
  });

  // Add New Partner / Collaborator state
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerSector, setNewPartnerSector] = useState('Official Partner & Collaborator');
  const [newPartnerStatus, setNewPartnerStatus] = useState<'confirmed' | 'prospective' | 'umbrella-history'>('confirmed');
  const [newPartnerHistory, setNewPartnerHistory] = useState('');
  const [newPartnerLogoFile, setNewPartnerLogoFile] = useState<File | null>(null);
  const [savingPartner, setSavingPartner] = useState(false);
  const [uploadingPartnerId, setUploadingPartnerId] = useState<string | null>(null);
  const [uploadingTeamId, setUploadingTeamId] = useState<string | null>(null);
  const newPartnerLogoInputRef = useRef<HTMLInputElement | null>(null);

  // Submissions filter & newsletter broadcast state
  const [submissionFilter, setSubmissionFilter] = useState<'all' | 'inquiries' | 'newsletter'>('all');
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [showSubscriberImport, setShowSubscriberImport] = useState(false);
  const [subscriberImportText, setSubscriberImportText] = useState('');
  const [importingSubscribers, setImportingSubscribers] = useState(false);

  // Blog & Latest News quick-publisher state
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostCategory, setNewPostCategory] = useState('Community Update');
  const [newPostDate, setNewPostDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newPostAuthor, setNewPostAuthor] = useState('GRSEI Editorial Team');
  const [newPostSummary, setNewPostSummary] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostImageFile, setNewPostImageFile] = useState<File | null>(null);
  const [newPostPublished, setNewPostPublished] = useState(true);
  const [savingPost, setSavingPost] = useState(false);
  const [uploadingStoryId, setUploadingStoryId] = useState<string | null>(null);
  const newPostImageInputRef = useRef<HTMLInputElement | null>(null);

  // GlobalGiving live integration test state
  const [ggTesting, setGgTesting] = useState(false);
  const [ggTestResult, setGgTestResult] = useState<{
    status: 'idle' | 'ok' | 'blocked';
    message: string;
    testedAt: string;
  }>({
    status: 'idle',
    message: 'Not tested in this browser session yet.',
    testedAt: '',
  });

  // Talent Unbound Creator Story CMS Manager state
  const [newCreatorName, setNewCreatorName] = useState('');
  const [newCreatorStoryLabel, setNewCreatorStoryLabel] = useState('');
  const [newCreatorProgramme, setNewCreatorProgramme] = useState('Talent Unbound – GRSEI');
  const [newCreatorBio, setNewCreatorBio] = useState('');
  const [newCreatorMilestoneLabel, setNewCreatorMilestoneLabel] = useState('Reported Milestone Audience');
  const [newCreatorMilestoneValue, setNewCreatorMilestoneValue] = useState('');
  const [newCreatorCurrentFollowers, setNewCreatorCurrentFollowers] = useState('');
  const [newCreatorHighlightsText, setNewCreatorHighlightsText] = useState('');
  const [newCreatorSocialPlatform, setNewCreatorSocialPlatform] = useState('');
  const [newCreatorSocialUrl, setNewCreatorSocialUrl] = useState('');
  const [newCreatorPhotoFile, setNewCreatorPhotoFile] = useState<File | null>(null);
  const [newCreatorFeatured, setNewCreatorFeatured] = useState(true);
  const [savingCreatorStory, setSavingCreatorStory] = useState(false);
  const [uploadingCreatorStoryId, setUploadingCreatorStoryId] = useState<string | null>(null);
  const newCreatorPhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCmsDraft(cms);
  }, [cms]);

  const showNotice = useCallback((type: 'ok' | 'err', text: string) => {
    setStatusNotice({ type, text });
  }, []);

  // Auth listener
  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (data.session && !isAuthorizedAdmin(data.session.user)) {
        void supabase.auth.signOut();
        setSession(null);
        setAuthError(
          `Access restricted to authorized administrator (${AUTHORIZED_ADMIN_EMAIL}).`
        );
      } else {
        setSession(data.session);
      }
      setAuthChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
      if (nextSession && !isAuthorizedAdmin(nextSession.user)) {
        void supabase.auth.signOut();
        setSession(null);
        setAuthError(
          `Access restricted to authorized administrator (${AUTHORIZED_ADMIN_EMAIL}).`
        );
      } else {
        setSession(nextSession);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadAdminMedia = useCallback(async () => {
    setMediaLoading(true);
    const { data, error } = await fetchAllAdminMedia();
    if (error) {
      showNotice('err', `Could not load media from Supabase: ${error}`);
    } else {
      setAdminMedia(data);
    }
    setMediaLoading(false);
  }, [showNotice]);

  const loadSubmissions = useCallback(
    async (accessToken: string) => {
      setSubmissionsLoading(true);
      try {
        const [subRes, relayRes] = await Promise.all([
          fetch('/api/admin/submissions', {
            headers: { Authorization: `Bearer ${accessToken}` },
          }),
          fetch('/api/admin/email-status', {
            headers: { Authorization: `Bearer ${accessToken}` },
          }),
        ]);
        if (subRes.ok) {
          const data = await subRes.json();
          setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
        }
        if (relayRes.ok) {
          const relayData = await relayRes.json();
          setEmailRelayStatus(relayData);
        }
      } catch {
        // Ignore when running purely static
      } finally {
        setSubmissionsLoading(false);
      }
    },
    []
  );

  const loadTalentAdmin = useCallback(async (accessToken: string) => {
    setTalentLoading(true);
    try {
      const res = await fetch('/api/admin/talent', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setTalentCreators(Array.isArray(data.creators) ? data.creators : []);
        setTalentPosts(Array.isArray(data.posts) ? data.posts : []);
        setTalentTablesReady(true);
        return;
      }
      const supaData = await fetchAllTalentAdminFromSupabase();
      setTalentCreators(supaData.creators);
      setTalentPosts(supaData.posts);
      setTalentTablesReady(supaData.tablesReady);
    } catch {
      const supaData = await fetchAllTalentAdminFromSupabase();
      setTalentCreators(supaData.creators);
      setTalentPosts(supaData.posts);
      setTalentTablesReady(supaData.tablesReady);
    } finally {
      setTalentLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session && isAuthorizedAdmin(session.user)) {
      void loadAdminMedia();
      void loadSubmissions(session.access_token);
      void loadTalentAdmin(session.access_token);
      void fetchAuthProviderStatus().then(setAuthProviders);
    }
  }, [session, loadAdminMedia, loadSubmissions, loadTalentAdmin]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);

    if (loginEmail.trim().toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
      setAuthError(`Only ${AUTHORIZED_ADMIN_EMAIL} is authorized to access this dashboard.`);
      return;
    }

    setSigningIn(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });

    if (error) {
      setAuthError(error.message);
    } else if (!isAuthorizedAdmin(data.user)) {
      await supabase.auth.signOut();
      setAuthError('Unauthorized account.');
    } else {
      setLoginPassword('');
    }
    setSigningIn(false);
  };

  const handleSendResetEmail = async () => {
    setAuthError(null);
    setAuthInfo(null);

    if (loginEmail.trim().toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
      setAuthError(`Password reset is restricted to ${AUTHORIZED_ADMIN_EMAIL}.`);
      return;
    }

    setSendingReset(true);
    const { error } = await supabase.auth.resetPasswordForEmail(loginEmail.trim(), {
      redirectTo: `${window.location.origin}/admin`,
    });
    setSendingReset(false);

    if (error) {
      setAuthError(error.message);
    } else {
      setAuthInfo(
        `Password reset email sent to ${loginEmail.trim()}. Check your inbox (and spam folder) and open the link to set a new password.`
      );
    }
  };

  const handleCompletePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (newAdminPassword.length < 8) {
      setAuthError('Please choose a strong password of at least 8 characters.');
      return;
    }

    setUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newAdminPassword });
    setUpdatingPassword(false);

    if (error) {
      setAuthError(error.message);
    } else {
      setNewAdminPassword('');
      setIsRecoveryMode(false);
      showNotice('ok', 'Administrator password updated successfully.');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setIsRecoveryMode(false);
    setAdminMedia([]);
  };

  // Create new photo/video upload or YouTube entry
  const handleCreateMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);

    if (!newTitle.trim()) {
      showNotice('err', 'Please provide a title for this media entry.');
      return;
    }

    setUploadingMedia(true);
    try {
      if (mediaMode === 'youtube') {
        const ytId = extractYouTubeId(newYoutubeUrl);
        if (!ytId) {
          showNotice('err', 'Please enter a valid YouTube video URL (e.g. https://youtu.be/...).');
          setUploadingMedia(false);
          return;
        }

        const { error } = await supabase.from(MEDIA_TABLE).insert({
          title: newTitle.trim(),
          description: newDesc.trim() || null,
          media_type: 'youtube',
          file_path: null,
          youtube_url: newYoutubeUrl.trim(),
          category: newCategory,
          published: newPublished,
        });

        if (error) {
          showNotice('err', `Supabase insert failed: ${error.message}`);
        } else {
          showNotice('ok', 'YouTube video added to grsei_media successfully.');
          setNewTitle('');
          setNewDesc('');
          setNewYoutubeUrl('');
          await loadAdminMedia();
          await refreshMedia();
        }
      } else {
        if (!newFile) {
          showNotice('err', 'Please select a photo or video file to upload.');
          setUploadingMedia(false);
          return;
        }

        const isVideo =
          newFile.type.startsWith('video/') ||
          /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(newFile.name);
        const { filePath, error: uploadErr } = await uploadFileToStorage(newFile, newCategory);
        if (uploadErr || !filePath) {
          const sizeHint =
            /exceeded|too large|payload|size/i.test(uploadErr || '')
              ? ' (Tip: Keep direct video files under 50 MB, or use Add YouTube Video for larger HD videos.)'
              : '';
          showNotice('err', `Storage upload failed: ${uploadErr || 'Unknown error'}${sizeHint}`);
          setUploadingMedia(false);
          return;
        }

        const candidateTypes = isVideo
          ? ['video', 'mp4', 'video/mp4', 'media', 'file', 'image', 'photo']
          : ['image', 'photo'];
        let insertErrorMsg: string | null = null;

        for (const mediaTypeCandidate of candidateTypes) {
          const { error: insertErr } = await supabase.from(MEDIA_TABLE).insert({
            title: newTitle.trim(),
            description: newDesc.trim() || null,
            media_type: mediaTypeCandidate,
            file_path: filePath,
            youtube_url: null,
            category: newCategory,
            published: newPublished,
          });

          if (!insertErr) {
            insertErrorMsg = null;
            break;
          }

          insertErrorMsg = insertErr.message;
          if (!insertErr.message.includes('grsei_media_media_type_check')) {
            break;
          }
        }

        if (insertErrorMsg) {
          await supabase.storage.from(STORAGE_BUCKET).remove([filePath]);
          showNotice('err', `Database insert failed: ${insertErrorMsg}`);
        } else {
          showNotice(
            'ok',
            isVideo
              ? 'Video uploaded and saved to GRSEI Gallery successfully.'
              : 'Media uploaded and saved to grsei_media successfully.'
          );
          setNewTitle('');
          setNewDesc('');
          setNewFile(null);
          if (newMediaFileInputRef.current) {
            newMediaFileInputRef.current.value = '';
          }
          await loadAdminMedia();
          await refreshMedia();
        }
      }
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleTogglePublish = async (item: GrseiMedia) => {
    const { error } = await supabase
      .from(MEDIA_TABLE)
      .update({ published: !item.published })
      .eq('id', item.id);

    if (error) {
      showNotice('err', `Failed to update publish status: ${error.message}`);
    } else {
      showNotice(
        'ok',
        `"${item.title}" is now ${!item.published ? 'Published' : 'Unpublished'}.`
      );
      await loadAdminMedia();
      await refreshMedia();
    }
  };

  const handleSaveMediaEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMedia) return;
    setSavingMediaEdit(true);

    const { error } = await supabase
      .from(MEDIA_TABLE)
      .update({
        title: editingMedia.title.trim(),
        description: editingMedia.description?.trim() || null,
        category: editingMedia.category,
        youtube_url: editingMedia.youtube_url?.trim() || null,
        published: editingMedia.published,
      })
      .eq('id', editingMedia.id);

    setSavingMediaEdit(false);
    if (error) {
      showNotice('err', `Failed to save changes: ${error.message}`);
    } else {
      showNotice('ok', 'Media record updated.');
      setEditingMedia(null);
      await loadAdminMedia();
      await refreshMedia();
    }
  };

  const handleDeleteMedia = async (item: GrseiMedia) => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;

    if (item.file_path && !item.file_path.startsWith('http')) {
      await supabase.storage.from(STORAGE_BUCKET).remove([item.file_path]);
    }

    const { error } = await supabase.from(MEDIA_TABLE).delete().eq('id', item.id);
    if (error) {
      showNotice('err', `Failed to delete record: ${error.message}`);
    } else {
      showNotice('ok', 'Media deleted.');
      await loadAdminMedia();
      await refreshMedia();
    }
  };

  // Save CMS changes (Homepage, Programmes, Stories, Team, Partners, Payment Config)
  const saveCmsToServer = async (nextState: CmsState) => {
    if (!session) return;
    setSavingCms(true);
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(nextState),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        // Mirror to Supabase as well so Cloudflare and Node remain synchronized
        void saveCmsToSupabase(nextState);
        updateCmsLocal(nextState);
        await refreshCms();
        showNotice('ok', 'Website content saved and published.');
        return;
      }

      const canFallbackToSupabase =
        res.status === 404 ||
        res.status === 405 ||
        res.status === 502 ||
        res.status === 503 ||
        data.code === 'NODE_BACKEND_REQUIRED';

      if (canFallbackToSupabase) {
        const supaRes = await saveCmsToSupabase(nextState);
        if (supaRes.ok) {
          updateCmsLocal(nextState);
          await refreshCms();
          showNotice('ok', 'Website content saved and published.');
        } else {
          showNotice(
            'err',
            supaRes.error || 'Could not save website content to Supabase.'
          );
        }
        return;
      }

      showNotice('err', data.error || 'Failed to save website content.');
    } catch {
      const supaRes = await saveCmsToSupabase(nextState);
      if (supaRes.ok) {
        updateCmsLocal(nextState);
        await refreshCms();
        showNotice('ok', 'Website content saved and published.');
      } else {
        showNotice('err', 'Network error saving website content.');
      }
    } finally {
      setSavingCms(false);
    }
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    const cleanName = newPartnerName.trim();
    const cleanHistory = newPartnerHistory.trim();
    const cleanSector = newPartnerSector.trim() || 'Partner & Collaborator';

    if (!cleanName || !cleanHistory) {
      showNotice('err', 'Please enter both the organization name and its history/background.');
      return;
    }

    setSavingPartner(true);
    try {
      let logoUrl: string | undefined;
      if (newPartnerLogoFile) {
        if (!newPartnerLogoFile.type.startsWith('image/')) {
          showNotice('err', 'Please select an image file (PNG, JPG, WebP, or SVG) for the logo.');
          setSavingPartner(false);
          return;
        }
        const { filePath, error } = await uploadFileToStorage(newPartnerLogoFile, 'partners');
        if (error || !filePath) {
          showNotice('err', `Logo upload failed: ${error || 'Storage error'}`);
          setSavingPartner(false);
          return;
        }
        logoUrl = getMediaPublicUrl(filePath) || undefined;
      }

      const nextPartner: PartnerReference = {
        id: `partner-${Date.now()}`,
        name: cleanName,
        sector: cleanSector,
        relationshipStatus: newPartnerStatus,
        relationshipNote: cleanHistory,
        logoUrl,
      };

      const nextCms: CmsState = {
        ...cmsDraft,
        partners: [nextPartner, ...cmsDraft.partners],
      };

      setCmsDraft(nextCms);
      await saveCmsToServer(nextCms);
      setNewPartnerName('');
      setNewPartnerSector('Official Partner & Collaborator');
      setNewPartnerStatus('confirmed');
      setNewPartnerHistory('');
      setNewPartnerLogoFile(null);
      if (newPartnerLogoInputRef.current) {
        newPartnerLogoInputRef.current.value = '';
      }
    } finally {
      setSavingPartner(false);
    }
  };

  const handlePartnerLogoReplace = async (partnerId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      showNotice('err', 'Please select a valid image file for the partner logo.');
      return;
    }

    setUploadingPartnerId(partnerId);
    try {
      const { filePath, error } = await uploadFileToStorage(file, 'partners');
      if (error || !filePath) {
        showNotice('err', `Logo upload failed: ${error || 'Storage error'}`);
        return;
      }
      const publicUrl = getMediaPublicUrl(filePath);
      if (!publicUrl) {
        showNotice('err', 'Could not resolve public URL for uploaded logo.');
        return;
      }

      const nextPartners = cmsDraft.partners.map((p) =>
        p.id === partnerId ? { ...p, logoUrl: publicUrl } : p
      );
      const nextCms: CmsState = { ...cmsDraft, partners: nextPartners };
      setCmsDraft(nextCms);
      await saveCmsToServer(nextCms);
    } finally {
      setUploadingPartnerId(null);
    }
  };

  const handleTeamPhotoUpload = async (memberId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      showNotice('err', 'Please select a valid image file for the team member photo.');
      return;
    }

    setUploadingTeamId(memberId);
    try {
      const { filePath, error } = await uploadFileToStorage(file, 'team');
      if (error || !filePath) {
        showNotice('err', `Photo upload failed: ${error || 'Storage error'}`);
        return;
      }
      const publicUrl = getMediaPublicUrl(filePath);
      if (!publicUrl) {
        showNotice('err', 'Could not resolve public URL for uploaded portrait.');
        return;
      }

      const nextTeam = cmsDraft.team.map((m) =>
        m.id === memberId ? { ...m, photoUrl: publicUrl } : m
      );
      const nextCms: CmsState = { ...cmsDraft, team: nextTeam };
      setCmsDraft(nextCms);
      await saveCmsToServer(nextCms);
    } finally {
      setUploadingTeamId(null);
    }
  };

  const handleAddBlogPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    const cleanTitle = newPostTitle.trim();
    const cleanSummary = newPostSummary.trim();
    const cleanContent = newPostContent.trim();

    if (!cleanTitle || !cleanSummary || !cleanContent) {
      showNotice('err', 'Please fill in the article title, short summary, and full content.');
      return;
    }

    setSavingPost(true);
    try {
      let coverUrl: string | undefined;
      if (newPostImageFile) {
        if (!newPostImageFile.type.startsWith('image/')) {
          showNotice('err', 'Please select a valid image file (PNG, JPG, WebP) for the cover photo.');
          setSavingPost(false);
          return;
        }
        const { filePath, error } = await uploadFileToStorage(newPostImageFile, 'news');
        if (error || !filePath) {
          showNotice('err', `Cover image upload failed: ${error || 'Storage error'}`);
          setSavingPost(false);
          return;
        }
        coverUrl = getMediaPublicUrl(filePath) || undefined;
      }

      const newPost: StoryItem = {
        id: `post-${Date.now()}`,
        title: cleanTitle,
        category: newPostCategory.trim() || 'Community Update',
        date: newPostDate.trim() || new Date().toISOString().slice(0, 10),
        author: newPostAuthor.trim() || 'GRSEI Editorial Team',
        summary: cleanSummary,
        content: cleanContent,
        image: coverUrl,
        published: newPostPublished,
      };

      const nextCms: CmsState = {
        ...cmsDraft,
        stories: [newPost, ...cmsDraft.stories],
      };

      setCmsDraft(nextCms);
      await saveCmsToServer(nextCms);
      setNewPostTitle('');
      setNewPostSummary('');
      setNewPostContent('');
      setNewPostImageFile(null);
      setNewPostPublished(true);
      if (newPostImageInputRef.current) {
        newPostImageInputRef.current.value = '';
      }
    } finally {
      setSavingPost(false);
    }
  };

  const handleStoryImageReplace = async (storyId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      showNotice('err', 'Please select a valid image file for the article cover.');
      return;
    }

    setUploadingStoryId(storyId);
    try {
      const { filePath, error } = await uploadFileToStorage(file, 'news');
      if (error || !filePath) {
        showNotice('err', `Cover upload failed: ${error || 'Storage error'}`);
        return;
      }
      const publicUrl = getMediaPublicUrl(filePath);
      if (!publicUrl) {
        showNotice('err', 'Could not resolve public URL for uploaded cover image.');
        return;
      }

      const nextStories = cmsDraft.stories.map((s) =>
        s.id === storyId ? { ...s, image: publicUrl } : s
      );
      const nextCms: CmsState = { ...cmsDraft, stories: nextStories };
      setCmsDraft(nextCms);
      await saveCmsToServer(nextCms);
    } finally {
      setUploadingStoryId(null);
    }
  };

  const activeTalentUnbound = cmsDraft.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;

  const updateCreatorStoryInDraft = (
    creatorId: string,
    updater: (story: TalentCreatorStory) => TalentCreatorStory
  ) => {
    const currentTu = cmsDraft.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;
    const nextStories = currentTu.creatorStories.map((story) => {
      if (story.id !== creatorId) return story;
      const updated = updater(story);
      if (story.isPioneer) {
        return {
          ...updated,
          isPioneer: true,
          featured: true,
          historicalMilestoneRecord: story.historicalMilestoneRecord,
          reportedMilestoneLabel: story.reportedMilestoneLabel,
          reportedMilestoneValue: story.reportedMilestoneValue,
          secondaryMilestoneLabel: story.secondaryMilestoneLabel,
          secondaryMilestoneValue: story.secondaryMilestoneValue,
          highlights: story.highlights,
        };
      }
      return updated;
    });

    setCmsDraft({
      ...cmsDraft,
      talentUnbound: {
        ...currentTu,
        creatorStories: nextStories,
      },
    });
  };

  const handleAddCreatorStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    const cleanName = newCreatorName.trim();
    const cleanBio = newCreatorBio.trim();
    if (!cleanName || !cleanBio) {
      showNotice('err', 'Please enter both the creator name and biography / achievement summary.');
      return;
    }

    const currentTu = cmsDraft.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;
    const isDuplicate = currentTu.creatorStories.some(
      (c) => c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (isDuplicate) {
      showNotice(
        'err',
        `A creator story for "${cleanName}" already exists. Edit the existing story below instead of creating a duplicate.`
      );
      return;
    }

    const cleanSocialUrl = newCreatorSocialUrl.trim();
    const cleanSocialPlatform = newCreatorSocialPlatform.trim();
    if (cleanSocialUrl && !isSafeHttpUrl(cleanSocialUrl)) {
      showNotice('err', 'Verified social link must start with https:// or http://.');
      return;
    }

    setSavingCreatorStory(true);
    try {
      let photoUrl = '';
      if (newCreatorPhotoFile) {
        if (!newCreatorPhotoFile.type.startsWith('image/')) {
          showNotice('err', 'Please select a valid image file (PNG, JPG, WebP) for the creator portrait.');
          setSavingCreatorStory(false);
          return;
        }
        const { filePath, error } = await uploadFileToStorage(newCreatorPhotoFile, 'talent-creators');
        if (error || !filePath) {
          showNotice('err', `Creator portrait upload failed: ${error || 'Storage error'}`);
          setSavingCreatorStory(false);
          return;
        }
        photoUrl = getMediaPublicUrl(filePath) || '';
      }

      const nextIndex = currentTu.creatorStories.length + 1;
      const highlights = newCreatorHighlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const newStory: TalentCreatorStory = {
        id: `creator-${Date.now()}`,
        storyLabel:
          newCreatorStoryLabel.trim() || `Creator Story ${String(nextIndex).padStart(2, '0')}`,
        name: cleanName,
        programme: newCreatorProgramme.trim() || 'Talent Unbound – GRSEI',
        isPioneer: false,
        featured: newCreatorFeatured,
        achievementSummary: cleanBio,
        reportedMilestoneLabel:
          newCreatorMilestoneLabel.trim() || 'Reported Milestone',
        reportedMilestoneValue:
          newCreatorMilestoneValue.trim() || 'Featured Creator',
        highlights,
        historicalMilestoneRecord: cleanBio,
        currentFollowersNote: newCreatorCurrentFollowers.trim(),
        photoUrl,
        photoCaption: '',
        verifiedSocialLinks: cleanSocialUrl
          ? [{ platform: cleanSocialPlatform || 'Official Channel', url: cleanSocialUrl }]
          : [],
      };

      const nextCms: CmsState = {
        ...cmsDraft,
        talentUnbound: {
          ...currentTu,
          creatorStories: [...currentTu.creatorStories, newStory],
        },
      };

      setCmsDraft(nextCms);
      await saveCmsToServer(nextCms);
      setNewCreatorName('');
      setNewCreatorStoryLabel('');
      setNewCreatorProgramme('Talent Unbound – GRSEI');
      setNewCreatorBio('');
      setNewCreatorMilestoneLabel('Reported Milestone Audience');
      setNewCreatorMilestoneValue('');
      setNewCreatorCurrentFollowers('');
      setNewCreatorHighlightsText('');
      setNewCreatorSocialPlatform('');
      setNewCreatorSocialUrl('');
      setNewCreatorPhotoFile(null);
      setNewCreatorFeatured(true);
      if (newCreatorPhotoInputRef.current) {
        newCreatorPhotoInputRef.current.value = '';
      }
    } finally {
      setSavingCreatorStory(false);
    }
  };

  const handleCreatorStoryPhotoUpload = async (creatorId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      showNotice('err', 'Please select a valid image file for the creator portrait.');
      return;
    }

    setUploadingCreatorStoryId(creatorId);
    try {
      const { filePath, error } = await uploadFileToStorage(file, 'talent-creators');
      if (error || !filePath) {
        showNotice('err', `Creator portrait upload failed: ${error || 'Storage error'}`);
        return;
      }
      const publicUrl = getMediaPublicUrl(filePath);
      if (!publicUrl) {
        showNotice('err', 'Could not resolve public URL for uploaded portrait.');
        return;
      }

      const currentTu = cmsDraft.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;
      const nextCms: CmsState = {
        ...cmsDraft,
        talentUnbound: {
          ...currentTu,
          creatorStories: currentTu.creatorStories.map((story) =>
            story.id === creatorId ? { ...story, photoUrl: publicUrl } : story
          ),
        },
      };
      setCmsDraft(nextCms);
      await saveCmsToServer(nextCms);
    } finally {
      setUploadingCreatorStoryId(null);
    }
  };

  const handleRemoveCreatorStoryPhoto = async (creatorId: string) => {
    const currentTu = cmsDraft.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;
    const nextCms: CmsState = {
      ...cmsDraft,
      talentUnbound: {
        ...currentTu,
        creatorStories: currentTu.creatorStories.map((story) =>
          story.id === creatorId ? { ...story, photoUrl: '' } : story
        ),
      },
    };
    setCmsDraft(nextCms);
    await saveCmsToServer(nextCms);
  };

  const handleDeleteCreatorStory = async (story: TalentCreatorStory) => {
    if (story.isPioneer) {
      showNotice('err', `${story.name} is a permanent pioneering creator story and cannot be removed.`);
      return;
    }
    const currentTu = cmsDraft.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;
    const nextCms: CmsState = {
      ...cmsDraft,
      talentUnbound: {
        ...currentTu,
        creatorStories: currentTu.creatorStories.filter((c) => c.id !== story.id),
      },
    };
    setCmsDraft(nextCms);
    await saveCmsToServer(nextCms);
  };

  const handleSaveTalentUnboundStories = async () => {
    const currentTu = cmsDraft.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;
    for (const story of currentTu.creatorStories) {
      for (const link of story.verifiedSocialLinks || []) {
        if (link.url.trim() && !isSafeHttpUrl(link.url.trim())) {
          showNotice(
            'err',
            `Invalid social URL for ${story.name}: URLs must start with https:// or http://.`
          );
          return;
        }
      }
    }

    const sanitizedStories = currentTu.creatorStories.map((story) => ({
      ...story,
      verifiedSocialLinks: (story.verifiedSocialLinks || []).filter(
        (l) => l.url.trim() && isSafeHttpUrl(l.url.trim())
      ),
    }));

    const nextCms: CmsState = {
      ...cmsDraft,
      talentUnbound: {
        ...currentTu,
        creatorStories: sanitizedStories,
      },
    };
    setCmsDraft(nextCms);
    await saveCmsToServer(nextCms);
  };

  const handleTestGlobalGivingIntegration = async () => {
    setGgTesting(true);
    const timestamp = new Date().toLocaleTimeString();

    try {
      const jsonpCheck = new Promise<{ active: boolean; title?: string }>((resolve, reject) => {
        const callbackName = `grseiGgCheck_${Date.now()}`;
        const win = window as unknown as Record<string, unknown>;
        const script = document.createElement('script');
        const timeoutId = window.setTimeout(() => {
          delete win[callbackName];
          script.remove();
          reject(new Error('GlobalGiving widget feed request timed out.'));
        }, 6000);

        win[callbackName] = (payload: unknown) => {
          window.clearTimeout(timeoutId);
          delete win[callbackName];
          script.remove();
          const data = payload as {
            projects?: { project?: Array<{ id?: number; title?: string; active?: boolean }> };
          };
          const proj = data?.projects?.project?.[0];
          if (proj && String(proj.id) === ORGANIZATION_INFO.globalGivingProjectId) {
            resolve({ active: Boolean(proj.active), title: proj.title });
          } else {
            reject(new Error('Project ID 80457 was not returned by GlobalGiving feed.'));
          }
        };

        script.src = `https://www.globalgiving.org/dy/v2/widget/projects.html?projectIds=${ORGANIZATION_INFO.globalGivingProjectId}&callback=${callbackName}`;
        script.async = true;
        script.onerror = () => {
          window.clearTimeout(timeoutId);
          delete win[callbackName];
          script.remove();
          reject(new Error('GlobalGiving external script blocked by browser or network shield.'));
        };
        document.body.appendChild(script);
      });

      const buttonCheck = new Promise<boolean>((resolve) => {
        const img = new Image();
        const timer = window.setTimeout(() => resolve(false), 5000);
        img.onload = () => {
          window.clearTimeout(timer);
          resolve(true);
        };
        img.onerror = () => {
          window.clearTimeout(timer);
          resolve(false);
        };
        img.src = ORGANIZATION_INFO.globalGivingButtonImageUrl;
      });

      const [feedInfo, buttonLoaded] = await Promise.all([jsonpCheck, buttonCheck]);
      const msg = `Verified GlobalGiving Project #${ORGANIZATION_INFO.globalGivingProjectId} (${
        feedInfo.title || ORGANIZATION_INFO.globalGivingProjectName
      }) · Status: ${feedInfo.active ? 'Active' : 'Listed'} · Donate button image: ${
        buttonLoaded ? 'Reachable' : 'Blocked'
      }.`;
      setGgTestResult({ status: 'ok', message: msg, testedAt: timestamp });
      showNotice('ok', msg);
    } catch (err) {
      const message =
        err instanceof Error
          ? `${err.message} Direct GlobalGiving donation forms & fallback links remain active.`
          : 'Could not reach GlobalGiving feed from this browser. Direct donation links remain active.';
      setGgTestResult({ status: 'blocked', message, testedAt: timestamp });
      showNotice('err', message);
    } finally {
      setGgTesting(false);
    }
  };

  const handleMarkSubmissionReviewed = async (sub: FormSubmission) => {
    if (!session) return;
    const res = await fetch(`/api/admin/submissions/${encodeURIComponent(sub.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ reviewed: !sub.reviewed }),
    });
    if (res.ok) {
      await loadSubmissions(session.access_token);
    }
  };

  const handleDeleteSubmission = async (sub: FormSubmission) => {
    if (!session) return;
    const res = await fetch(`/api/admin/submissions/${encodeURIComponent(sub.id)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });
    if (res.ok) {
      await loadSubmissions(session.access_token);
      showNotice('ok', 'Submission deleted.');
    }
  };

  const handleSendNewsletterBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    if (!broadcastSubject.trim() || broadcastMessage.trim().length < 10) {
      showNotice('err', 'Please provide both a newsletter subject and message (min. 10 characters).');
      return;
    }

    setSendingBroadcast(true);
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          subject: broadcastSubject.trim(),
          message: broadcastMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showNotice('err', data.error || 'Failed to send newsletter update.');
      } else {
        const partialNote =
          typeof data.failedBatches === 'number' && data.failedBatches > 0
            ? ` (${data.failedBatches} batch(es) could not be delivered)`
            : '';
        showNotice(
          'ok',
          `Newsletter update sent successfully to ${data.sentCount || 0} subscriber(s)${partialNote}.`
        );
        setBroadcastSubject('');
        setBroadcastMessage('');
      }
    } catch {
      showNotice('err', 'Network error sending newsletter update.');
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleImportSubscribers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    const rawLines = subscriberImportText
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

    setImportingSubscribers(true);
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
        showNotice('err', data.error || 'Could not add newsletter subscribers.');
      } else {
        await loadSubmissions(session.access_token);
        setSubscriberImportText('');
        setShowSubscriberImport(false);
        const dupMsg =
          data.skippedDuplicates > 0 ? `, ${data.skippedDuplicates} already subscribed` : '';
        showNotice(
          'ok',
          `Added ${data.addedCount || 0} new subscriber(s)${dupMsg}. Total subscribers: ${data.totalSubscribers ?? ''}.`
        );
      }
    } catch {
      showNotice('err', 'Network error while adding subscribers.');
    } finally {
      setImportingSubscribers(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#050B14]">
        <p className="text-sm text-slate-300">Verifying administrator session...</p>
      </div>
    );
  }

  // Password Recovery View (after clicking reset link in email)
  if (session && isRecoveryMode && isAuthorizedAdmin(session.user)) {
    return (
      <>
        <SeoHead
          title="Set New Administrator Password | GRSEI"
          description="Set a new password for your GRSEI administrator account."
        />
        <section className="min-h-[75vh] flex items-center justify-center bg-[#050B14] py-16 px-4">
          <div className="w-full max-w-md grsei-card-3d rounded-2xl p-8 space-y-6">
            <div className="space-y-3 text-center">
              <div className="inline-flex p-2 rounded-xl bg-white/95 mx-auto">
                <img
                  src={ORGANIZATION_INFO.logoUrl}
                  alt="GRSEI Official Logo"
                  className="w-14 h-14 object-contain"
                />
              </div>
              <h1 className="font-serif text-2xl font-semibold text-white">
                Set New Password
              </h1>
              <p className="text-sm text-slate-300">
                Enter a new password for {session.user.email}.
              </p>
            </div>

            {authError && (
              <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-sm text-red-200" role="alert">
                {authError}
              </div>
            )}

            <form onSubmit={handleCompletePasswordReset} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="new-admin-password" className="block text-sm font-medium text-slate-200">
                  New Password (min. 8 characters)
                </label>
                <input
                  id="new-admin-password"
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                />
              </div>
              <button
                type="submit"
                disabled={updatingPassword}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
              >
                {updatingPassword ? 'Saving Password...' : 'Save New Password'}
              </button>
            </form>
          </div>
        </section>
      </>
    );
  }

  // Unauthenticated Login View
  if (!session || !isAuthorizedAdmin(session.user)) {
    return (
      <>
        <SeoHead
          title="Administrator Sign In | GRSEI"
          description="Secure administrator portal for GRSEI website and media management."
        />
        <section className="min-h-[75vh] flex items-center justify-center bg-[#050B14] py-16 px-4">
          <div className="w-full max-w-md grsei-card-3d rounded-2xl p-8 space-y-6">
            <div className="space-y-3 text-center">
              <div className="inline-flex p-2 rounded-xl bg-white/95 mx-auto">
                <img
                  src={ORGANIZATION_INFO.logoUrl}
                  alt="GRSEI Official Logo"
                  className="w-14 h-14 object-contain"
                />
              </div>
              <h1 className="font-serif text-2xl font-semibold text-white">
                GRSEI Admin Dashboard
              </h1>
              <p className="text-sm text-slate-300">
                Sign in with your authorized Supabase administrator account to manage gallery media, blog news, and programmes.
              </p>
            </div>

            {authError && (
              <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-sm text-red-200" role="alert">
                {authError}
              </div>
            )}

            {authInfo && (
              <div className="p-3.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200" role="status">
                {authInfo}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-sm font-medium text-slate-200">
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="admin-password" className="block text-sm font-medium text-slate-200">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleSendResetEmail()}
                    disabled={sendingReset}
                    className="text-xs font-medium text-emerald-400 hover:underline disabled:opacity-60"
                  >
                    {sendingReset ? 'Sending reset...' : 'Forgot password?'}
                  </button>
                </div>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your Supabase password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                />
              </div>

              <button
                type="submit"
                disabled={signingIn}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] disabled:opacity-60 rounded-lg transition-colors"
              >
                {signingIn ? 'Signing In...' : 'Sign In Securely'}
              </button>
            </form>

            <div className="pt-3 border-t border-white/10 text-xs text-slate-400 space-y-1.5">
              <p>
                First time signing in or forgot password? Set or reset the password for{' '}
                <span className="font-mono text-slate-200">{AUTHORIZED_ADMIN_EMAIL}</span> in{' '}
                <strong className="text-slate-200">Supabase Dashboard → Authentication → Users</strong>, or click{' '}
                <strong className="text-slate-200">Forgot password?</strong> above.
              </p>
            </div>
          </div>
        </section>
      </>
    );
  }

  // Authenticated Admin Workspace
  return (
    <>
      <SeoHead
        title="Admin Dashboard | GRSEI"
        description="Manage GRSEI gallery media, blog news, programmes, team, partners, and donation options."
      />

      {/* Admin Top Bar */}
      <section className="bg-gradient-to-r from-[#040914] via-[#07152B] to-[#0B2245] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#F59E0B]">
              Signed in as {session.user.email}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-0.5 text-white">
              GRSEI Administration Workspace
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/news"
              className="px-3.5 py-2 text-xs sm:text-sm font-medium border border-white/20 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
            >
              View Live Blog &amp; News
            </Link>
            <Link
              to="/gallery"
              className="px-3.5 py-2 text-xs sm:text-sm font-medium border border-white/20 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
            >
              View Live Gallery
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max border-t border-white/10 pt-2">
            {[
              { id: 'media', label: 'Media & Gallery', icon: Upload },
              { id: 'content', label: 'Site Editor (Home, Media & Pages)', icon: FileText },
              { id: 'stories_team', label: 'Blog & News, Team & Partners', icon: Newspaper },
              { id: 'submissions', label: `Submissions (${submissions.length})`, icon: Inbox },
              {
                id: 'talent',
                label: `Talent Unbound (${talentCreators.filter((c) => c.status === 'pending').length} pending)`,
                icon: Award,
              },
              { id: 'payments_export', label: 'Payments, Ads & Export', icon: CreditCard },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as AdminTab)}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#F59E0B] text-white'
                      : 'border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-10 bg-[#050B14] min-h-[70vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {statusNotice && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-4 text-sm ${
                statusNotice.type === 'ok'
                  ? 'bg-emerald-950/70 border-emerald-500/35 text-emerald-200'
                  : 'bg-red-950/70 border-red-500/35 text-red-200'
              }`}
              role="status"
            >
              <span className="flex items-center gap-2">
                {statusNotice.type === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                <span>{statusNotice.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                aria-label="Dismiss notification"
                className="p-1 hover:opacity-70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 1: MEDIA & GALLERY (SUPABASE) */}
          {activeTab === 'media' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Upload / Add YouTube Panel */}
              <div className="lg:col-span-5 grsei-card-3d rounded-2xl p-6 space-y-6">
                <div className="space-y-1">
                  <h2 className="font-serif text-xl font-semibold text-white">
                    Add Media to Gallery
                  </h2>
                  <p className="text-xs text-slate-400">
                    Uploads directly to bucket <span className="font-mono text-slate-300">{STORAGE_BUCKET}</span> and table <span className="font-mono text-slate-300">{MEDIA_TABLE}</span>.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 p-1 bg-[#071122] border border-white/10 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setMediaMode('upload')}
                    className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      mediaMode === 'upload' ? 'bg-[#0072CE] text-white shadow-sm' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Upload Photo / Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaMode('youtube')}
                    className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      mediaMode === 'youtube' ? 'bg-[#0072CE] text-white shadow-sm' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Youtube className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add YouTube Video</span>
                  </button>
                </div>

                <form onSubmit={handleCreateMedia} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">Title *</label>
                    <input
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. Saturday Youth Football Session"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">
                      Programme Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    >
                      {PROGRAMME_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {mediaMode === 'upload' ? (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-slate-200">
                        Select Photo or Video File *
                      </label>
                      <input
                        ref={newMediaFileInputRef}
                        type="file"
                        accept="image/*,video/*,.mp4,.webm,.mov,.m4v"
                        onChange={(e) => setNewFile(e.target.files?.[0] || null)}
                        className="w-full text-sm text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0072CE] file:text-white hover:file:bg-[#005CA8]"
                      />
                      <p className="text-[11px] text-slate-400">
                        {newFile
                          ? `Selected: ${newFile.name} (${(newFile.size / (1024 * 1024)).toFixed(1)} MB)`
                          : 'Supports JPG, PNG, WebP photos and MP4, WebM, MOV videos (up to ~50 MB).'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-slate-200">
                        YouTube URL *
                      </label>
                      <input
                        type="url"
                        value={newYoutubeUrl}
                        onChange={(e) => setNewYoutubeUrl(e.target.value)}
                        placeholder="https://youtu.be/1mh415H4FsE"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">Description</label>
                    <textarea
                      rows={3}
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="Describe the activity or story..."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPublished}
                      onChange={(e) => setNewPublished(e.target.checked)}
                      className="w-4 h-4 rounded border-white/25 bg-[#071122] text-[#15803D]"
                    />
                    <span>Publish immediately to public website</span>
                  </label>

                  <button
                    type="submit"
                    disabled={uploadingMedia}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {uploadingMedia ? 'Saving Media...' : 'Save to GRSEI Gallery'}
                  </button>
                </form>
              </div>

              {/* Existing Records List */}
              <div className="lg:col-span-7 grsei-card-3d rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-white">
                      Supabase Media Records ({adminMedia.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Publish, unpublish, edit titles/categories, or delete items.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadAdminMedia()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Refresh</span>
                  </button>
                </div>

                {mediaLoading ? (
                  <p className="text-sm text-slate-400 py-8 text-center">Loading Supabase media...</p>
                ) : adminMedia.length === 0 ? (
                  <div className="py-12 text-center border border-dashed border-white/15 bg-[#071122] rounded-xl text-sm text-slate-300">
                    No records found in <span className="font-mono">{MEDIA_TABLE}</span> yet. Add your first photo or YouTube video on the left.
                  </div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {adminMedia.map((item) => {
                      const kind = normalizeMediaType(item);
                      const thumb =
                        kind === 'youtube'
                          ? getYouTubeThumbnailUrl(item.youtube_url)
                          : getMediaPublicUrl(item.file_path);

                      return (
                        <div
                          key={item.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="relative w-24 h-16 rounded-lg overflow-hidden bg-[#071122] border border-white/15 shrink-0">
                              {kind === 'video' && thumb ? (
                                <div className="w-full h-full bg-[#0A3161] relative flex items-center justify-center">
                                  <video
                                    src={`${thumb}#t=0.5`}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="w-full h-full object-cover"
                                  />
                                  <span
                                    className="absolute inset-0 flex items-center justify-center bg-black/25"
                                    aria-hidden="true"
                                  >
                                    <Play className="w-4 h-4 text-white fill-white/90" />
                                  </span>
                                </div>
                              ) : (
                                <ResilientImage
                                  src={thumb}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                  fallbackTitle={kind}
                                />
                              )}
                            </div>
                            <div className="min-w-0 space-y-1">
                              <p className="font-serif text-base font-semibold text-white truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-slate-400">
                                {item.category || 'Uncategorized'} · {kind} ·{' '}
                                <span
                                  className={
                                    item.published ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'
                                  }
                                >
                                  {item.published ? 'Published' : 'Unpublished'}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleTogglePublish(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                              title={item.published ? 'Unpublish' : 'Publish'}
                            >
                              {item.published ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Unpublish</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Publish</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setEditingMedia(item)}
                              className="p-2 text-slate-300 hover:text-white border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                              aria-label={`Edit ${item.title}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDeleteMedia(item)}
                              className="p-2 text-red-300 hover:bg-red-950/60 border border-red-500/35 rounded-lg"
                              aria-label={`Delete ${item.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: FULL SITE EDITOR (HOME, PHOTOS, VIDEOS, PROGRAMMES, ABOUT & CONTACT) */}
          {activeTab === 'content' && (
            <AdminSiteEditor
              cmsDraft={cmsDraft}
              setCmsDraft={setCmsDraft}
              savingCms={savingCms}
              onSave={saveCmsToServer}
              showNotice={showNotice}
            />
          )}

          {/* TAB 3: BLOG & LATEST NEWS, TEAM & PARTNERS */}
          {activeTab === 'stories_team' && (
            <div className="space-y-8">
              {/* Blog & Latest News Section */}
              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Newspaper className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
                      <h2 className="font-serif text-2xl font-semibold text-white">
                        Blog &amp; Latest News
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400">
                      Publish news articles, field stories, and event announcements with cover photos. Posts appear automatically on the News &amp; Blog page, Homepage, and Our Impact.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingCms}
                    onClick={() => void saveCmsToServer(cmsDraft)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save All News Edits</span>
                  </button>
                </div>

                {/* Publish New Blog / News Post Form */}
                <form
                  onSubmit={handleAddBlogPost}
                  className="p-5 sm:p-6 border border-white/10 rounded-xl bg-[#071122] space-y-4"
                >
                  <p className="text-sm font-semibold text-white">
                    Publish New Blog / News Article
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2 space-y-1.5">
                      <label htmlFor="new-post-title" className="block text-xs font-medium text-slate-300">
                        Article Headline *
                      </label>
                      <input
                        id="new-post-title"
                        type="text"
                        required
                        value={newPostTitle}
                        onChange={(e) => setNewPostTitle(e.target.value)}
                        placeholder="e.g. Giharo Youth Peace Cup Welcomes 12 Teams"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="new-post-cat" className="block text-xs font-medium text-slate-300">
                        Category
                      </label>
                      <select
                        id="new-post-cat"
                        value={newPostCategory}
                        onChange={(e) => setNewPostCategory(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      >
                        {NEWS_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="new-post-date" className="block text-xs font-medium text-slate-300">
                        Publish Date
                      </label>
                      <input
                        id="new-post-date"
                        type="text"
                        value={newPostDate}
                        onChange={(e) => setNewPostDate(e.target.value)}
                        placeholder="YYYY-MM-DD"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="new-post-author" className="block text-xs font-medium text-slate-300">
                        Author / Reporter
                      </label>
                      <input
                        id="new-post-author"
                        type="text"
                        value={newPostAuthor}
                        onChange={(e) => setNewPostAuthor(e.target.value)}
                        placeholder="e.g. Kwizera Sebastien"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="new-post-cover" className="block text-xs font-medium text-slate-300">
                        Cover Photo (Optional · PNG / JPG)
                      </label>
                      <input
                        ref={newPostImageInputRef}
                        id="new-post-cover"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setNewPostImageFile(e.target.files?.[0] || null)}
                        className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0072CE] file:text-white hover:file:bg-[#005CA8]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="new-post-summary" className="block text-xs font-medium text-slate-300">
                      Short Preview Summary *
                    </label>
                    <input
                      id="new-post-summary"
                      type="text"
                      required
                      value={newPostSummary}
                      onChange={(e) => setNewPostSummary(e.target.value)}
                      placeholder="1–2 sentence preview shown on news cards..."
                      className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="new-post-content" className="block text-xs font-medium text-slate-300">
                      Full Article Story *
                    </label>
                    <textarea
                      id="new-post-content"
                      rows={4}
                      required
                      value={newPostContent}
                      onChange={(e) => setNewPostContent(e.target.value)}
                      placeholder="Write the full news update or story from Giharo..."
                      className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newPostPublished}
                        onChange={(e) => setNewPostPublished(e.target.checked)}
                      />
                      <span>Publish immediately to website</span>
                    </label>

                    <button
                      type="submit"
                      disabled={savingPost}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{savingPost ? 'Publishing Post...' : 'Publish Blog / News Post'}</span>
                    </button>
                  </div>
                </form>

                {/* Existing Blog & News Articles */}
                <div className="space-y-4">
                  {cmsDraft.stories.map((story, idx) => {
                    const safeCover =
                      story.image && (isSafeHttpUrl(story.image) || story.image.startsWith('/'))
                        ? story.image
                        : null;

                    return (
                      <div
                        key={story.id}
                        className="p-5 border border-white/10 rounded-xl bg-[#071122] space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200">
                            <input
                              type="checkbox"
                              checked={story.published}
                              onChange={(e) => {
                                const updated = [...cmsDraft.stories];
                                updated[idx] = { ...story, published: e.target.checked };
                                setCmsDraft({ ...cmsDraft, stories: updated });
                              }}
                            />
                            <span>Published on website</span>
                          </label>

                          <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-white cursor-pointer underline">
                              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {uploadingStoryId === story.id
                                  ? 'Uploading...'
                                  : safeCover
                                  ? 'Change Cover Photo'
                                  : 'Add Cover Photo'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingStoryId === story.id}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleStoryImageReplace(story.id, f);
                                }}
                                className="hidden"
                              />
                            </label>
                            {safeCover && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...cmsDraft.stories];
                                  updated[idx] = { ...story, image: undefined };
                                  setCmsDraft({ ...cmsDraft, stories: updated });
                                }}
                                className="text-xs text-slate-400 hover:underline"
                              >
                                Remove Cover
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setCmsDraft({
                                  ...cmsDraft,
                                  stories: cmsDraft.stories.filter((s) => s.id !== story.id),
                                });
                              }}
                              className="text-xs text-red-400 hover:underline"
                            >
                              Delete Post
                            </button>
                          </div>
                        </div>

                        {safeCover && (
                          <div className="w-44 h-24 rounded-lg overflow-hidden border border-white/15 bg-[#050B14]">
                            <img
                              src={safeCover}
                              alt={story.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <input
                            type="text"
                            value={story.title}
                            onChange={(e) => {
                              const updated = [...cmsDraft.stories];
                              updated[idx] = { ...story, title: e.target.value };
                              setCmsDraft({ ...cmsDraft, stories: updated });
                            }}
                            placeholder="Article headline"
                            className="md:col-span-2 px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                          <input
                            type="text"
                            value={story.category}
                            onChange={(e) => {
                              const updated = [...cmsDraft.stories];
                              updated[idx] = { ...story, category: e.target.value };
                              setCmsDraft({ ...cmsDraft, stories: updated });
                            }}
                            placeholder="Category"
                            className="px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                          <input
                            type="text"
                            value={story.date}
                            onChange={(e) => {
                              const updated = [...cmsDraft.stories];
                              updated[idx] = { ...story, date: e.target.value };
                              setCmsDraft({ ...cmsDraft, stories: updated });
                            }}
                            placeholder="Date"
                            className="px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>

                        <input
                          type="text"
                          value={story.author || ''}
                          onChange={(e) => {
                            const updated = [...cmsDraft.stories];
                            updated[idx] = { ...story, author: e.target.value };
                            setCmsDraft({ ...cmsDraft, stories: updated });
                          }}
                          placeholder="Author name (optional)"
                          className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                        />

                        <input
                          type="text"
                          value={story.summary}
                          onChange={(e) => {
                            const updated = [...cmsDraft.stories];
                            updated[idx] = { ...story, summary: e.target.value };
                            setCmsDraft({ ...cmsDraft, stories: updated });
                          }}
                          placeholder="Short summary"
                          className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                        />

                        <textarea
                          rows={3}
                          value={story.content}
                          onChange={(e) => {
                            const updated = [...cmsDraft.stories];
                            updated[idx] = { ...story, content: e.target.value };
                            setCmsDraft({ ...cmsDraft, stories: updated });
                          }}
                          placeholder="Full article narrative"
                          className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Team Section Management */}
              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-white">
                      Team Members (About GRSEI Page)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Add or update leadership and programme coordinators displayed on the About page.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const member: TeamMember = {
                          id: `team-${Date.now()}`,
                          name: 'New Team Member',
                          role: 'Programme Coordinator',
                          bio: 'Brief role description and community background.',
                        };
                        setCmsDraft({
                          ...cmsDraft,
                          team: [...cmsDraft.team, member],
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Team Member</span>
                    </button>
                    <button
                      type="button"
                      disabled={savingCms}
                      onClick={() => void saveCmsToServer(cmsDraft)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Save Team</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cmsDraft.team.map((member, idx) => (
                    <div
                      key={member.id}
                      className="p-5 border border-white/10 rounded-xl bg-[#071122] space-y-3"
                    >
                      <div className="flex justify-between items-center gap-3">
                        <div className="flex items-center gap-3">
                          {member.photoUrl && (
                            <div className="w-11 h-11 rounded-lg overflow-hidden border border-white/15 bg-[#050B14] shrink-0">
                              <ResilientImage
                                src={member.photoUrl}
                                alt={member.name}
                                className="w-full h-full object-cover"
                                fallbackTitle={member.name}
                              />
                            </div>
                          )}
                          <span className="text-xs font-mono text-slate-400">Member #{idx + 1}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-white cursor-pointer underline">
                            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {uploadingTeamId === member.id
                                ? 'Uploading...'
                                : member.photoUrl
                                ? 'Change Photo'
                                : 'Upload Photo'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleTeamPhotoUpload(member.id, f);
                              }}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setCmsDraft({
                                ...cmsDraft,
                                team: cmsDraft.team.filter((m) => m.id !== member.id),
                              })
                            }
                            className="text-xs text-red-400 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={member.name}
                        onChange={(e) => {
                          const updated = [...cmsDraft.team];
                          updated[idx] = { ...member, name: e.target.value };
                          setCmsDraft({ ...cmsDraft, team: updated });
                        }}
                        placeholder="Full name"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                      <input
                        type="text"
                        value={member.role}
                        onChange={(e) => {
                          const updated = [...cmsDraft.team];
                          updated[idx] = { ...member, role: e.target.value };
                          setCmsDraft({ ...cmsDraft, team: updated });
                        }}
                        placeholder="Role title"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                      <input
                        type="email"
                        value={member.email || ''}
                        onChange={(e) => {
                          const updated = [...cmsDraft.team];
                          updated[idx] = { ...member, email: e.target.value };
                          setCmsDraft({ ...cmsDraft, team: updated });
                        }}
                        placeholder="Optional email"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        value={member.bio}
                        onChange={(e) => {
                          const updated = [...cmsDraft.team];
                          updated[idx] = { ...member, bio: e.target.value };
                          setCmsDraft({ ...cmsDraft, team: updated });
                        }}
                        placeholder="Short bio"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Partners & Collaborators Management */}
              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Handshake className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                      <h2 className="font-serif text-2xl font-semibold text-white">
                        Partners &amp; Collaborators
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400">
                      Add partner or collaborating organizations with their logo, name, and background history. Displayed on the Home and Partner With Us pages.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingCms}
                    onClick={() => void saveCmsToServer(cmsDraft)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save All Partners</span>
                  </button>
                </div>

                {/* Quick Add Partner Form */}
                <form
                  onSubmit={handleAddPartner}
                  className="p-5 sm:p-6 border border-white/10 rounded-xl bg-[#071122] space-y-4"
                >
                  <p className="text-sm font-semibold text-white">
                    Add New Partner or Collaborator
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="new-partner-name" className="block text-xs font-medium text-slate-300">
                        Organization Name *
                      </label>
                      <input
                        id="new-partner-name"
                        type="text"
                        required
                        value={newPartnerName}
                        onChange={(e) => setNewPartnerName(e.target.value)}
                        placeholder="e.g. SSCN"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="new-partner-sector" className="block text-xs font-medium text-slate-300">
                        Relationship / Focus Area
                      </label>
                      <input
                        id="new-partner-sector"
                        type="text"
                        value={newPartnerSector}
                        onChange={(e) => setNewPartnerSector(e.target.value)}
                        placeholder="e.g. Official Partner & Collaborator"
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="new-partner-status" className="block text-xs font-medium text-slate-300">
                        Partnership Classification
                      </label>
                      <select
                        id="new-partner-status"
                        value={newPartnerStatus}
                        onChange={(e) =>
                          setNewPartnerStatus(
                            e.target.value as 'confirmed' | 'prospective' | 'umbrella-history'
                          )
                        }
                        className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
                      >
                        <option value="confirmed">Confirmed Partner</option>
                        <option value="prospective">Prospective / Alignment Network</option>
                        <option value="umbrella-history">Former Umbrella Entity</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="new-partner-logo" className="block text-xs font-medium text-slate-300">
                        Organization Logo (PNG / JPG)
                      </label>
                      <input
                        ref={newPartnerLogoInputRef}
                        id="new-partner-logo"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setNewPartnerLogoFile(e.target.files?.[0] || null)}
                        className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0072CE] file:text-white hover:file:bg-[#005CA8]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="new-partner-history" className="block text-xs font-medium text-slate-300">
                      History &amp; Background of the Organization *
                    </label>
                    <textarea
                      id="new-partner-history"
                      rows={3}
                      required
                      value={newPartnerHistory}
                      onChange={(e) => setNewPartnerHistory(e.target.value)}
                      placeholder="Write the history of this organization and how they collaborate with GRSEI..."
                      className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingPartner}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>{savingPartner ? 'Uploading & Saving...' : 'Add Partner / Collaborator'}</span>
                  </button>
                </form>

                {/* Existing Partners List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cmsDraft.partners.map((partner, idx) => {
                    const safeLogo =
                      partner.logoUrl &&
                      (isSafeHttpUrl(partner.logoUrl) || partner.logoUrl.startsWith('/'))
                        ? partner.logoUrl
                        : null;

                    return (
                      <div
                        key={partner.id}
                        className="p-5 border border-white/10 rounded-xl bg-[#071122] space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-lg border border-white/15 bg-white/95 flex items-center justify-center overflow-hidden shrink-0 p-1">
                              {safeLogo ? (
                                <img
                                  src={safeLogo}
                                  alt={`${partner.name} logo`}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Handshake className="w-5 h-5 text-slate-500" aria-hidden="true" />
                              )}
                            </div>
                            <div className="space-y-1">
                              <span className="text-xs font-mono text-slate-400">
                                Partner #{idx + 1}
                              </span>
                              <div>
                                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-emerald-300 cursor-pointer underline">
                                  <Upload className="w-3 h-3" aria-hidden="true" />
                                  <span>
                                    {uploadingPartnerId === partner.id
                                      ? 'Uploading logo...'
                                      : safeLogo
                                      ? 'Change Logo'
                                      : 'Upload Logo'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    disabled={uploadingPartnerId === partner.id}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) void handlePartnerLogoReplace(partner.id, f);
                                    }}
                                    className="hidden"
                                  />
                                </label>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setCmsDraft({
                                ...cmsDraft,
                                partners: cmsDraft.partners.filter((p) => p.id !== partner.id),
                              })
                            }
                            className="text-xs text-red-400 hover:underline shrink-0"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-slate-400">
                              Organization Name
                            </label>
                            <input
                              type="text"
                              value={partner.name}
                              onChange={(e) => {
                                const updated = [...cmsDraft.partners];
                                updated[idx] = { ...partner, name: e.target.value };
                                setCmsDraft({ ...cmsDraft, partners: updated });
                              }}
                              placeholder="Organization name"
                              className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-slate-400">
                              Sector / Relationship
                            </label>
                            <input
                              type="text"
                              value={partner.sector}
                              onChange={(e) => {
                                const updated = [...cmsDraft.partners];
                                updated[idx] = { ...partner, sector: e.target.value };
                                setCmsDraft({ ...cmsDraft, partners: updated });
                              }}
                              placeholder="Sector or partnership role"
                              className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-slate-400">
                              Classification
                            </label>
                            <select
                              value={partner.relationshipStatus || 'confirmed'}
                              onChange={(e) => {
                                const updated = [...cmsDraft.partners];
                                updated[idx] = {
                                  ...partner,
                                  relationshipStatus: e.target.value as
                                    | 'confirmed'
                                    | 'prospective'
                                    | 'umbrella-history',
                                };
                                setCmsDraft({ ...cmsDraft, partners: updated });
                              }}
                              className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
                            >
                              <option value="confirmed">Confirmed Partner</option>
                              <option value="prospective">Prospective Network</option>
                              <option value="umbrella-history">Former Umbrella Entity</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-medium text-slate-400">
                            History &amp; Background
                          </label>
                          <textarea
                            rows={3}
                            value={partner.relationshipNote}
                            onChange={(e) => {
                              const updated = [...cmsDraft.partners];
                              updated[idx] = { ...partner, relationshipNote: e.target.value };
                              setCmsDraft({ ...cmsDraft, partners: updated });
                            }}
                            placeholder="Organization history and background..."
                            className="w-full px-3 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CONTACT, PARTNERSHIP & NEWSLETTER SUBMISSIONS */}
          {activeTab === 'submissions' && (() => {
            const newsletterSubscribers = submissions.filter((s) => s.type === 'newsletter');
            const inquirySubmissions = submissions.filter((s) => s.type !== 'newsletter');
            const filteredSubmissions =
              submissionFilter === 'newsletter'
                ? newsletterSubscribers
                : submissionFilter === 'inquiries'
                ? inquirySubmissions
                : submissions;
            const subscriberEmails = Array.from(
              new Set(newsletterSubscribers.map((s) => s.email.toLowerCase()))
            );

            return (
              <div className="space-y-8">
                <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif text-2xl font-semibold text-white">
                        Inbox: Contact, Partnerships &amp; Newsletter
                      </h2>
                      <p className="text-xs text-slate-400">
                        Messages and newsletter subscribers forwarded to your GRSEI email addresses.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadSubmissions(session.access_token)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {emailRelayStatus && (
                    <div
                      className={`p-4 rounded-xl border text-xs leading-relaxed flex items-start gap-3 ${
                        emailRelayStatus.configured
                          ? 'bg-emerald-950/60 border-emerald-500/35 text-emerald-200'
                          : 'bg-amber-950/60 border-amber-500/35 text-amber-200'
                      }`}
                    >
                      <Mail className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1">
                        {emailRelayStatus.configured ? (
                          <>
                            <p className="font-semibold">
                              Automatic Email Forwarding Active ({emailRelayStatus.channel.toUpperCase()})
                            </p>
                            <p>
                              New Contact, Partnership, and Newsletter signups are forwarded immediately to:{' '}
                              <span className="font-mono">{emailRelayStatus.recipients.join(', ')}</span>.
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-semibold">
                              Direct Email Forwarding Waiting for SMTP / Resend Secrets
                            </p>
                            <p>
                              Inquiries and subscribers are saved here in your Admin Inbox immediately. Configure{' '}
                              <span className="font-mono">SMTP_HOST</span>, <span className="font-mono">SMTP_USER</span>, and{' '}
                              <span className="font-mono">SMTP_PASS</span> to enable automatic email forwarding.
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Newsletter Broadcast Panel */}
                  <div className="p-5 sm:p-6 border border-white/10 rounded-xl bg-[#071122] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-white">
                          Send Message to Newsletter Subscribers ({subscriberEmails.length})
                        </h3>
                        <p className="text-xs text-slate-300">
                          Send an update directly from GRSEI via batched BCC (supports 200+ subscribers while keeping emails private).
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowSubscriberImport((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#040914] bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-lg transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{showSubscriberImport ? 'Close Import' : 'Add / Import Subscribers'}</span>
                        </button>
                        {subscriberEmails.length > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(subscriberEmails.join(', '));
                                showNotice('ok', 'Copied all subscriber email addresses.');
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-slate-100 bg-[#0D1B33] border border-white/15 rounded-lg hover:bg-white/10"
                            >
                              Copy All Emails
                            </button>
                            {subscriberEmails.length <= 40 && (
                              <a
                                href={`mailto:${ORGANIZATION_INFO.generalEmail}?bcc=${encodeURIComponent(
                                  subscriberEmails.join(',')
                                )}&subject=${encodeURIComponent('GRSEI Community Update')}`}
                                className="px-3 py-1.5 text-xs font-medium text-slate-100 bg-[#0D1B33] border border-white/15 rounded-lg hover:bg-white/10"
                              >
                                Open in Gmail / Mail App
                              </a>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {showSubscriberImport && (
                      <form
                        onSubmit={handleImportSubscribers}
                        className="p-4 rounded-xl bg-[#050B14] border border-white/12 space-y-3"
                      >
                        <div className="space-y-1">
                          <label
                            htmlFor="bulk-subscriber-import"
                            className="block text-xs font-semibold text-white"
                          >
                            Add or Import Newsletter Subscribers (up to 500 emails per batch)
                          </label>
                          <p className="text-[11px] text-slate-400">
                            Paste email addresses separated by lines or commas (e.g. <span className="font-mono">partner@org.org</span> or <span className="font-mono">Jane Doe &lt;jane@org.org&gt;</span>). Duplicates are skipped automatically.
                          </p>
                        </div>
                        <textarea
                          id="bulk-subscriber-import"
                          rows={4}
                          value={subscriberImportText}
                          onChange={(e) => setSubscriberImportText(e.target.value)}
                          placeholder={'info@partner1.org\nsponsorship@partner2.org, contact@partner3.org'}
                          className="w-full px-3.5 py-2 text-xs font-mono bg-[#071122] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={importingSubscribers}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] disabled:opacity-50 rounded-lg transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {importingSubscribers ? 'Adding Subscribers...' : 'Add Subscribers to List'}
                            </span>
                          </button>
                        </div>
                      </form>
                    )}

                    <form onSubmit={handleSendNewsletterBroadcast} className="space-y-3">
                      <input
                        type="text"
                        value={broadcastSubject}
                        onChange={(e) => setBroadcastSubject(e.target.value)}
                        placeholder="Newsletter Subject (e.g. Giharo Youth Tournament & Monthly Update)"
                        className="w-full px-3.5 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                      <textarea
                        rows={5}
                        value={broadcastMessage}
                        onChange={(e) => setBroadcastMessage(e.target.value)}
                        placeholder="Write your newsletter message to send to all subscribed supporters..."
                        className="w-full px-3.5 py-2 text-sm bg-[#050B14] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={sendingBroadcast || subscriberEmails.length === 0}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {sendingBroadcast
                            ? 'Sending Update...'
                            : `Send Email Update (${subscriberEmails.length})`}
                        </span>
                      </button>
                    </form>
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
                    <button
                      type="button"
                      onClick={() => setSubmissionFilter('all')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                        submissionFilter === 'all'
                          ? 'bg-[#0072CE] text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      All ({submissions.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubmissionFilter('inquiries')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                        submissionFilter === 'inquiries'
                          ? 'bg-[#0072CE] text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Contact &amp; Partnerships ({inquirySubmissions.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubmissionFilter('newsletter')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                        submissionFilter === 'newsletter'
                          ? 'bg-[#0072CE] text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Newsletter Subscribers ({newsletterSubscribers.length})
                    </button>
                  </div>

                  {submissionsLoading ? (
                    <p className="text-sm text-slate-400 py-8 text-center">Loading submissions...</p>
                  ) : filteredSubmissions.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-white/15 bg-[#071122] rounded-xl text-sm text-slate-300">
                      No entries found in this category yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredSubmissions.map((sub) => (
                        <div
                          key={sub.id}
                          className={`p-5 rounded-xl border space-y-2.5 ${
                            sub.reviewed ? 'bg-[#060E1C] border-white/10' : 'bg-[#071122] border-[#38BDF8]/30'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-medium text-slate-400">
                              {sub.type === 'partnership'
                                ? 'Partnership Inquiry'
                                : sub.type === 'newsletter'
                                ? 'Newsletter Subscriber'
                                : 'Contact Message'}{' '}
                              · {new Date(sub.createdAt).toLocaleString()} ·{' '}
                              <span className={sub.reviewed ? 'text-slate-400' : 'text-emerald-400 font-semibold'}>
                                {sub.reviewed ? 'Reviewed' : 'New'}
                              </span>
                              {' · '}
                              <span className={sub.emailDelivered ? 'text-emerald-400' : 'text-slate-400'}>
                                {sub.emailDelivered ? `Email Sent (${sub.emailChannel || 'smtp'})` : 'Admin Inbox Only'}
                              </span>
                            </p>
                            <div className="flex items-center gap-2">
                              <a
                                href={`mailto:${sub.email}?subject=${encodeURIComponent(
                                  sub.type === 'newsletter' ? 'GRSEI Update' : `Re: ${sub.subject}`
                                )}`}
                                className="px-2.5 py-1 text-xs font-medium text-slate-100 border border-white/15 rounded-md bg-[#050B14] hover:bg-white/10"
                              >
                                {sub.type === 'newsletter' ? 'Email Subscriber' : 'Reply via Email'}
                              </a>
                              <button
                                type="button"
                                onClick={() => void handleMarkSubmissionReviewed(sub)}
                                className="px-2.5 py-1 text-xs font-medium text-slate-200 border border-white/15 rounded-md bg-[#050B14] hover:bg-white/10"
                              >
                                {sub.reviewed ? 'Mark Unread' : 'Mark Reviewed'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteSubmission(sub)}
                                className="px-2.5 py-1 text-xs font-medium text-red-300 border border-red-500/35 rounded-md bg-[#050B14] hover:bg-red-950/60"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <h3 className="font-serif text-lg font-semibold text-white">
                            {sub.subject}
                          </h3>
                          <p className="text-xs text-slate-300">
                            From: <strong className="text-white">{sub.name}</strong> ({sub.email})
                            {sub.organization ? ` · ${sub.organization} (${sub.organizationType || ''})` : ''}
                          </p>
                          <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line pt-1">
                            {sub.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* TAB 5: PAYMENTS CONFIG & ZIP PROJECT EXPORT */}
          {activeTab === 'payments_export' && (
            <div className="space-y-8">
              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-white">
                      GlobalGiving Official Donation Integration
                    </h2>
                    <p className="text-xs text-slate-400 max-w-2xl">
                      GlobalGiving Project ID 80457 (<em>Hope Through Sports Empower Refugee Children</em>) is the sole official donation provider across the GRSEI website. All payment cards are processed exclusively by GlobalGiving—GRSEI never stores payment credentials or fabricates totals.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={ggTesting}
                    onClick={() => void handleTestGlobalGivingIntegration()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${ggTesting ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{ggTesting ? 'Testing Live Feed...' : 'Test GlobalGiving Integration'}</span>
                  </button>
                </div>

                {/* Verified Integration Configuration Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Provider &amp; Project ID
                    </p>
                    <p className="text-sm font-semibold text-white">
                      GlobalGiving · Project ID:{' '}
                      <span className="font-mono text-emerald-400">{ORGANIZATION_INFO.globalGivingProjectId}</span>
                    </p>
                    <p className="text-xs text-slate-300">{ORGANIZATION_INFO.globalGivingProjectName}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Official Project URL
                    </p>
                    <a
                      href={ORGANIZATION_INFO.globalGivingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#38BDF8] hover:underline break-all inline-flex items-center gap-1"
                    >
                      <span>{ORGANIZATION_INFO.globalGivingUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                    <p className="text-[11px] font-mono text-slate-400">
                      Short URL: {ORGANIZATION_INFO.globalGivingShortUrl}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Monthly Recurring URL
                    </p>
                    <a
                      href={ORGANIZATION_INFO.globalGivingMonthlyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#38BDF8] hover:underline break-all inline-flex items-center gap-1"
                    >
                      <span>{ORGANIZATION_INFO.globalGivingMonthlyUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Donation Form Status
                    </p>
                    <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Active (Homepage &amp; /donate)</span>
                    </p>
                    <p className="text-[11px] text-slate-300 font-mono break-all">
                      POST {ORGANIZATION_INFO.globalGivingCartEndpoint} · ONCE &amp; MONTH · $10–$85,000 USD
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Widget Integration Status
                    </p>
                    <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Active on /donate (Isolated iframe + Blocked Fallback)</span>
                    </p>
                    <p className="text-[11px] text-slate-300 font-mono break-all">
                      {ORGANIZATION_INFO.globalGivingWidgetScriptUrl} · {`{ "projectids": "${ORGANIZATION_INFO.globalGivingProjectId}" }`}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Last Integration Test Status
                    </p>
                    <p
                      className={`text-xs font-semibold flex items-center gap-1.5 ${
                        ggTestResult.status === 'ok'
                          ? 'text-emerald-400'
                          : ggTestResult.status === 'blocked'
                          ? 'text-amber-300'
                          : 'text-slate-200'
                      }`}
                    >
                      {ggTestResult.status === 'ok' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : ggTestResult.status === 'blocked' ? (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : null}
                      <span>
                        {ggTestResult.status === 'ok'
                          ? `Verified at ${ggTestResult.testedAt}`
                          : ggTestResult.status === 'blocked'
                          ? `Browser/Network Warning at ${ggTestResult.testedAt}`
                          : 'Ready to test'}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{ggTestResult.message}</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-[#38BDF8]/25 bg-[#071122] flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5 text-xs text-slate-300">
                    <p className="font-semibold text-white">
                      Official GlobalGiving Donate Button &amp; Live Page Preview
                    </p>
                    <p className="text-slate-300">
                      All public Donate buttons, Homepage checkout card, and Footer links direct supporters to Project #{ORGANIZATION_INFO.globalGivingProjectId}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={ORGANIZATION_INFO.globalGivingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block rounded-lg bg-white/95 p-1.5 hover:opacity-90 transition-opacity"
                    >
                      <img
                        src={ORGANIZATION_INFO.globalGivingButtonImageUrl}
                        alt="Donate Now"
                        className="h-9 w-auto"
                        loading="lazy"
                      />
                    </a>
                    <Link
                      to="/donate"
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0D1B33] border border-white/15 hover:border-[#38BDF8] rounded-lg"
                    >
                      View Live /donate Page
                    </Link>
                  </div>
                </div>
              </div>

              {/* Google Ads & Google Ad Grant Conversion Tags */}
              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-white">
                      Google Tag Manager &amp; Ad Grant Tags
                    </h2>
                    <p className="text-xs text-slate-400 max-w-2xl">
                      Google Tag Manager (<code className="text-sky-300">GTM-W7MP2G9M</code>) is installed once in <code className="text-sky-300">index.html</code> with Consent Mode v2 defaults and loads Google Ad Grants account <code className="text-sky-300">AW-18595148019</code>. Public route visits record standard <code className="text-sky-300">page_view</code> events without artificial page-view conversions, Contact form submissions fire the Contact conversion (<code className="text-sky-300">bIEPCLegt8QdEPPh7aJF</code>) only after confirmed email delivery, and other labels remain optional until configured in Google Ads.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingCms}
                    onClick={() =>
                      void saveCmsToServer({
                        ...cmsDraft,
                        googleAds: {
                          ...(cmsDraft.googleAds || resolveGoogleAdsConfig()),
                          googleAdsId: (
                            cmsDraft.googleAds?.googleAdsId ||
                            resolveGoogleAdsConfig().googleAdsId
                          ).trim(),
                        },
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save Google Tags</span>
                  </button>
                </div>

                {(() => {
                  const adsDraft = cmsDraft.googleAds ?? resolveGoogleAdsConfig();
                  const updateAdsField = (
                    field: keyof NonNullable<CmsState['googleAds']>,
                    val: string
                  ) => {
                    setCmsDraft({
                      ...cmsDraft,
                      googleAds: {
                        ...adsDraft,
                        [field]: val,
                      },
                    });
                  };

                  const hasValidAds = isValidGoogleAdsId(adsDraft.googleAdsId);
                  const hasValidGa = isValidGaMeasurementId(adsDraft.gaMeasurementId);

                  return (
                    <div className="space-y-5">
                      <div className="p-4 rounded-xl bg-[#071122] border border-white/10 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3">
                        <span>
                          Tag Status:{' '}
                          <strong className={hasValidAds || hasValidGa ? 'text-emerald-400' : 'text-[#F59E0B]'}>
                            {hasValidAds || hasValidGa
                              ? `Active (${[hasValidAds ? adsDraft.googleAdsId.toUpperCase() : '', hasValidGa ? adsDraft.gaMeasurementId?.toUpperCase() : ''].filter(Boolean).join(' + ')})`
                              : 'Awaiting your Google Ads Tag ID (AW-...)'}
                          </strong>
                        </span>
                        <span className="text-slate-400">
                          Google Tag Manager GTM-W7MP2G9M (with AW-18595148019) is installed in index.html.
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label htmlFor="gads-id" className="block text-xs font-medium text-slate-300">
                            Google Ads Conversion ID (AW-...)
                          </label>
                          <input
                            id="gads-id"
                            type="text"
                            value={adsDraft.googleAdsId || ''}
                            onChange={(e) => updateAdsField('googleAdsId', e.target.value)}
                            placeholder="AW-18595148019"
                            className="w-full px-3 py-2 text-sm font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label htmlFor="ga4-id" className="block text-xs font-medium text-slate-300">
                            Google Analytics 4 ID (Optional, G-...)
                          </label>
                          <input
                            id="ga4-id"
                            type="text"
                            value={adsDraft.gaMeasurementId || ''}
                            onChange={(e) => updateAdsField('gaMeasurementId', e.target.value)}
                            placeholder="G-XXXXXXXXXX"
                            className="w-full px-3 py-2 text-sm font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                        <div className="space-y-1">
                          <label htmlFor="gads-pageview-label" className="block text-[11px] font-medium text-slate-400">
                            Page View Conversion Label
                          </label>
                          <input
                            id="gads-pageview-label"
                            type="text"
                            value={adsDraft.pageViewLabel || ''}
                            onChange={(e) => updateAdsField('pageViewLabel', e.target.value)}
                            placeholder="Optional verified label"
                            className="w-full px-2.5 py-2 text-xs font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="gads-contact-label" className="block text-[11px] font-medium text-slate-400">
                            Contact Submit Label
                          </label>
                          <input
                            id="gads-contact-label"
                            type="text"
                            value={adsDraft.contactLabel || ''}
                            onChange={(e) => updateAdsField('contactLabel', e.target.value)}
                            placeholder="bIEPCLegt8QdEPPh7aJF"
                            className="w-full px-2.5 py-2 text-xs font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="gads-donation-label" className="block text-[11px] font-medium text-slate-400">
                            Donation Label
                          </label>
                          <input
                            id="gads-donation-label"
                            type="text"
                            value={adsDraft.donationLabel || ''}
                            onChange={(e) => updateAdsField('donationLabel', e.target.value)}
                            placeholder="Optional label"
                            className="w-full px-2.5 py-2 text-xs font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="gads-partner-label" className="block text-[11px] font-medium text-slate-400">
                            Partnership Label
                          </label>
                          <input
                            id="gads-partner-label"
                            type="text"
                            value={adsDraft.partnerLabel || ''}
                            onChange={(e) => updateAdsField('partnerLabel', e.target.value)}
                            placeholder="Optional label"
                            className="w-full px-2.5 py-2 text-xs font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="gads-newsletter-label" className="block text-[11px] font-medium text-slate-400">
                            Newsletter Label
                          </label>
                          <input
                            id="gads-newsletter-label"
                            type="text"
                            value={adsDraft.newsletterLabel || ''}
                            onChange={(e) => updateAdsField('newsletterLabel', e.target.value)}
                            placeholder="Optional label"
                            className="w-full px-2.5 py-2 text-xs font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="gads-talent-label" className="block text-[11px] font-medium text-slate-400">
                            Talent Unbound Label
                          </label>
                          <input
                            id="gads-talent-label"
                            type="text"
                            value={adsDraft.talentLabel || ''}
                            onChange={(e) => updateAdsField('talentLabel', e.target.value)}
                            placeholder="Optional label"
                            className="w-full px-2.5 py-2 text-xs font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="grsei-card-3d text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <h2 className="font-serif text-2xl font-semibold text-white">
                    Download Website Build &amp; Deployment Packages
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Use <strong className="text-white">Cloudflare Static ZIP</strong> for Cloudflare Pages Direct Upload (already compiled, no TypeScript files), or <strong className="text-white">Full Source ZIP</strong> for GitHub, Render, or Railway with Node.js SMTP email support.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <a
                    href="/api/export-static-zip"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Cloudflare Static ZIP (dist)</span>
                  </a>
                  <a
                    href="/api/export-zip"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Full Source ZIP</span>
                  </a>
                  <Link
                    to="/deployment"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-white/20 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                  >
                    <span>Deployment Guide</span>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: TALENT UNBOUND CREATOR VERIFICATION & POSTS */}
          {activeTab === 'talent' && (
            <div className="space-y-8">
              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-white">
                      Talent Unbound Creator Verification ({talentCreators.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Review each creator&apos;s two social media links within 15 minutes – 4 hours and verify them so they can post photos and videos.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link
                      to="/talent-unbound"
                      className="px-3.5 py-2 text-xs font-semibold text-sky-300 border border-sky-400/35 rounded-lg bg-[#071122] hover:bg-sky-950/50 transition-colors"
                    >
                      Open Talent Unbound
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        void loadTalentAdmin(session.access_token);
                        void fetchAuthProviderStatus().then(setAuthProviders);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#071122] border border-white/15 rounded-lg hover:bg-white/10 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Live Supabase Auth Provider & Database Status */}
                <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-white">Live Sign-In Providers:</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 font-medium">
                      Email &amp; Password: Active
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border font-medium ${
                        authProviders.google
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-950/60 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      Google / Gmail: {authProviders.google ? 'Active' : 'Disabled in Supabase'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border font-medium ${
                        authProviders.facebook
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-950/60 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      Facebook: {authProviders.facebook ? 'Active' : 'Disabled in Supabase'}
                    </span>
                  </div>
                  {(!authProviders.google || !authProviders.facebook) && (
                    <p className="text-slate-300 leading-relaxed">
                      To activate Gmail &amp; Facebook sign-in: open{' '}
                      <strong className="text-white">Supabase Dashboard → Authentication → Sign In / Providers</strong>, turn ON{' '}
                      <strong className="text-white">Google</strong> and <strong className="text-white">Facebook</strong> with your OAuth Client ID &amp; Secret, and add{' '}
                      <code className="bg-[#050B14] text-sky-300 px-1.5 py-0.5 rounded border border-white/15">
                        https://www.grseirefugeesports.org/talent-unbound
                      </code>{' '}
                      under <strong className="text-white">Authentication → URL Configuration → Redirect URLs</strong>.
                    </p>
                  )}
                  {!talentTablesReady && (
                    <p className="text-amber-300 font-medium">
                      Note: Supabase tables <code className="bg-[#050B14] px-1 py-0.5 rounded border border-white/15">talent_creators</code> and <code className="bg-[#050B14] px-1 py-0.5 rounded border border-white/15">talent_posts</code> are not created yet — creator accounts still sign up via Supabase Auth, and running the Talent Unbound SQL migration enables full public moderation on Cloudflare.
                    </p>
                  )}
                </div>

                {talentLoading ? (
                  <p className="text-sm text-slate-400 py-6 text-center">
                    Loading Talent Unbound applications...
                  </p>
                ) : talentCreators.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-white/20 rounded-xl text-sm text-slate-400 bg-[#071122]/50">
                    No Talent Unbound creator registrations yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {talentCreators.map((creator) => (
                      <div
                        key={creator.id}
                        className="p-5 border border-white/10 rounded-xl bg-[#071122] space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-slate-400">
                              {creator.category} · {creator.authProvider.toUpperCase()} · {creator.level} ({creator.referralCount} invited)
                            </p>
                            <h3 className="font-serif text-lg font-semibold text-white">
                              {creator.fullName}
                              {creator.stageName ? ` (${creator.stageName})` : ''}
                            </h3>
                            <p className="text-xs text-slate-300">
                              {creator.email} · Code: <span className="font-mono text-sky-300">{creator.referralCode}</span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded border ${
                                creator.status === 'approved'
                                  ? 'text-emerald-300 bg-emerald-950/60 border-emerald-500/40'
                                  : creator.status === 'rejected'
                                  ? 'text-red-300 bg-red-950/60 border-red-500/40'
                                  : 'text-amber-300 bg-amber-950/60 border-amber-500/40'
                              }`}
                            >
                              {creator.status.toUpperCase()}
                            </span>

                            {creator.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch(
                                    `/api/admin/talent/creators/${encodeURIComponent(creator.id)}`,
                                    {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        Authorization: `Bearer ${session.access_token}`,
                                      },
                                      body: JSON.stringify({ status: 'approved' }),
                                    }
                                  );
                                  if (res.ok) {
                                    showNotice(
                                      'ok',
                                      `${creator.fullName} is now verified and has been notified by email.`
                                    );
                                    void loadTalentAdmin(session.access_token);
                                  } else if (
                                    isBackendUnavailableStatus(res.status) &&
                                    (await updateCreatorStatusInSupabase(creator.id, 'approved'))
                                  ) {
                                    void fetch('/api/talent/notify-approval', {
                                      method: 'POST',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        Authorization: `Bearer ${session.access_token}`,
                                      },
                                      body: JSON.stringify({
                                        email: creator.email,
                                        fullName: creator.fullName,
                                        referralCode: creator.referralCode,
                                      }),
                                    }).catch(() => undefined);
                                    showNotice('ok', `${creator.fullName} is now verified.`);
                                    void loadTalentAdmin(session.access_token);
                                  }
                                }}
                                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                              >
                                Approve &amp; Verify
                              </button>
                            )}

                            {creator.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch(
                                    `/api/admin/talent/creators/${encodeURIComponent(creator.id)}`,
                                    {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        Authorization: `Bearer ${session.access_token}`,
                                      },
                                      body: JSON.stringify({ status: 'rejected' }),
                                    }
                                  );
                                  if (
                                    res.ok ||
                                    (isBackendUnavailableStatus(res.status) &&
                                      (await updateCreatorStatusInSupabase(creator.id, 'rejected')))
                                  ) {
                                    showNotice('ok', `${creator.fullName} marked as rejected.`);
                                    void loadTalentAdmin(session.access_token);
                                  }
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-red-300 border border-red-500/35 bg-red-950/30 hover:bg-red-950/60 rounded-lg transition-colors"
                              >
                                Reject
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-[#050B14] p-3 rounded-lg border border-white/10 text-slate-300">
                          <p className="truncate">
                            <strong className="text-slate-200">Social 1:</strong>{' '}
                            <a
                              href={creator.socialLink1}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sky-300 hover:underline"
                            >
                              {creator.socialLink1}
                            </a>
                          </p>
                          <p className="truncate">
                            <strong className="text-slate-200">Social 2:</strong>{' '}
                            <a
                              href={creator.socialLink2}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sky-300 hover:underline"
                            >
                              {creator.socialLink2}
                            </a>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Permanent Pioneers & Featured Content Creators CMS Manager */}
              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <h3 className="font-serif text-2xl font-semibold text-white">
                      Talent Unbound Content Creators &amp; History ({activeTalentUnbound.creatorStories.length})
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Manage creator portraits, biographies, verified social links, and featured creators. Pioneering creators <strong className="text-[#F59E0B]">Milcash</strong> and <strong className="text-[#F59E0B]">Black Comedy</strong> remain permanently published with preserved historical milestones; current follower notes can be updated separately without altering historical records.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingCms}
                    onClick={() => void handleSaveTalentUnboundStories()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>{savingCms ? 'Saving...' : 'Save Creator Stories'}</span>
                  </button>
                </div>

                {/* Existing Creator Story Cards (Pioneers Locked + Additional Featured) */}
                <div className="space-y-5">
                  {activeTalentUnbound.creatorStories.map((story) => {
                    const socialLinks = story.verifiedSocialLinks || [];
                    return (
                      <div
                        key={story.id}
                        className="p-5 rounded-xl bg-[#071122] border border-white/12 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#050B14] border border-white/15 shrink-0 flex items-center justify-center">
                              {story.photoUrl ? (
                                <ResilientImage
                                  src={story.photoUrl}
                                  alt={story.name}
                                  className="w-full h-full object-cover"
                                  fallbackTitle={story.name}
                                />
                              ) : (
                                <Camera className="w-6 h-6 text-slate-500" aria-hidden="true" />
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                                <span className={story.isPioneer ? 'text-[#F59E0B]' : 'text-emerald-400'}>
                                  {story.isPioneer ? 'Pioneering Creator (Permanent)' : 'Featured Creator'}
                                </span>
                                <span className="text-slate-500">·</span>
                                <span className="text-[#38BDF8]">{story.storyLabel}</span>
                              </div>
                              <h4 className="font-serif text-lg font-semibold text-white">
                                {story.name}
                              </h4>
                              <p className="text-xs text-slate-400">{story.programme}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-300 border border-sky-400/35 bg-[#050B14] hover:bg-sky-950/50 rounded-lg cursor-pointer transition-colors">
                              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {uploadingCreatorStoryId === story.id
                                  ? 'Uploading...'
                                  : story.photoUrl
                                  ? 'Replace Photo'
                                  : 'Upload Photo'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                disabled={uploadingCreatorStoryId === story.id}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleCreatorStoryPhotoUpload(story.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>

                            {story.photoUrl && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveCreatorStoryPhoto(story.id)}
                                className="px-3 py-1.5 text-xs font-medium text-slate-300 border border-white/15 bg-[#050B14] hover:bg-white/10 rounded-lg transition-colors"
                              >
                                Remove Photo
                              </button>
                            )}

                            {!story.isPioneer && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteCreatorStory(story)}
                                className="p-2 text-red-300 border border-red-500/35 bg-red-950/30 hover:bg-red-950/60 rounded-lg transition-colors"
                                aria-label={`Delete ${story.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Preserved Historical Record */}
                        <div className="p-3.5 rounded-lg bg-[#050B14] border border-white/10 space-y-1">
                          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Preserved Historical Milestone ({story.reportedMilestoneValue})</span>
                          </p>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {story.historicalMilestoneRecord}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-slate-200">
                              Creator Biography &amp; Story Summary
                            </label>
                            <textarea
                              rows={3}
                              value={story.achievementSummary}
                              onChange={(e) =>
                                updateCreatorStoryInDraft(story.id, (prev) => ({
                                  ...prev,
                                  achievementSummary: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                            />
                          </div>

                          <div className="space-y-3">
                            <div className="space-y-1.5">
                              <label className="block text-xs font-medium text-slate-200">
                                Current Reported Audience Note (Kept Separate From Historical Milestone)
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Verified ongoing audience update (optional)"
                                value={story.currentFollowersNote || ''}
                                onChange={(e) =>
                                  updateCreatorStoryInDraft(story.id, (prev) => ({
                                    ...prev,
                                    currentFollowersNote: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                              />
                            </div>

                            {!story.isPioneer && (
                              <label className="flex items-center gap-2 text-xs text-slate-200">
                                <input
                                  type="checkbox"
                                  checked={story.featured !== false}
                                  onChange={(e) =>
                                    updateCreatorStoryInDraft(story.id, (prev) => ({
                                      ...prev,
                                      featured: e.target.checked,
                                    }))
                                  }
                                />
                                <span>Display on Talent Unbound Content Creators alongside pioneers</span>
                              </label>
                            )}
                          </div>
                        </div>

                        {/* Verified Social Links */}
                        <div className="space-y-2 pt-2 border-t border-white/10">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-slate-200">
                              Verified Social Media Links (Displayed Only When Provided)
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                updateCreatorStoryInDraft(story.id, (prev) => ({
                                  ...prev,
                                  verifiedSocialLinks: [
                                    ...(prev.verifiedSocialLinks || []),
                                    { platform: '', url: '' },
                                  ],
                                }))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-300 border border-sky-400/30 bg-[#050B14] hover:bg-sky-950/40 rounded-md"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                              <span>Add Social Link</span>
                            </button>
                          </div>

                          {socialLinks.length === 0 ? (
                            <p className="text-[11px] text-slate-400">
                              No verified links attached yet. Add only real, verified social channels.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {socialLinks.map((link, idx) => (
                                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                  <input
                                    type="text"
                                    placeholder="Platform (e.g. TikTok, YouTube)"
                                    value={link.platform}
                                    onChange={(e) =>
                                      updateCreatorStoryInDraft(story.id, (prev) => {
                                        const nextLinks = [...(prev.verifiedSocialLinks || [])];
                                        nextLinks[idx] = { ...nextLinks[idx], platform: e.target.value };
                                        return { ...prev, verifiedSocialLinks: nextLinks };
                                      })
                                    }
                                    className="sm:col-span-4 px-3 py-1.5 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                                  />
                                  <input
                                    type="url"
                                    placeholder="https://..."
                                    value={link.url}
                                    onChange={(e) =>
                                      updateCreatorStoryInDraft(story.id, (prev) => {
                                        const nextLinks = [...(prev.verifiedSocialLinks || [])];
                                        nextLinks[idx] = { ...nextLinks[idx], url: e.target.value };
                                        return { ...prev, verifiedSocialLinks: nextLinks };
                                      })
                                    }
                                    className="sm:col-span-7 px-3 py-1.5 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateCreatorStoryInDraft(story.id, (prev) => ({
                                        ...prev,
                                        verifiedSocialLinks: (prev.verifiedSocialLinks || []).filter(
                                          (_, i) => i !== idx
                                        ),
                                      }))
                                    }
                                    className="sm:col-span-1 p-1.5 text-red-300 hover:bg-red-950/50 rounded-lg justify-self-end"
                                    aria-label="Remove social link"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add New Featured Content Creator Form */}
                <form
                  onSubmit={handleAddCreatorStory}
                  className="p-5 sm:p-6 rounded-xl bg-[#071122] border border-emerald-500/25 space-y-4"
                >
                  <div className="space-y-1">
                    <h4 className="font-serif text-lg font-semibold text-white">
                      Add New Content Creator Story (Featured Alongside Pioneers)
                    </h4>
                    <p className="text-xs text-slate-400">
                      New creators appear alongside Milcash and Black Comedy without replacing or hiding them. Duplicate creator names are automatically prevented.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Creator Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Creator stage or full name"
                        value={newCreatorName}
                        onChange={(e) => setNewCreatorName(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Story Number / Label
                      </label>
                      <input
                        type="text"
                        placeholder={`e.g. Creator Story ${String(activeTalentUnbound.creatorStories.length + 1).padStart(2, '0')}`}
                        value={newCreatorStoryLabel}
                        onChange={(e) => setNewCreatorStoryLabel(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Programme
                      </label>
                      <input
                        type="text"
                        value={newCreatorProgramme}
                        onChange={(e) => setNewCreatorProgramme(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Reported Milestone Label
                      </label>
                      <input
                        type="text"
                        value={newCreatorMilestoneLabel}
                        onChange={(e) => setNewCreatorMilestoneLabel(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Reported Milestone Figure
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 25,000+ or Finalist"
                        value={newCreatorMilestoneValue}
                        onChange={(e) => setNewCreatorMilestoneValue(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Current Audience Update (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Optional separate note"
                        value={newCreatorCurrentFollowers}
                        onChange={(e) => setNewCreatorCurrentFollowers(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Biography &amp; Achievement Summary *
                      </label>
                      <textarea
                        rows={3}
                        required
                        placeholder="Describe this creator's verified background and achievements in Talent Unbound..."
                        value={newCreatorBio}
                        onChange={(e) => setNewCreatorBio(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Achievement Highlights (One Per Line, Optional)
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Highlight 1&#10;Highlight 2"
                        value={newCreatorHighlightsText}
                        onChange={(e) => setNewCreatorHighlightsText(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Verified Social Platform (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. TikTok, YouTube"
                        value={newCreatorSocialPlatform}
                        onChange={(e) => setNewCreatorSocialPlatform(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Verified Social URL (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://..."
                        value={newCreatorSocialUrl}
                        onChange={(e) => setNewCreatorSocialUrl(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#050B14] text-slate-100 placeholder:text-slate-500 border border-white/15 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-200">
                        Creator Portrait (Optional)
                      </label>
                      <input
                        ref={newCreatorPhotoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => setNewCreatorPhotoFile(e.target.files?.[0] || null)}
                        className="w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#132646] file:text-sky-200 file:text-xs file:font-medium"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs text-slate-200">
                      <input
                        type="checkbox"
                        checked={newCreatorFeatured}
                        onChange={(e) => setNewCreatorFeatured(e.target.checked)}
                      />
                      <span>Feature in Content Creators section immediately</span>
                    </label>
                    <button
                      type="submit"
                      disabled={savingCreatorStory}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{savingCreatorStory ? 'Adding Creator...' : 'Add Featured Creator'}</span>
                    </button>
                  </div>
                </form>
              </div>

              <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-4">
                <h3 className="font-serif text-xl font-semibold text-white">
                  Creator Photos &amp; Videos ({talentPosts.length})
                </h3>
                {talentPosts.length === 0 ? (
                  <p className="text-xs text-slate-400">No creator posts published yet.</p>
                ) : (
                  <div className="divide-y divide-white/10">
                    {talentPosts.map((post) => (
                      <div
                        key={post.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {post.title}
                          </p>
                          <p className="text-xs text-slate-400">
                            By {post.creatorName} · {post.mediaType} ·{' '}
                            {post.published ? 'Published' : 'Hidden'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(
                                `/api/admin/talent/posts/${encodeURIComponent(post.id)}`,
                                {
                                  method: 'PATCH',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${session.access_token}`,
                                  },
                                  body: JSON.stringify({ published: !post.published }),
                                }
                              );
                              if (
                                isBackendUnavailableStatus(res.status) &&
                                !(await toggleTalentPostInSupabase(post.id, !post.published))
                              ) {
                                return;
                              }
                              void loadTalentAdmin(session.access_token);
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#071122] border border-white/15 rounded-lg hover:bg-white/10 transition-colors"
                          >
                            {post.published ? 'Hide' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch(
                                `/api/admin/talent/posts/${encodeURIComponent(post.id)}`,
                                {
                                  method: 'DELETE',
                                  headers: { Authorization: `Bearer ${session.access_token}` },
                                }
                              );
                              if (isBackendUnavailableStatus(res.status)) {
                                await deleteTalentPostInSupabase(post.id);
                              }
                              void loadTalentAdmin(session.access_token);
                            }}
                            className="p-2 text-red-300 border border-red-500/35 bg-red-950/30 rounded-lg hover:bg-red-950/60 transition-colors"
                            aria-label={`Delete ${post.title}`}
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
          )}
        </div>
      </section>

      {/* Edit Media Modal */}
      {editingMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040914]/90 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#0B172C] border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-white">
                Edit Media Entry
              </h3>
              <button
                type="button"
                onClick={() => setEditingMedia(null)}
                className="p-2 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMediaEdit} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-200">Title</label>
                <input
                  type="text"
                  required
                  value={editingMedia.title}
                  onChange={(e) => setEditingMedia({ ...editingMedia, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-200">Category</label>
                <select
                  value={editingMedia.category || PROGRAMME_CATEGORIES[0]}
                  onChange={(e) => setEditingMedia({ ...editingMedia, category: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg"
                >
                  {PROGRAMME_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {editingMedia.media_type === 'youtube' && (
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-200">YouTube URL</label>
                  <input
                    type="url"
                    value={editingMedia.youtube_url || ''}
                    onChange={(e) =>
                      setEditingMedia({ ...editingMedia, youtube_url: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-200">Description</label>
                <textarea
                  rows={3}
                  value={editingMedia.description || ''}
                  onChange={(e) =>
                    setEditingMedia({ ...editingMedia, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={editingMedia.published}
                  onChange={(e) =>
                    setEditingMedia({ ...editingMedia, published: e.target.checked })
                  }
                />
                <span>Published</span>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMedia(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-200 bg-[#071122] border border-white/15 rounded-lg hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMediaEdit}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                >
                  {savingMediaEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
