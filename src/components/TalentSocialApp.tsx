import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  BadgeCheck,
  Bell,
  Bookmark,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Coins,
  Compass,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Grid3X3,
  Heart,
  Home,
  Image as ImageIcon,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  MoreVertical,
  Music2,
  Play,
  Plus,
  Radio,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  Trash2,
  User,
  Users,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import { supabase, getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '../lib/supabase';
import { COIN_PACKAGES } from '../lib/talentEcosystemConfig';
import {
  PAYPAL_ENV_LABEL,
  capturePayPalCoinOrder,
  createPayPalCoinOrder,
  createPayPalSubscription,
  extractPayPalApprovalUrl,
  fetchMyPayPalWalletState,
  fetchPayPalCoinCatalog,
  type PayPalCoinPackage,
  type PayPalWalletState,
} from '../lib/talentPayPal';
import {
  addPostComment,
  compressImageToDataUrl,
  createTalentPostInSupabase,
  deletePostComment,
  deleteTalentPostInSupabase,
  fetchLiveRooms,
  fetchMyTalentFromSupabase,
  fetchPeerDmThreads,
  fetchPostComments,
  fetchTalentChatMessages,
  fetchTalentCreatorsDirectory,
  fetchTalentFeedFromSupabase,
  fetchTalentSocialState,
  fetchTalentSounds,
  fetchTalentStudioStatus,
  incrementPostView,
  incrementSoundUse,
  requestCoinPackage,
  saveTalentProfileToSupabase,
  sendPeerDmMessage,
  sendTalentChatMessage,
  signupTalentViaBackend,
  toggleFollowCreator,
  toggleLikePost,
  toggleSavePost,
  updateTalentProfile,
  uploadTalentMediaToSupabase,
  confirmEmailVerifyCode,
  fetchActiveAds,
  sendEmailVerifyCode,
  trackAdClick,
  trackAdImpression,
  type TalentSocialSummary,
} from '../lib/talentSupabase';
import type {
  TalentChatMessage,
  TalentComment,
  TalentCreator,
  TalentLiveRoom,
  TalentPeerThread,
  TalentPost,
  TalentPublicProfile,
  TalentSound,
  TalentSponsoredAd,
  TalentStudioStatus,
} from '../types';
import { useCms } from '../context/CmsContext';
import { ResilientImage } from './ResilientImage';
import { TalentLiveHub } from './TalentLiveHub';
import {
  TalentEmblem,
  TalentWordmark,
  formatCompactCount,
} from './talent-app/TalentBrandMark';
import { TalentAdvertiseView } from './talent-app/TalentAdvertiseView';
import { TalentDashboardView } from './talent-app/TalentDashboardView';
import { TalentInstallModal } from './talent-app/TalentInstallModal';
import { TalentExploreView } from './talent-app/TalentExploreView';
import { TalentUploadStudio } from './talent-app/TalentUploadStudio';
import {
  TalentProfileMenuDrawer,
  type ProfileMenuAction,
} from './talent-app/TalentProfileMenuDrawer';
import {
  TalentHubPanel,
  type HubPanelKind,
} from './talent-app/TalentHubModals';
import {
  TalentNotificationsView,
  TalentSecurityView,
  TalentSettingsView,
} from './talent-app/TalentSettingsViews';
import { usePWAInstall } from './PWAInstallButton';

export type TalentAppScreen =
  | 'home'
  | 'discover'
  | 'post'
  | 'studio'
  | 'profile'
  | 'live'
  | 'chats'
  | 'notifications'
  | 'settings'
  | 'security'
  | 'advertise';

type AuthMode = 'login' | 'signup' | 'forgot' | 'recovery';
type FeedScope = 'for-you' | 'following' | 'global';
type ProfileTab = 'posts' | 'videos' | 'liked' | 'saved';

const CATEGORIES = [
  'Music & Vocals',
  'Comedy & Drama',
  'Dance & Choreography',
  'Visual Arts',
  'Sports & Freestyle',
  'Spoken Word',
  'Filmmaking & Media',
  'Creator',
];

function getInitials(name: string): string {
  const parts = (name || 'C').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'C';
}

function toHandle(name: string): string {
  const cleaned = (name || 'creator').replace(/[^a-zA-Z0-9]/g, '');
  return cleaned || 'Creator';
}

function formatShortDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return d.toLocaleDateString();
}

function DarkAvatar({
  src,
  name,
  size = 40,
  ring = false,
}: {
  src?: string;
  name: string;
  size?: number;
  ring?: boolean;
}) {
  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 flex items-center justify-center select-none ${
        ring ? 'ring-2 ring-[#EC008C] ring-offset-1 ring-offset-[#06020A]' : 'border border-white/15'
      } bg-gradient-to-br from-[#2E1065] to-[#86198F] text-white font-bold`}
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.34)) }}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
}

function getVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const dur = video.duration;
      URL.revokeObjectURL(url);
      if (!Number.isFinite(dur)) reject(new Error('Could not read video duration.'));
      else resolve(dur);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Invalid video file.'));
    };
    video.src = url;
  });
}

interface TalentSocialAppProps {
  onFeedUpdated?: () => void;
  externalScreen?: TalentAppScreen | null;
  onScreenChange?: (screen: TalentAppScreen) => void;
}

export function TalentSocialApp({
  onFeedUpdated,
  externalScreen,
  onScreenChange,
}: TalentSocialAppProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [screen, setScreenState] = useState<TalentAppScreen>('home');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  const setScreen = useCallback(
    (next: TalentAppScreen) => {
      setScreenState(next);
      onScreenChange?.(next);
    },
    [onScreenChange]
  );

  useEffect(() => {
    if (externalScreen && externalScreen !== screen) {
      setScreenState(externalScreen);
    }
  }, [externalScreen, screen]);

  // Auth form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [category, setCategory] = useState('Music & Vocals');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMsg, setAuthMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Core data
  const [myCreator, setMyCreator] = useState<TalentCreator | null>(null);
  const [creators, setCreators] = useState<TalentPublicProfile[]>([]);
  const [posts, setPosts] = useState<TalentPost[]>([]);
  const [social, setSocial] = useState<TalentSocialSummary>({
    postStats: {},
    followersMap: {},
    followingMap: {},
    savedPostIds: [],
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Home vertical feed state
  const [feedScope, setFeedScope] = useState<FeedScope>('for-you');
  const [feedIndex, setFeedIndex] = useState(0);
  const touchStartYRef = useRef<number | null>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());

  // Discover & Profile state
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<ProfileTab>('posts');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showProfileActionsDrop, setShowProfileActionsDrop] = useState(false);
  const [hubPanel, setHubPanel] = useState<HubPanelKind | null>(null);
  const [followModal, setFollowModal] = useState<{ title: string; ids: string[] } | null>(null);
  const [activeVideoPost, setActiveVideoPost] = useState<TalentPost | null>(null);

  // Comments drawer
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, TalentComment[]>>({});
  const [commentInput, setCommentInput] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  // Profile editor modal
  const [editingProfile, setEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editStageName, setEditStageName] = useState('');
  const [editCategory, setEditCategory] = useState('Creator');
  const [editBio, setEditBio] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Post composer
  const [postMediaType, setPostMediaType] = useState<'video' | 'photo' | 'youtube'>('video');
  const [postTitle, setPostTitle] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [postYoutubeUrl, setPostYoutubeUrl] = useState('');
  const [postFile, setPostFile] = useState<File | null>(null);
  const [postFileDuration, setPostFileDuration] = useState<number | null>(null);
  const [postSoundId, setPostSoundId] = useState('');
  const [postBusy, setPostBusy] = useState(false);
  const [postErr, setPostErr] = useState('');

  // Studio & creator economy
  const [studio, setStudio] = useState<TalentStudioStatus>({
    followersCount: 0,
    totalViews: 0,
    totalLikes: 0,
    postsCount: 0,
    thresholds: { followers: 1000, views: 50000, likes: 1000 },
    eligibleForMonetization: false,
    verifiedBadge: false,
    verificationStatus: 'none',
    monetizationStatus: 'none',
    coinBalance: 0,
    earnedDiamonds: 0,
    verifiedCreatorIds: [],
    monetizedCreatorIds: [],
    recentRequests: [],
  });
  const [sounds, setSounds] = useState<TalentSound[]>([]);
  const [showCoinsModal, setShowCoinsModal] = useState(false);
  const [modalCoinPkg, setModalCoinPkg] = useState(COIN_PACKAGES[1].id);
  const [modalCoinMethod, setModalCoinMethod] = useState('Mobile Money');
  const [modalCoinRef, setModalCoinRef] = useState('');
  const [modalCoinBusy, setModalCoinBusy] = useState(false);
  const [paypalWallet, setPaypalWallet] = useState<PayPalWalletState | null>(null);
  const [paypalPackages, setPaypalPackages] = useState<PayPalCoinPackage[] | null>(null);
  const [paypalCatalogNote, setPaypalCatalogNote] = useState<string | null>(null);
  const [paypalCheckoutBusy, setPaypalCheckoutBusy] = useState(false);
  const [paypalSubBusy, setPaypalSubBusy] = useState(false);
  const paypalCaptureHandledRef = useRef(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const [liveRooms, setLiveRooms] = useState<TalentLiveRoom[]>([]);
  const [sponsoredAds, setSponsoredAds] = useState<TalentSponsoredAd[]>([]);
  const [emailVerifiedLocal, setEmailVerifiedLocal] = useState<boolean>(false);
  const viewedAdIdsRef = useRef<Set<string>>(new Set());
  const lastWheelNavRef = useRef<number>(0);
  const { isInstalled } = usePWAInstall();
  const { cms } = useCms();
  const appControl = cms.talentUnbound?.appControl;

  // Chats state (Screen 8: Chats / Notifications / Messages)
  const [chatSearch, setChatSearch] = useState('');
  const [chatTopTab, setChatTopTab] = useState<'chats' | 'notifications' | 'messages'>('chats');
  const [peerThreads, setPeerThreads] = useState<TalentPeerThread[]>([]);
  const [activePeer, setActivePeer] = useState<{
    id: string;
    name: string;
    avatarUrl?: string;
  } | null>(null);
  const [activeTeamChat, setActiveTeamChat] = useState(false);
  const [peerDraft, setPeerDraft] = useState('');
  const [peerSending, setPeerSending] = useState(false);
  const [teamMessages, setTeamMessages] = useState<TalentChatMessage[]>([]);
  const [teamDraft, setTeamDraft] = useState('');
  const [teamSending, setTeamSending] = useState(false);
  const msgBottomRef = useRef<HTMLDivElement | null>(null);

  const flash = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Auth listener
  useEffect(() => {
    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('recovery');
        setAuthMsg({ type: 'ok', text: 'Enter a new password for your account (8+ characters).' });
        setPassword('');
        setConfirmPassword('');
        setShowAuthModal(true);
      }
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const loadCommunityData = useCallback(async (activeSession: Session | null) => {
    const token = activeSession?.access_token;
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const [feedRes, dirList, socialData, studioData, soundsList, adsList] = await Promise.all([
        fetch('/api/talent/feed', { headers })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetchTalentCreatorsDirectory(token),
        fetchTalentSocialState(token),
        fetchTalentStudioStatus(token),
        fetchTalentSounds(),
        fetchActiveAds(),
      ]);

      let nextPosts: TalentPost[] = Array.isArray(feedRes?.posts) ? feedRes.posts : [];
      if (nextPosts.length === 0) {
        const supaFeed = await fetchTalentFeedFromSupabase();
        if (supaFeed && supaFeed.posts.length > 0) {
          nextPosts = supaFeed.posts;
        }
      }
      setPosts(nextPosts);
      setSocial(socialData);
      setStudio(studioData);
      setSounds(soundsList);
      setSponsoredAds(adsList);
      if (activeSession?.user) {
        void fetchMyPayPalWalletState().then(setPaypalWallet);
      } else {
        setPaypalWallet(null);
      }

      if (dirList.length > 0) {
        setCreators(dirList);
      } else if (Array.isArray(feedRes?.featuredCreators)) {
        setCreators(
          feedRes.featuredCreators.map((c: Record<string, unknown>) => ({
            id: String(c.id || ''),
            fullName: String(c.displayName || 'Creator'),
            category: String(c.category || 'Creator'),
            avatarUrl: typeof c.avatarUrl === 'string' ? c.avatarUrl : undefined,
            level: String(c.level || 'Starter') as TalentPublicProfile['level'],
            followersCount: (socialData.followersMap[String(c.id || '')] || []).length,
            followingCount: (socialData.followingMap[String(c.id || '')] || []).length,
            postsCount: nextPosts.filter((p) => p.creatorId === String(c.id || '')).length,
          }))
        );
      }

      if (activeSession?.user) {
        const mine = await fetchMyTalentFromSupabase(activeSession.user);
        const meta = (activeSession.user.user_metadata || {}) as Record<string, unknown>;
        const tp = (meta.talent_profile || {}) as Record<string, unknown>;
        const merged: TalentCreator = {
          id: activeSession.user.id,
          email: activeSession.user.email || '',
          fullName:
            String(tp.fullName || mine?.creator?.fullName || meta.full_name || '').trim() ||
            (activeSession.user.email || 'creator').split('@')[0],
          phone: mine?.creator?.phone || String(meta.phone || ''),
          stageName: String(tp.stageName ?? mine?.creator?.stageName ?? '').trim() || undefined,
          category: String(tp.category || mine?.creator?.category || 'Creator'),
          bio: String(tp.bio ?? mine?.creator?.bio ?? '').trim() || undefined,
          avatarUrl:
            typeof tp.avatarUrl === 'string' && tp.avatarUrl
              ? tp.avatarUrl
              : typeof meta.avatar_url === 'string'
              ? meta.avatar_url
              : undefined,
          coverUrl: typeof tp.coverUrl === 'string' && tp.coverUrl ? tp.coverUrl : undefined,
          authProvider: mine?.creator?.authProvider || 'email',
          status: mine?.creator?.status || 'approved',
          submittedAt: mine?.creator?.submittedAt || activeSession.user.created_at,
          referralCode: mine?.creator?.referralCode || '',
          referralCount: mine?.creator?.referralCount || 0,
          level: mine?.creator?.level || 'Starter',
        };
        setMyCreator(merged);
        setEditFullName(merged.fullName);
        setEditStageName(merged.stageName || '');
        setEditCategory(merged.category);
        setEditBio(merged.bio || '');
      } else {
        setMyCreator(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void loadCommunityData(session);
  }, [authReady, session, loadCommunityData]);

  // Poll active LIVE rooms so viewers immediately see LIVE hosts on the Home feed
  useEffect(() => {
    let active = true;
    const syncLive = async () => {
      const rooms = await fetchLiveRooms();
      if (active) setLiveRooms(rooms);
    };
    void syncLive();
    const timer = window.setInterval(() => {
      void syncLive();
    }, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Poll messages when signed in and on chats screen
  const loadMessages = useCallback(async () => {
    if (!session?.access_token) return;
    const [peers, team] = await Promise.all([
      fetchPeerDmThreads(session.access_token),
      fetchTalentChatMessages(session.access_token),
    ]);
    setPeerThreads(peers);
    setTeamMessages(team);
  }, [session?.access_token]);

  useEffect(() => {
    if (!session?.access_token || screen !== 'chats') return;
    void loadMessages();
    const timer = window.setInterval(() => {
      void loadMessages();
    }, 4500);
    return () => window.clearInterval(timer);
  }, [session?.access_token, screen, loadMessages]);

  useEffect(() => {
    if (screen === 'chats' && msgBottomRef.current) {
      msgBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [screen, teamMessages.length, peerThreads, activePeer?.id, activeTeamChat]);

  const requireSignIn = useCallback((): boolean => {
    if (session?.access_token) return true;
    setAuthMode('login');
    setAuthMsg(null);
    setShowAuthModal(true);
    return false;
  }, [session?.access_token]);

  // Merge live social stats into posts
  const enrichedPosts = useMemo(() => {
    return posts.map((p) => {
      const s = social.postStats[p.id];
      const creatorInfo = creators.find((c) => c.id === p.creatorId);
      return {
        ...p,
        creatorAvatarUrl: p.creatorAvatarUrl || creatorInfo?.avatarUrl,
        creatorName: creatorInfo?.stageName || creatorInfo?.fullName || p.creatorName,
        viewsCount: s ? s.viewsCount : p.viewsCount || 0,
        likesCount: s ? s.likesCount : p.likesCount || 0,
        commentsCount: s ? s.commentsCount : p.commentsCount || 0,
        likedByMe: s ? s.likedByMe : Boolean(p.likedByMe),
        savedByMe: s ? s.savedByMe : Boolean(p.savedByMe),
      };
    });
  }, [posts, social.postStats, creators]);

  const myFollowingIds = useMemo(() => {
    if (!session?.user?.id) return new Set<string>();
    return new Set<string>(social.followingMap[session.user.id] || []);
  }, [session?.user?.id, social.followingMap]);

  const scopedFeedPosts = useMemo(() => {
    if (feedScope === 'following' && session?.user?.id) {
      const only = enrichedPosts.filter((p) => myFollowingIds.has(p.creatorId));
      return only;
    }
    if (feedScope === 'global') {
      return [...enrichedPosts].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
    }
    return enrichedPosts;
  }, [enrichedPosts, feedScope, session?.user?.id, myFollowingIds]);

  const safeFeedIndex =
    scopedFeedPosts.length > 0 ? Math.min(feedIndex, scopedFeedPosts.length - 1) : 0;
  const activeFeedPost = scopedFeedPosts[safeFeedIndex] || null;

  // Record view automatically when active post displays
  const handleRecordView = useCallback(async (postId: string) => {
    if (viewedIdsRef.current.has(postId)) return;
    viewedIdsRef.current.add(postId);
    const nextViews = await incrementPostView(postId);
    if (typeof nextViews === 'number') {
      setSocial((prev) => {
        const cur = prev.postStats[postId] || {
          viewsCount: 0,
          likesCount: 0,
          commentsCount: 0,
          likedByMe: false,
          savedByMe: false,
        };
        return {
          ...prev,
          postStats: {
            ...prev.postStats,
            [postId]: { ...cur, viewsCount: nextViews },
          },
        };
      });
    }
  }, []);

  useEffect(() => {
    if (screen === 'home' && activeFeedPost?.id) {
      void handleRecordView(activeFeedPost.id);
    }
  }, [screen, activeFeedPost?.id, handleRecordView]);

  const activeSponsoredAd =
    sponsoredAds.length > 0 ? sponsoredAds[safeFeedIndex % sponsoredAds.length] : null;

  useEffect(() => {
    if (screen === 'home' && activeSponsoredAd?.id && !viewedAdIdsRef.current.has(activeSponsoredAd.id)) {
      viewedAdIdsRef.current.add(activeSponsoredAd.id);
      void trackAdImpression(activeSponsoredAd.id);
    }
  }, [screen, activeSponsoredAd?.id]);

  const myDisplayName = myCreator?.stageName || myCreator?.fullName || 'Talent Unbound';

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    setAuthBusy(true);
    try {
      if (authMode === 'recovery') {
        if (password.length < 8) {
          setAuthMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
          return;
        }
        if (password !== confirmPassword) {
          setAuthMsg({ type: 'err', text: 'Passwords do not match.' });
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) {
          setAuthMsg({ type: 'err', text: error.message });
          return;
        }
        setPassword('');
        setConfirmPassword('');
        setAuthMsg(null);
        setAuthMode('login');
        setShowAuthModal(false);
        flash('ok', 'Password updated! You are signed in.');
        return;
      }

      if (authMode === 'forgot') {
        const clean = email.trim().toLowerCase();
        if (!clean) {
          setAuthMsg({ type: 'err', text: 'Enter your email address.' });
          return;
        }
        const { error } = await supabase.auth.resetPasswordForEmail(clean, {
          redirectTo: `${window.location.origin}/talent-unbound`,
        });
        if (error) {
          setAuthMsg({ type: 'err', text: error.message });
        } else {
          setAuthMsg({ type: 'ok', text: 'Password reset link sent to your email.' });
        }
        return;
      }

      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) {
          setAuthMsg({ type: 'err', text: error.message });
        } else {
          setShowAuthModal(false);
          setPassword('');
          flash('ok', 'Welcome back!');
        }
        return;
      }

      if (!fullName.trim()) {
        setAuthMsg({ type: 'err', text: 'Enter your full name.' });
        return;
      }
      if (!phone.trim()) {
        setAuthMsg({ type: 'err', text: 'Enter your phone number.' });
        return;
      }
      if (password.length < 8) {
        setAuthMsg({ type: 'err', text: 'Password must be at least 8 characters.' });
        return;
      }
      if (password !== confirmPassword) {
        setAuthMsg({ type: 'err', text: 'Passwords do not match.' });
        return;
      }

      const cleanEmail = email.trim().toLowerCase();
      const res = await signupTalentViaBackend({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: cleanEmail,
        password,
        category,
      });

      let activeSession: Session | null = null;
      if (res.ok) {
        const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (loginErr || !loginData.session) {
          setAuthMsg({ type: 'ok', text: 'Account created! Please sign in now.' });
          setAuthMode('login');
          return;
        }
        activeSession = loginData.session;
      } else if (res.fallbackRequired) {
        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/talent-unbound`,
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
              category,
            },
          },
        });
        if (signUpErr) {
          setAuthMsg({ type: 'err', text: signUpErr.message });
          return;
        }
        if (signUpData.user && signUpData.session) {
          await saveTalentProfileToSupabase(
            signUpData.user,
            {
              fullName: fullName.trim(),
              phone: phone.trim(),
              category,
            },
            null
          );
          activeSession = signUpData.session;
        } else {
          setAuthMsg({
            type: 'ok',
            text: 'Account created! Check your email to confirm your account, then sign in.',
          });
          setAuthMode('login');
          return;
        }
      } else {
        setAuthMsg({ type: 'err', text: res.error || 'Could not create account.' });
        return;
      }

      const loginData = { session: activeSession };

      void fetch('/api/talent/notify-signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${loginData.session.access_token}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          category,
        }),
      }).catch(() => null);

      setShowAuthModal(false);
      setPassword('');
      setConfirmPassword('');
      setViewingProfileId(null);
      setProfileTab('posts');
      setShowProfileMenu(false);
      setShowProfileActionsDrop(false);
      setScreen('profile');
      flash('ok', 'Account ready!');
      onFeedUpdated?.();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!requireSignIn() || !session) return;
    const res = await toggleLikePost(session.access_token, postId);
    if (res.ok) {
      setSocial((prev) => {
        const cur = prev.postStats[postId] || {
          viewsCount: 0,
          likesCount: 0,
          commentsCount: 0,
          likedByMe: false,
          savedByMe: false,
        };
        return {
          ...prev,
          postStats: {
            ...prev.postStats,
            [postId]: {
              ...cur,
              likedByMe: Boolean(res.liked),
              likesCount: typeof res.likesCount === 'number' ? res.likesCount : cur.likesCount,
            },
          },
        };
      });
    }
  };

  const handleToggleSave = async (postId: string) => {
    if (!requireSignIn() || !session) return;
    const res = await toggleSavePost(session.access_token, postId);
    if (res.ok) {
      setSocial((prev) => {
        const cur = prev.postStats[postId] || {
          viewsCount: 0,
          likesCount: 0,
          commentsCount: 0,
          likedByMe: false,
          savedByMe: false,
        };
        const saved = Boolean(res.saved);
        return {
          ...prev,
          postStats: {
            ...prev.postStats,
            [postId]: { ...cur, savedByMe: saved },
          },
          savedPostIds: saved
            ? Array.from(new Set([...prev.savedPostIds, postId]))
            : prev.savedPostIds.filter((id) => id !== postId),
        };
      });
      flash('ok', res.saved ? 'Saved!' : 'Removed from saved.');
    }
  };

  const handleShare = async (post: TalentPost) => {
    const shareUrl = `${window.location.origin}/talent-unbound#post-${post.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: `${post.title} — ${post.creatorName} on Talent Unbound`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      flash('ok', 'Link copied!');
    } catch {
      flash('err', 'Could not copy link.');
    }
  };

  const handleToggleComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    const list = await fetchPostComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
  };

  const handleAddComment = async (postId: string) => {
    if (!requireSignIn() || !session) return;
    const text = commentInput.trim();
    if (!text) return;
    setCommentBusy(true);
    const res = await addPostComment(session.access_token, postId, text, myDisplayName);
    if (res.ok && res.comment) {
      setCommentInput('');
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), res.comment!],
      }));
      setSocial((prev) => {
        const cur = prev.postStats[postId] || {
          viewsCount: 0,
          likesCount: 0,
          commentsCount: 0,
          likedByMe: false,
          savedByMe: false,
        };
        return {
          ...prev,
          postStats: {
            ...prev.postStats,
            [postId]: { ...cur, commentsCount: cur.commentsCount + 1 },
          },
        };
      });
    } else {
      flash('err', res.error || 'Could not post comment.');
    }
    setCommentBusy(false);
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    if (!session) return;
    const ok = await deletePostComment(session.access_token, commentId);
    if (ok) {
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).filter((c) => c.id !== commentId),
      }));
      setSocial((prev) => {
        const cur = prev.postStats[postId];
        if (!cur) return prev;
        return {
          ...prev,
          postStats: {
            ...prev.postStats,
            [postId]: { ...cur, commentsCount: Math.max(0, cur.commentsCount - 1) },
          },
        };
      });
    }
  };

  const handleToggleFollow = async (targetId: string) => {
    if (!requireSignIn() || !session || targetId === session.user.id) return;
    const res = await toggleFollowCreator(session.access_token, targetId);
    if (res.ok) {
      setCreators((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                isFollowing: Boolean(res.following),
                followersCount:
                  typeof res.followersCount === 'number'
                    ? res.followersCount
                    : c.followersCount,
              }
            : c
        )
      );
      setSocial((prev) => {
        const myId = session.user.id;
        const nextFollowers = new Set(prev.followersMap[targetId] || []);
        const nextFollowing = new Set(prev.followingMap[myId] || []);
        if (res.following) {
          nextFollowers.add(myId);
          nextFollowing.add(targetId);
        } else {
          nextFollowers.delete(myId);
          nextFollowing.delete(targetId);
        }
        return {
          ...prev,
          followersMap: { ...prev.followersMap, [targetId]: Array.from(nextFollowers) },
          followingMap: { ...prev.followingMap, [myId]: Array.from(nextFollowing) },
        };
      });
    }
  };

  const handleProfileImagePick = async (kind: 'avatar' | 'cover', file: File) => {
    if (!session || !file.type.startsWith('image/')) {
      flash('err', 'Please choose an image file.');
      return;
    }
    setProfileSaving(true);
    try {
      const dataUrl = await compressImageToDataUrl(
        file,
        kind === 'avatar' ? 420 : 1200,
        kind === 'avatar' ? 0.82 : 0.78
      );
      const res = await updateTalentProfile(
        session.access_token,
        kind === 'avatar' ? { avatarUrl: dataUrl } : { coverUrl: dataUrl }
      );
      const nextMeta = {
        ...((session.user.user_metadata?.talent_profile as Record<string, unknown>) || {}),
        ...(kind === 'avatar' ? { avatarUrl: dataUrl } : { coverUrl: dataUrl }),
      };
      const { error: metaErr } = await supabase.auth.updateUser({
        data: {
          talent_profile: nextMeta,
          ...(kind === 'avatar' ? { avatar_url: dataUrl } : {}),
        },
      });
      if (res.ok || !metaErr) {
        setMyCreator((prev) =>
          prev
            ? {
                ...prev,
                avatarUrl: kind === 'avatar' ? dataUrl : prev.avatarUrl,
                coverUrl: kind === 'cover' ? dataUrl : prev.coverUrl,
              }
            : prev
        );
        setCreators((prev) =>
          prev.map((c) =>
            c.id === session.user.id
              ? {
                  ...c,
                  avatarUrl: kind === 'avatar' ? dataUrl : c.avatarUrl,
                  coverUrl: kind === 'cover' ? dataUrl : c.coverUrl,
                }
              : c
          )
        );
        flash('ok', kind === 'avatar' ? 'Profile photo updated.' : 'Banner updated.');
      } else {
        flash('err', res.error || metaErr?.message || 'Could not update image.');
      }
    } catch {
      flash('err', 'Image could not be processed.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSaveProfileDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setProfileSaving(true);
    const trimmedFull = editFullName.trim();
    const trimmedStage = editStageName.trim();
    const trimmedBio = editBio.trim();

    const [serverRes, supaRes] = await Promise.all([
      updateTalentProfile(session.access_token, {
        fullName: trimmedFull,
        stageName: trimmedStage,
        category: editCategory,
        bio: trimmedBio,
      }),
      saveTalentProfileToSupabase(
        session.user,
        {
          fullName: trimmedFull || myCreator?.fullName || 'Creator',
          stageName: trimmedStage || undefined,
          category: editCategory,
          bio: trimmedBio || undefined,
        },
        myCreator
      ),
    ]);

    if (serverRes.ok || supaRes.savedToTable || !supaRes.error) {
      const nextFull = serverRes.profile?.fullName || supaRes.creator.fullName;
      const nextStage = serverRes.profile?.stageName ?? supaRes.creator.stageName ?? '';
      const nextCat = serverRes.profile?.category || supaRes.creator.category;
      const nextBio = serverRes.profile?.bio ?? supaRes.creator.bio ?? '';
      setMyCreator((prev) =>
        prev
          ? {
              ...prev,
              fullName: nextFull,
              stageName: nextStage || undefined,
              category: nextCat,
              bio: nextBio || undefined,
            }
          : prev
      );
      setCreators((prev) =>
        prev.map((c) =>
          c.id === session.user.id
            ? {
                ...c,
                fullName: nextFull,
                stageName: nextStage || undefined,
                category: nextCat,
                bio: nextBio || undefined,
              }
            : c
        )
      );
      setEditingProfile(false);
      flash('ok', 'Profile saved.');
    } else {
      flash('err', serverRes.error || supaRes.error || 'Could not save profile.');
    }
    setProfileSaving(false);
  };

  const handlePostFileChange = async (file: File | null) => {
    setPostErr('');
    setPostFile(null);
    setPostFileDuration(null);
    if (!file) return;
    if (postMediaType === 'video') {
      if (!file.type.startsWith('video/')) {
        setPostErr('Please select a video file.');
        return;
      }
      try {
        const dur = await getVideoDurationSeconds(file);
        if (!Number.isFinite(dur) || dur < 1) {
          setPostErr('Video appears empty or unreadable.');
          return;
        }
        setPostFileDuration(Math.round(dur));
      } catch {
        setPostErr('Could not read video length.');
        return;
      }
    } else if (postMediaType === 'photo' && !file.type.startsWith('image/')) {
      setPostErr('Please select a photo file.');
      return;
    }
    setPostFile(file);
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireSignIn() || !session || !myCreator) return;
    setPostErr('');
    if (!postTitle.trim()) {
      setPostErr('Add a title.');
      return;
    }
    setPostBusy(true);
    try {
      let mediaUrl = '';
      if (postMediaType === 'youtube') {
        if (!getYouTubeEmbedUrl(postYoutubeUrl.trim())) {
          setPostErr('Enter a valid YouTube URL.');
          return;
        }
        mediaUrl = postYoutubeUrl.trim();
      } else {
        if (!postFile) {
          setPostErr(
            postMediaType === 'video' ? 'Select a video file.' : 'Select a photo file.'
          );
          return;
        }
        const uploaded = await uploadTalentMediaToSupabase(session.user.id, postFile);
        if (uploaded.url) {
          mediaUrl = uploaded.url;
        } else {
          const uploadRes = await fetch('/api/talent/upload', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              'Content-Type': postFile.type || 'application/octet-stream',
              'X-File-Name': postFile.name,
            },
            body: postFile,
          });
          const upData = (await uploadRes.json().catch(() => ({}))) as {
            url?: string;
            error?: string;
          };
          if (!uploadRes.ok || !upData.url) {
            setPostErr(upData.error || uploaded.error || 'Upload failed.');
            return;
          }
          mediaUrl = upData.url;
        }
      }

      const created = await createTalentPostInSupabase(myCreator, {
        title: postTitle.trim(),
        caption: postCaption.trim(),
        mediaType: postMediaType,
        mediaUrl,
        youtubeUrl: postMediaType === 'youtube' ? postYoutubeUrl.trim() : undefined,
      });

      if (created.post) {
        setPosts((prev) => [created.post!, ...prev]);
      } else {
        const res = await fetch('/api/talent/posts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: postTitle.trim(),
            caption: postCaption.trim(),
            mediaType: postMediaType,
            mediaUrl,
            youtubeUrl: postMediaType === 'youtube' ? postYoutubeUrl.trim() : undefined,
            durationSeconds: postFileDuration ?? undefined,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          post?: TalentPost;
          error?: string;
        };
        if (!res.ok || !data.post) {
          setPostErr(data.error || created.error || 'Could not publish post.');
          return;
        }
        setPosts((prev) => [data.post!, ...prev]);
      }

      if (postSoundId) {
        void incrementSoundUse(postSoundId);
        setSounds((prev) =>
          prev.map((s) =>
            s.id === postSoundId ? { ...s, usesCount: (s.usesCount || 0) + 1 } : s
          )
        );
      }

      setPostTitle('');
      setPostCaption('');
      setPostYoutubeUrl('');
      setPostFile(null);
      setPostFileDuration(null);
      setPostSoundId('');
      setFeedIndex(0);
      setScreen('home');
      flash('ok', 'Published!');
      onFeedUpdated?.();
    } finally {
      setPostBusy(false);
    }
  };

  const refreshStudioOnly = useCallback(async () => {
    const next = await fetchTalentStudioStatus(session?.access_token);
    setStudio(next);
  }, [session?.access_token]);

  const refreshSoundsOnly = useCallback(async () => {
    const next = await fetchTalentSounds();
    setSounds(next);
  }, []);

  const handleModalCoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireSignIn() || !session) return;
    if (!modalCoinRef.trim()) {
      flash('err', 'Enter your payment reference code.');
      return;
    }
    setModalCoinBusy(true);
    const res = await requestCoinPackage(session.access_token, {
      packageId: modalCoinPkg,
      reference: `[${modalCoinMethod}] ${modalCoinRef.trim()}`,
      creatorName: myDisplayName,
    });
    setModalCoinBusy(false);
    if (res.ok) {
      setModalCoinRef('');
      setShowCoinsModal(false);
      flash('ok', 'Coin top-up request sent for verification.');
      await refreshStudioOnly();
    } else {
      flash('err', res.error || 'Could not submit request.');
    }
  };

  // Load real PayPal Sandbox coin catalog when Coins modal opens
  useEffect(() => {
    if (!showCoinsModal) return;
    if (!session?.access_token) {
      setPaypalPackages(null);
      setPaypalCatalogNote('Sign in to load live PayPal Sandbox packages.');
      return;
    }
    let active = true;
    setPaypalCatalogNote('Loading live PayPal Sandbox catalog...');
    void fetchPayPalCoinCatalog(session.access_token).then((res) => {
      if (!active) return;
      if (res.ok && res.data && res.data.packages.length > 0) {
        setPaypalPackages(res.data.packages);
        setModalCoinPkg(res.data.packages[0].id);
        setPaypalCatalogNote(`Live catalog loaded from ${PAYPAL_ENV_LABEL}.`);
      } else {
        setPaypalPackages(null);
        setPaypalCatalogNote(
          res.error
            ? `${PAYPAL_ENV_LABEL} catalog unavailable: ${res.error}`
            : `Showing standard display packages (${PAYPAL_ENV_LABEL} catalog empty).`
        );
      }
    });
    return () => {
      active = false;
    };
  }, [showCoinsModal, session?.access_token]);

  // Verify PayPal Sandbox checkout return server-side ONLY (never trust query params alone)
  useEffect(() => {
    if (!authReady || !session?.access_token || paypalCaptureHandledRef.current) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ppStatus = params.get('paypal');
    const orderToken = params.get('token');
    if (!ppStatus && !orderToken) return;
    paypalCaptureHandledRef.current = true;

    const cleanUrl = () => {
      const next = new URL(window.location.href);
      next.searchParams.delete('paypal');
      next.searchParams.delete('token');
      next.searchParams.delete('PayerID');
      window.history.replaceState({}, '', `${next.pathname}${next.search}${next.hash}`);
    };

    if (ppStatus === 'cancel') {
      cleanUrl();
      flash('err', 'PayPal Sandbox checkout was cancelled.');
      return;
    }
    if (ppStatus === 'success' && orderToken) {
      void capturePayPalCoinOrder(session.access_token, orderToken).then(async (res) => {
        cleanUrl();
        if (res.ok) {
          flash('ok', 'PayPal Sandbox payment verified by server.');
          await refreshStudioOnly();
          const nextWallet = await fetchMyPayPalWalletState();
          setPaypalWallet(nextWallet);
        } else {
          flash('err', res.error || 'Could not verify PayPal Sandbox payment.');
        }
      });
    } else if (ppStatus === 'subscription_success') {
      cleanUrl();
      flash('ok', 'Returned from PayPal Sandbox. Checking verified subscription status...');
      void fetchMyPayPalWalletState().then(setPaypalWallet);
    } else if (ppStatus === 'subscription_cancel') {
      cleanUrl();
      flash('err', 'PayPal Sandbox subscription was cancelled.');
    }
  }, [authReady, session?.access_token, flash, refreshStudioOnly]);

  const handleStartPayPalCoinCheckout = async () => {
    if (!requireSignIn() || !session) return;
    setPaypalCheckoutBusy(true);
    const base = typeof window !== 'undefined' ? `${window.location.origin}/talent-unbound` : 'https://www.grseirefugeesports.org/talent-unbound';
    const res = await createPayPalCoinOrder(session.access_token, {
      packageId: modalCoinPkg,
      returnUrl: `${base}?paypal=success`,
      cancelUrl: `${base}?paypal=cancel`,
    });
    setPaypalCheckoutBusy(false);
    if (!res.ok) {
      flash('err', res.error || 'Could not start PayPal Sandbox order.');
      return;
    }
    const approvalUrl = extractPayPalApprovalUrl(res.data);
    if (!approvalUrl) {
      flash('err', 'PayPal Sandbox did not return a verified approval URL.');
      return;
    }
    window.location.assign(approvalUrl);
  };

  const handleStartPayPalSubscription = async () => {
    if (!requireSignIn() || !session) return;
    setPaypalSubBusy(true);
    const base = typeof window !== 'undefined' ? `${window.location.origin}/talent-unbound` : 'https://www.grseirefugeesports.org/talent-unbound';
    const res = await createPayPalSubscription(session.access_token, {
      returnUrl: `${base}?paypal=subscription_success`,
      cancelUrl: `${base}?paypal=subscription_cancel`,
    });
    setPaypalSubBusy(false);
    if (!res.ok) {
      flash('err', res.error || 'Could not start PayPal Sandbox subscription.');
      return;
    }
    const approvalUrl = extractPayPalApprovalUrl(res.data);
    if (!approvalUrl) {
      flash('err', 'PayPal Sandbox did not return a verified subscription approval URL.');
      return;
    }
    window.location.assign(approvalUrl);
  };

  const handleDeletePost = async (postId: string) => {
    if (!session) return;
    let deleted = await deleteTalentPostInSupabase(postId);
    if (!deleted) {
      const res = await fetch(`/api/talent/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      }).catch(() => null);
      deleted = Boolean(res?.ok);
    }
    if (!deleted) {
      flash('err', 'Could not delete post. Please try again.');
      return;
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    flash('ok', 'Post deleted.');
    onFeedUpdated?.();
  };

  const handleSendPeerDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !activePeer || !peerDraft.trim()) return;
    setPeerSending(true);
    const text = peerDraft.trim();
    setPeerDraft('');
    const res = await sendPeerDmMessage(session.access_token, {
      recipientId: activePeer.id,
      recipientName: activePeer.name,
      senderName: myDisplayName,
      message: text,
    });
    if (res.ok && res.message) {
      const m = res.message;
      setPeerThreads((prev) => {
        const exists = prev.find((t) => t.threadKey === m.threadKey);
        if (exists) {
          return prev
            .map((t) =>
              t.threadKey === m.threadKey
                ? {
                    ...t,
                    lastMessage: m.message,
                    lastSenderId: m.senderId,
                    lastAt: m.createdAt,
                    messages: [...t.messages, m],
                  }
                : t
            )
            .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
        }
        return [
          {
            threadKey: m.threadKey,
            otherId: activePeer.id,
            otherName: activePeer.name,
            otherAvatarUrl: activePeer.avatarUrl,
            lastMessage: m.message,
            lastSenderId: m.senderId,
            lastAt: m.createdAt,
            messages: [m],
          },
          ...prev,
        ];
      });
    } else {
      setPeerDraft(text);
      flash('err', res.error || 'Could not send message.');
    }
    setPeerSending(false);
  };

  const handleSendTeamMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !teamDraft.trim()) return;
    setTeamSending(true);
    const text = teamDraft.trim();
    setTeamDraft('');
    const res = await sendTalentChatMessage(session.access_token, text, myDisplayName);
    if (res.ok && res.message) {
      setTeamMessages((prev) => [...prev, res.message!]);
    } else {
      setTeamDraft(text);
      flash('err', res.error || 'Could not send message.');
    }
    setTeamSending(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setMyCreator(null);
    setViewingProfileId(null);
    setProfileTab('posts');
    setShowProfileMenu(false);
    setShowProfileActionsDrop(false);
    setHubPanel(null);
    setStudio((prev) => ({
      followersCount: 0,
      totalViews: 0,
      totalLikes: 0,
      postsCount: 0,
      thresholds: prev.thresholds,
      eligibleForMonetization: false,
      verifiedBadge: false,
      verificationStatus: 'none',
      monetizationStatus: 'none',
      coinBalance: 0,
      earnedDiamonds: 0,
      verifiedCreatorIds: prev.verifiedCreatorIds,
      monetizedCreatorIds: prev.monetizedCreatorIds,
      recentRequests: [],
    }));
    setScreen('home');
    flash('ok', 'Signed out.');
  };

  const handleSecurityPasswordReset = async () => {
    const targetEmail = session?.user?.email || myCreator?.email;
    if (!targetEmail) {
      setShowAuthModal(true);
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
      redirectTo: `${window.location.origin}/talent-unbound`,
    });
    if (error) flash('err', error.message);
    else flash('ok', 'Password reset email sent!');
  };

  const openCreatorProfile = (id: string) => {
    setShowProfileMenu(false);
    setShowProfileActionsDrop(false);
    setHubPanel(null);
    setViewingProfileId(id);
    setProfileTab('posts');
    setScreen('profile');
  };

  const handleProfileMenuSelect = (action: ProfileMenuAction) => {
    if (
      action === 'wallet' ||
      action === 'gifts' ||
      action === 'earnings' ||
      action === 'transactions' ||
      action === 'withdrawals' ||
      action === 'activity' ||
      action === 'watch_history' ||
      action === 'offline_videos' ||
      action === 'saved_videos' ||
      action === 'favorites' ||
      action === 'qr_code' ||
      action === 'academy' ||
      action === 'live_centre' ||
      action === 'account_check' ||
      action === 'creator_benefits'
    ) {
      setHubPanel(action);
      return;
    }
    if (action === 'share_profile') {
      const url = `${window.location.origin}/talent-unbound`;
      const shareText = `Check out @${profileHandle} on Talent Unbound`;
      if (navigator.share) {
        void navigator.share({ title: profileDisplayName, text: shareText, url }).catch(() => null);
      } else if (navigator.clipboard) {
        void navigator.clipboard.writeText(`${shareText} — ${url}`).then(
          () => flash('ok', 'Profile link copied!'),
          () => flash('err', 'Could not copy link.')
        );
      }
      return;
    }
    if (action === 'studio') {
      setScreen('studio');
      return;
    }
    if (action === 'promote') {
      setScreen('advertise');
      return;
    }
    if (action === 'edit_profile') {
      if (!requireSignIn()) return;
      setEditingProfile(true);
      setScreen('profile');
      return;
    }
    if (action === 'settings' || action === 'about') {
      setScreen('settings');
      return;
    }
    if (action === 'help') {
      setActiveTeamChat(true);
      setActivePeer(null);
      setScreen('chats');
      return;
    }
    if (action === 'logout') {
      void handleSignOut();
    }
  };

  const openPeerChat = (target: { id: string; name: string; avatarUrl?: string }) => {
    if (!requireSignIn() || !session || target.id === session.user.id) return;
    setActiveTeamChat(false);
    setActivePeer(target);
    setScreen('chats');
  };

  // Resolved profile for Screen 2 — strictly separates own account from public creator profiles
  const resolvedProfileId = viewingProfileId || myCreator?.id || 'brand';
  const isOwnProfile = Boolean(
    session?.user?.id &&
      myCreator?.id &&
      resolvedProfileId === session.user.id &&
      resolvedProfileId === myCreator.id
  );
  const viewedCreatorObj = creators.find((c) => c.id === resolvedProfileId) || null;
  const profileDisplayName = isOwnProfile
    ? myDisplayName
    : viewedCreatorObj?.stageName || viewedCreatorObj?.fullName || 'Talent Unbound';
  const profileHandle = toHandle(profileDisplayName);
  const profileAvatar = isOwnProfile ? myCreator?.avatarUrl : viewedCreatorObj?.avatarUrl;
  const profileCover = isOwnProfile ? myCreator?.coverUrl : viewedCreatorObj?.coverUrl;
  const profileBio = isOwnProfile
    ? myCreator?.bio || 'Discover talent. Share your world. A global stage for creators.'
    : viewedCreatorObj?.bio || `${viewedCreatorObj?.category || 'Creator'} · Talent Unbound`;
  const profileVerified =
    resolvedProfileId === 'brand' ||
    studio.verifiedCreatorIds.includes(resolvedProfileId) ||
    (isOwnProfile && studio.verifiedBadge);
  const profileFollowersIds = social.followersMap[resolvedProfileId] || [];
  const profileFollowingIds = social.followingMap[resolvedProfileId] || [];
  const profileAllPosts = enrichedPosts.filter((p) =>
    resolvedProfileId === 'brand' ? true : p.creatorId === resolvedProfileId
  );
  const profileLikesSum = profileAllPosts.reduce((sum, p) => sum + (p.likesCount || 0), 0);
  const profileGridPosts = useMemo(() => {
    if (profileTab === 'videos') {
      return profileAllPosts.filter((p) => p.mediaType === 'video' || p.mediaType === 'youtube');
    }
    if (profileTab === 'liked') {
      return isOwnProfile ? enrichedPosts.filter((p) => p.likedByMe) : [];
    }
    if (profileTab === 'saved') {
      return isOwnProfile
        ? enrichedPosts.filter((p) => p.savedByMe || social.savedPostIds.includes(p.id))
        : [];
    }
    return profileAllPosts;
  }, [profileTab, isOwnProfile, profileAllPosts, enrichedPosts, social.savedPostIds]);

  const isFollowingViewed = Boolean(
    session?.user?.id && profileFollowersIds.includes(session.user.id)
  );

  // Filtered creators & chats
  const filteredCreators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return creators;
    return creators.filter(
      (c) =>
        (c.fullName || '').toLowerCase().includes(q) ||
        (c.stageName || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q)
    );
  }, [creators, searchQuery]);

  const filteredThreads = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    if (!q) return peerThreads;
    return peerThreads.filter(
      (t) =>
        t.otherName.toLowerCase().includes(q) ||
        (t.lastMessage || '').toLowerCase().includes(q)
    );
  }, [peerThreads, chatSearch]);

  const activeThreadObj = activePeer
    ? peerThreads.find((t) => t.otherId === activePeer.id) || null
    : null;

  const totalChatCount = peerThreads.length + (teamMessages.length > 0 ? 1 : 0);

  const handleStudioPublish = async (payload: {
    mediaType: 'video' | 'photo' | 'youtube';
    title: string;
    caption: string;
    youtubeUrl?: string;
    file?: File | null;
    durationSeconds?: number | null;
    soundId?: string;
  }): Promise<string | null> => {
    if (!requireSignIn() || !session || !myCreator) return 'Please sign in first.';
    try {
      let mediaUrl = '';
      if (payload.mediaType === 'youtube') {
        if (!getYouTubeEmbedUrl((payload.youtubeUrl || '').trim())) {
          return 'Enter a valid YouTube link.';
        }
        mediaUrl = (payload.youtubeUrl || '').trim();
      } else {
        if (!payload.file) {
          return payload.mediaType === 'video' ? 'Select a video file.' : 'Select a photo file.';
        }
        const uploaded = await uploadTalentMediaToSupabase(session.user.id, payload.file);
        if (uploaded.url) {
          mediaUrl = uploaded.url;
        } else {
          const uploadRes = await fetch('/api/talent/upload', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              'Content-Type': payload.file.type || 'application/octet-stream',
              'X-File-Name': payload.file.name,
            },
            body: payload.file,
          });
          const upData = (await uploadRes.json().catch(() => ({}))) as {
            url?: string;
            error?: string;
          };
          if (!uploadRes.ok || !upData.url) {
            return upData.error || uploaded.error || 'Upload failed.';
          }
          mediaUrl = upData.url;
        }
      }

      const created = await createTalentPostInSupabase(myCreator, {
        title: payload.title,
        caption: payload.caption,
        mediaType: payload.mediaType,
        mediaUrl,
        youtubeUrl: payload.mediaType === 'youtube' ? payload.youtubeUrl : undefined,
      });

      if (created.post) {
        setPosts((prev) => [created.post!, ...prev]);
      } else {
        const res = await fetch('/api/talent/posts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: payload.title,
            caption: payload.caption,
            mediaType: payload.mediaType,
            mediaUrl,
            youtubeUrl: payload.mediaType === 'youtube' ? payload.youtubeUrl : undefined,
            durationSeconds: payload.durationSeconds ?? undefined,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          post?: TalentPost;
          error?: string;
        };
        if (!res.ok || !data.post) {
          return data.error || created.error || 'Could not publish post.';
        }
        setPosts((prev) => [data.post!, ...prev]);
      }

      if (payload.soundId) {
        void incrementSoundUse(payload.soundId);
        setSounds((prev) =>
          prev.map((s) =>
            s.id === payload.soundId ? { ...s, usesCount: (s.usesCount || 0) + 1 } : s
          )
        );
      }

      setPostSoundId('');
      setFeedIndex(0);
      setScreen('home');
      flash('ok', 'Posted!');
      onFeedUpdated?.();
      return null;
    } catch {
      return 'Network error while posting.';
    }
  };

  return (
    <div
      id="creator-portal"
      className="relative w-full h-full bg-[#06020A] text-white flex flex-col overflow-hidden"
    >
      {/* Toast Notification */}
      {toast && (
        <div
          className={`absolute top-14 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full text-xs font-bold shadow-xl whitespace-nowrap ${
            toast.type === 'ok'
              ? 'bg-emerald-500 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Main Screen Container — locked on Home feed so header & dock never drift */}
      <div
        className={`flex-1 min-h-0 relative bg-[#06020A] ${
          screen === 'home'
            ? 'overflow-hidden overscroll-none'
            : 'overflow-y-auto overscroll-contain scrollbar-none'
        }`}
      >
        {/* ================= SCREEN 1: VERTICAL HOME FEED ================= */}
        {screen === 'home' && (
          <div
            className="relative h-full w-full bg-[#06020A] overflow-hidden touch-none select-none"
            onWheel={(e) => {
              if (scopedFeedPosts.length <= 1) return;
              if (Math.abs(e.deltaY) < 35) return;
              const now = Date.now();
              if (now - lastWheelNavRef.current < 360) return;
              lastWheelNavRef.current = now;
              if (e.deltaY > 0) {
                setFeedIndex((i) => Math.min(scopedFeedPosts.length - 1, i + 1));
              } else {
                setFeedIndex((i) => Math.max(0, i - 1));
              }
            }}
            onTouchStart={(e) => {
              touchStartYRef.current = e.touches[0].clientY;
            }}
            onTouchEnd={(e) => {
              if (touchStartYRef.current === null || scopedFeedPosts.length <= 1) return;
              const dy = touchStartYRef.current - e.changedTouches[0].clientY;
              touchStartYRef.current = null;
              if (dy > 48) {
                setFeedIndex((i) => Math.min(scopedFeedPosts.length - 1, i + 1));
              } else if (dy < -48) {
                setFeedIndex((i) => Math.max(0, i - 1));
              }
            }}
          >
            {/* Top Overlay Header matching screenshot (with safe-area inset) */}
            <div
              className="absolute top-0 inset-x-0 z-30 px-3.5 pb-6 bg-gradient-to-b from-black/85 via-black/45 to-transparent"
              style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFeedScope('for-you');
                    setFeedIndex(0);
                  }}
                  className="cursor-pointer text-left"
                  aria-label="Talent Unbound Home"
                >
                  <TalentWordmark />
                </button>

                <div className="flex items-center gap-1.5">
                  {!isInstalled && (
                    <button
                      type="button"
                      onClick={() => setShowInstallModal(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[10px] font-bold hover:bg-white/25 cursor-pointer"
                      aria-label="Install App"
                    >
                      <Download className="w-3 h-3 text-[#EC008C]" />
                      App
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setScreen('live')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-white text-[10px] font-extrabold tracking-wide shadow-[0_0_16px_rgba(236,0,140,0.65)] cursor-pointer"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {liveRooms.length > 0 ? `LIVE ${liveRooms.length}` : 'LIVE'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('chats')}
                    className="relative p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
                    aria-label="Chats"
                  >
                    <MessageCircle className="w-5 h-5 text-white" />
                    {totalChatCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EC008C] text-[9px] font-extrabold flex items-center justify-center">
                        {totalChatCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('notifications')}
                    className="relative p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
                    aria-label="Notifications"
                  >
                    <Bell className="w-5 h-5 text-white" />
                    {studio.recentRequests.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EC008C] text-[9px] font-extrabold flex items-center justify-center">
                        {studio.recentRequests.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Sub Tabs: For You · Following · Global + Search */}
              <div className="mt-2.5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {(
                    [
                      ['for-you', 'For You'],
                      ['following', 'Following'],
                      ['global', 'Global'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setFeedScope(id);
                        setFeedIndex(0);
                      }}
                      className={`pb-1 text-xs font-bold transition-all cursor-pointer ${
                        feedScope === id
                          ? 'text-white border-b-2 border-[#EC008C] shadow-[0_4px_12px_-2px_rgba(236,0,140,0.65)]'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setScreen('discover')}
                  className="p-1 text-white/85 hover:text-white cursor-pointer"
                  aria-label="Search"
                >
                  <Search className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Real Creators / LIVE Stories Row — hidden when app starts from zero */}
              {(liveRooms.length > 0 || creators.length > 0) && (
              <div className="mt-2.5 flex items-center gap-3 overflow-x-auto scrollbar-none pb-1">
                <button
                  type="button"
                  onClick={() => setScreen('post')}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span className="relative w-11 h-11 rounded-full p-[2px] bg-white/25">
                    {myCreator?.avatarUrl ? (
                      <img
                        src={myCreator.avatarUrl}
                        alt="My Story"
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="w-full h-full rounded-full bg-[#1C0B30] flex items-center justify-center text-[11px] font-extrabold text-white">
                        {getInitials(myDisplayName)}
                      </span>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#EC008C] border border-[#06020A] flex items-center justify-center">
                      <Plus className="w-2.5 h-2.5 text-white stroke-[3]" />
                    </span>
                  </span>
                  <span className="text-[9px] font-semibold text-white/85">My Story</span>
                </button>

                {liveRooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setScreen('live')}
                    className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span className="relative w-11 h-11 rounded-full p-[2px] bg-gradient-to-tr from-[#EC008C] via-[#F43F5E] to-[#7C3AED] shadow-[0_0_14px_rgba(236,0,140,0.65)] animate-pulse">
                      <span className="w-full h-full rounded-full bg-[#180A26] flex items-center justify-center text-[10px] font-extrabold text-white">
                        {getInitials(room.hostName)}
                      </span>
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 rounded-full bg-[#EC008C] text-[7px] font-black text-white uppercase">
                        LIVE
                      </span>
                    </span>
                    <span className="text-[9px] font-semibold text-white max-w-[52px] truncate">
                      {room.hostName}
                    </span>
                  </button>
                ))}

                {creators.slice(0, 8).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCreatorProfile(c.id)}
                    className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span className="w-11 h-11 rounded-full p-[2px] bg-gradient-to-tr from-[#EC008C] via-[#A855F7] to-[#7C3AED]">
                      {c.avatarUrl ? (
                        <img
                          src={c.avatarUrl}
                          alt={c.fullName}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="w-full h-full rounded-full bg-[#1B0C2E] flex items-center justify-center text-[10px] font-extrabold text-white">
                          {getInitials(c.fullName)}
                        </span>
                      )}
                    </span>
                    <span className="text-[9px] font-medium text-white/80 max-w-[52px] truncate">
                      {c.fullName.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
              )}

              {/* Active Sponsored Ad Card inside Feed (Admin-created TikTok-style ads) */}
              {activeSponsoredAd && (
                <a
                  href={activeSponsoredAd.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAdClick(activeSponsoredAd.id)}
                  className="mt-2 px-3 py-2 rounded-2xl bg-[#1A0B2B]/85 backdrop-blur-xl border border-[#EC008C]/45 flex items-center justify-between gap-2.5 hover:border-[#EC008C] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#F472B6]">
                      Sponsored · {activeSponsoredAd.companyName}
                    </p>
                    <p className="text-[11px] font-bold text-white truncate">{activeSponsoredAd.title}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#EC008C] to-[#A855F7] text-[10px] font-bold text-white shrink-0">
                    {activeSponsoredAd.ctaLabel}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </span>
                </a>
              )}

              {/* Admin Remote Announcement Banner / Maintenance Notice */}
              {(appControl?.maintenanceMode || appControl?.announcement) && (
                <div
                  className={`mt-2 px-3 py-1.5 rounded-xl text-[10px] font-bold text-center backdrop-blur-md border ${
                    appControl.maintenanceMode
                      ? 'bg-amber-600/85 border-amber-300/50 text-white'
                      : 'bg-[#7C3AED]/75 border-purple-200/35 text-white'
                  }`}
                >
                  {appControl.maintenanceMode
                    ? 'Maintenance update in progress — core features may briefly refresh.'
                    : appControl.announcement}
                </div>
              )}
            </div>

            {/* Active Full-Bleed Vertical Media Card */}
            {loading ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-10 h-10 rounded-full border-2 border-[#EC008C] border-t-transparent animate-spin" />
              </div>
            ) : activeFeedPost ? (
              <div
                className="relative w-full h-full bg-[#0A0412]"
                onDoubleClick={() => {
                  setHeartBurst(true);
                  window.setTimeout(() => setHeartBurst(false), 750);
                  if (!activeFeedPost.likedByMe) {
                    void handleToggleLike(activeFeedPost.id);
                  }
                }}
              >
                {/* Animated Double-Tap Heart Burst */}
                {heartBurst && (
                  <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
                    <Heart className="w-24 h-24 fill-[#EC008C] text-[#FF2E93] drop-shadow-[0_0_32px_rgba(236,0,140,0.9)] animate-ping" />
                  </div>
                )}

                {/* Media */}
                {activeFeedPost.mediaType === 'youtube' ? (
                  <button
                    type="button"
                    onClick={() => setActiveVideoPost(activeFeedPost)}
                    className="w-full h-full relative cursor-pointer"
                  >
                    <img
                      src={getYouTubeThumbnailUrl(activeFeedPost.youtubeUrl || activeFeedPost.mediaUrl) || ''}
                      alt={activeFeedPost.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="w-16 h-16 rounded-full bg-[#EC008C]/90 flex items-center justify-center shadow-[0_0_28px_rgba(236,0,140,0.6)]">
                        <Play className="w-7 h-7 fill-white text-white ml-1" />
                      </span>
                    </span>
                  </button>
                ) : activeFeedPost.mediaType === 'video' ? (
                  <video
                    key={activeFeedPost.id}
                    src={activeFeedPost.mediaUrl}
                    controls
                    playsInline
                    className="w-full h-full object-cover bg-black"
                  />
                ) : (
                  <ResilientImage
                    src={activeFeedPost.mediaUrl}
                    alt={activeFeedPost.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={activeFeedPost.title}
                  />
                )}

                {/* Bottom Readability Gradient */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-[#06020A] via-[#06020A]/70 to-transparent" />

                {/* Up / Down Feed Navigation Arrows */}
                {scopedFeedPosts.length > 1 && (
                  <div className="absolute right-3 top-28 z-20 flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={safeFeedIndex === 0}
                      onClick={() => setFeedIndex((i) => Math.max(0, i - 1))}
                      className="w-7 h-7 rounded-full bg-black/45 border border-white/15 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer"
                      aria-label="Previous post"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={safeFeedIndex >= scopedFeedPosts.length - 1}
                      onClick={() =>
                        setFeedIndex((i) => Math.min(scopedFeedPosts.length - 1, i + 1))
                      }
                      className="w-7 h-7 rounded-full bg-black/45 border border-white/15 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer"
                      aria-label="Next post"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Right Vertical Action Rail */}
                <div className="absolute right-3 bottom-24 z-20 flex flex-col items-center gap-3.5">
                  {/* Creator Avatar + Follow Plus */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => openCreatorProfile(activeFeedPost.creatorId)}
                      className="cursor-pointer"
                      aria-label={`View ${activeFeedPost.creatorName}`}
                    >
                      <DarkAvatar
                        src={activeFeedPost.creatorAvatarUrl}
                        name={activeFeedPost.creatorName}
                        size={44}
                        ring
                      />
                    </button>
                    {session?.user?.id !== activeFeedPost.creatorId &&
                      !myFollowingIds.has(activeFeedPost.creatorId) && (
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(activeFeedPost.creatorId)}
                          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#EC008C] text-white flex items-center justify-center shadow cursor-pointer"
                          aria-label="Follow creator"
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                        </button>
                      )}
                  </div>

                  {/* Like */}
                  <button
                    type="button"
                    onClick={() => handleToggleLike(activeFeedPost.id)}
                    className="flex flex-col items-center gap-0.5 cursor-pointer"
                  >
                    <Heart
                      className={`w-7 h-7 drop-shadow ${
                        activeFeedPost.likedByMe
                          ? 'fill-[#EC008C] text-[#EC008C]'
                          : 'fill-white/95 text-white'
                      }`}
                    />
                    <span className="text-[11px] font-bold tabular-nums drop-shadow">
                      {formatCompactCount(activeFeedPost.likesCount || 0)}
                    </span>
                  </button>

                  {/* Comments */}
                  <button
                    type="button"
                    onClick={() => handleToggleComments(activeFeedPost.id)}
                    className="flex flex-col items-center gap-0.5 cursor-pointer"
                  >
                    <MessageCircle className="w-7 h-7 fill-white/90 text-white drop-shadow" />
                    <span className="text-[11px] font-bold tabular-nums drop-shadow">
                      {formatCompactCount(activeFeedPost.commentsCount || 0)}
                    </span>
                  </button>

                  {/* Share */}
                  <button
                    type="button"
                    onClick={() => handleShare(activeFeedPost)}
                    className="flex flex-col items-center gap-0.5 cursor-pointer"
                  >
                    <Share2 className="w-6.5 h-6.5 text-white drop-shadow" />
                    <span className="text-[10px] font-bold drop-shadow">Share</span>
                  </button>

                  {/* Save */}
                  <button
                    type="button"
                    onClick={() => handleToggleSave(activeFeedPost.id)}
                    className="flex flex-col items-center gap-0.5 cursor-pointer"
                  >
                    <Bookmark
                      className={`w-6 h-6 drop-shadow ${
                        activeFeedPost.savedByMe
                          ? 'fill-[#EC008C] text-[#EC008C]'
                          : 'text-white'
                      }`}
                    />
                    <span className="text-[10px] font-bold drop-shadow">
                      {activeFeedPost.savedByMe ? 'Saved' : 'Save'}
                    </span>
                  </button>

                  {/* Spinning Sound Disc */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!session) {
                        requireSignIn();
                        return;
                      }
                      setScreen('studio');
                    }}
                    className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#1F1033] via-[#EC008C] to-[#7C3AED] p-[2px] animate-spin [animation-duration:7s] cursor-pointer"
                    aria-label="Sounds"
                  >
                    <div className="w-full h-full rounded-full bg-[#0A0412] flex items-center justify-center">
                      <Music2 className="w-3.5 h-3.5 text-white" />
                    </div>
                  </button>
                </div>

                {/* Bottom-Left Post Info */}
                <div className="absolute left-3.5 right-20 bottom-24 z-20 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => openCreatorProfile(activeFeedPost.creatorId)}
                    className="inline-flex items-center gap-1.5 font-extrabold text-sm text-white drop-shadow cursor-pointer"
                  >
                    <span>@{toHandle(activeFeedPost.creatorName)}</span>
                    {studio.verifiedCreatorIds.includes(activeFeedPost.creatorId) && (
                      <BadgeCheck className="w-4 h-4 text-[#1D9BF0]" />
                    )}
                  </button>
                  <p className="text-xs font-medium text-white/95 line-clamp-2 drop-shadow">
                    {activeFeedPost.title}
                    {activeFeedPost.caption ? ` — ${activeFeedPost.caption}` : ''}
                  </p>
                  <div className="flex items-center gap-3 text-[11px] font-semibold text-purple-100/90">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <Music2 className="w-3 h-3 text-[#EC008C] shrink-0" />
                      <span className="truncate">
                        Original Sound - {activeFeedPost.creatorName}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-white/80 shrink-0 tabular-nums">
                      <Play className="w-2.5 h-2.5 fill-white/80" />
                      {formatCompactCount(activeFeedPost.viewsCount || 0)} views
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* Clean Empty State with Official Emblem & Active LIVE Shortcut */
              <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-[#2B0C4D] via-[#0F061A] to-[#06020A]">
                <TalentEmblem size={88} />
                {liveRooms.length > 0 ? (
                  <>
                    <span className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EC008C] text-[10px] font-extrabold uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {liveRooms.length} Creator{liveRooms.length > 1 ? 's' : ''} LIVE Now
                    </span>
                    <h3 className="mt-2.5 text-xl font-extrabold">{liveRooms[0].title}</h3>
                    <p className="mt-1 text-xs text-purple-200/80 max-w-xs">
                      Hosted by {liveRooms[0].hostName} · Tap below to watch and send gifts live!
                    </p>
                    <button
                      type="button"
                      onClick={() => setScreen('live')}
                      className="mt-5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-extrabold shadow-[0_0_24px_rgba(236,0,140,0.5)] cursor-pointer"
                    >
                      Join LIVE Stream
                    </button>
                  </>
                ) : (
                  <>
                    <h3 className="mt-4 text-xl font-extrabold">
                      {feedScope === 'following'
                        ? 'No posts from creators you follow'
                        : 'Share the first moment'}
                    </h3>
                    <p className="mt-1.5 text-xs text-purple-200/75 max-w-xs">
                      {feedScope === 'following'
                        ? 'Follow creators in Discover to see their latest Shorts and photos here.'
                        : 'Join Talent Unbound to publish videos of any length, go LIVE, and grow worldwide.'}
                    </p>
                    <div className="mt-5 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => (feedScope === 'following' ? setScreen('discover') : setScreen('post'))}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold shadow-[0_0_20px_rgba(236,0,140,0.4)] cursor-pointer"
                      >
                        {feedScope === 'following' ? 'Explore Creators' : 'Create Post'}
                      </button>
                  {!session && (
                    <button
                      type="button"
                      onClick={() => requireSignIn()}
                      className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold cursor-pointer"
                    >
                      Sign In
                    </button>
                  )}
                </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= SCREEN 2: PROFILE ================= */}
        {screen === 'profile' && (
          <div className="min-h-full bg-[#06020A] text-white pb-28">
            {/* Purple Aurora Banner Header */}
            <div className="relative h-40 overflow-hidden bg-gradient-to-tr from-[#260C47] via-[#7C3AED] to-[#EC008C]">
              {profileCover && (
                <img
                  src={profileCover}
                  alt="Cover"
                  className="absolute inset-0 w-full h-full object-cover opacity-65"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-[#06020A]" />
              <div className="relative z-10 px-4 pt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('home')}
                  className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center cursor-pointer"
                  aria-label="Back"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <div className="relative flex items-center gap-1.5">
                  {isOwnProfile && (
                    <>
                      <button
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center cursor-pointer"
                        aria-label="Change cover"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleProfileImagePick('cover', f);
                        }}
                      />
                    </>
                  )}
                  {isOwnProfile ? (
                    <button
                      type="button"
                      onClick={() => setShowProfileMenu(true)}
                      className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center cursor-pointer"
                      aria-label="Open profile menu"
                    >
                      <MoreVertical className="w-4.5 h-4.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/talent-unbound`;
                        const shareText = `Check out @${profileHandle} on Talent Unbound`;
                        if (navigator.share) {
                          void navigator.share({ title: profileDisplayName, text: shareText, url }).catch(() => null);
                        } else if (navigator.clipboard) {
                          void navigator.clipboard.writeText(`${shareText} — ${url}`).then(
                            () => flash('ok', 'Profile link copied!'),
                            () => flash('err', 'Could not copy link.')
                          );
                        }
                      }}
                      className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center cursor-pointer"
                      aria-label="Share creator profile"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Avatar overlapping banner */}
            <div className="px-4 -mt-12 text-center space-y-2.5 relative z-10">
              <div className="relative inline-block">
                {profileAvatar ? (
                  <img
                    src={profileAvatar}
                    alt={profileDisplayName}
                    className="w-24 h-24 rounded-full object-cover ring-4 ring-[#7C3AED]/70 border-2 border-[#06020A] shadow-[0_0_28px_rgba(236,0,140,0.45)]"
                  />
                ) : (
                  <TalentEmblem size={96} />
                )}
                {profileVerified && (
                  <span className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-[#06020A] flex items-center justify-center">
                    <BadgeCheck className="w-5 h-5 text-[#1D9BF0]" />
                  </span>
                )}
                {isOwnProfile && (
                  <>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="absolute top-0 right-0 w-7 h-7 rounded-full bg-[#EC008C] text-white flex items-center justify-center shadow cursor-pointer"
                      aria-label="Upload avatar"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleProfileImagePick('avatar', f);
                      }}
                    />
                  </>
                )}
              </div>

              <div>
                <h2 className="text-xl font-extrabold inline-flex items-center gap-1.5">
                  <span>{profileDisplayName}</span>
                  {profileVerified && <BadgeCheck className="w-4.5 h-4.5 text-[#1D9BF0]" />}
                </h2>
                <p className="text-xs text-purple-200/70">@{profileHandle}</p>
              </div>

              {/* 3-Column Stats matching screenshot */}
              <div className="grid grid-cols-3 gap-2 max-w-[280px] mx-auto pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setFollowModal({ title: 'Following', ids: profileFollowingIds })
                  }
                  className="cursor-pointer"
                >
                  <p className="text-base font-extrabold tabular-nums">
                    {formatCompactCount(profileFollowingIds.length)}
                  </p>
                  <p className="text-[11px] text-purple-200/65">Following</p>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFollowModal({ title: 'Followers', ids: profileFollowersIds })
                  }
                  className="cursor-pointer"
                >
                  <p className="text-base font-extrabold tabular-nums">
                    {formatCompactCount(profileFollowersIds.length)}
                  </p>
                  <p className="text-[11px] text-purple-200/65">Followers</p>
                </button>
                <div>
                  <p className="text-base font-extrabold tabular-nums">
                    {formatCompactCount(profileLikesSum)}
                  </p>
                  <p className="text-[11px] text-purple-200/65">Likes</p>
                </div>
              </div>

              <p className="text-xs text-purple-100/80 max-w-xs mx-auto leading-relaxed">
                {profileBio}
              </p>

              {/* CTA Row: Follow / Edit Profile + Message + v dropdown */}
              <div className="flex items-center justify-center gap-2 pt-1 relative">
                {isOwnProfile ? (
                  <button
                    type="button"
                    onClick={() => setEditingProfile(true)}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold shadow-[0_4px_16px_rgba(236,0,140,0.4)] cursor-pointer"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      resolvedProfileId === 'brand'
                        ? requireSignIn()
                        : handleToggleFollow(resolvedProfileId)
                    }
                    className={`px-7 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      isFollowingViewed
                        ? 'bg-white/15 border border-white/20 text-white'
                        : 'bg-gradient-to-r from-[#EC008C] to-[#FF2E93] shadow-[0_4px_16px_rgba(236,0,140,0.4)] text-white'
                    }`}
                  >
                    {isFollowingViewed ? 'Following' : 'Follow'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isOwnProfile || resolvedProfileId === 'brand') {
                      setScreen('chats');
                    } else {
                      openPeerChat({
                        id: resolvedProfileId,
                        name: profileDisplayName,
                        avatarUrl: profileAvatar,
                      });
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#1A0E29] border border-white/15 text-xs font-bold hover:bg-[#241338] cursor-pointer"
                >
                  Message
                </button>

                {isOwnProfile && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowProfileActionsDrop((v) => !v)}
                      className="p-2.5 rounded-xl bg-[#1A0E29] border border-white/15 cursor-pointer"
                      aria-label="My account options"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>

                    {showProfileActionsDrop && (
                      <div className="absolute right-6 top-12 w-44 rounded-xl bg-[#190D29] border border-[#7C3AED]/40 shadow-xl z-30 overflow-hidden text-left">
                        <button
                          type="button"
                          onClick={() => {
                            setShowProfileActionsDrop(false);
                            setScreen('studio');
                          }}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold hover:bg-white/10 cursor-pointer"
                        >
                          Creator Dashboard
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowProfileActionsDrop(false);
                            setScreen('advertise');
                          }}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold hover:bg-white/10 cursor-pointer"
                        >
                          Advertise with Us
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowProfileActionsDrop(false);
                            setScreen('settings');
                          }}
                          className="w-full px-3.5 py-2.5 text-xs font-semibold hover:bg-white/10 cursor-pointer"
                        >
                          Settings &amp; Privacy
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Public Profile Tabs (2 tabs for others, 4 tabs incl. private Liked/Saved for own account only) */}
            <div className={`mt-5 grid ${isOwnProfile ? 'grid-cols-4' : 'grid-cols-2'} border-y border-white/10`}>
              {(isOwnProfile
                ? ([
                    ['posts', Grid3X3, 'Posts'],
                    ['videos', Film, 'Videos'],
                    ['liked', Heart, 'Liked'],
                    ['saved', Bookmark, 'Saved'],
                  ] as const)
                : ([
                    ['posts', Grid3X3, 'Posts'],
                    ['videos', Film, 'Videos'],
                  ] as const)
              ).map(([id, Icon, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setProfileTab(id)}
                  className={`py-3 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    profileTab === id
                      ? 'text-white border-b-2 border-[#EC008C]'
                      : 'text-purple-200/50 hover:text-white'
                  }`}
                  aria-label={label}
                >
                  <Icon className="w-4.5 h-4.5" />
                  {!isOwnProfile && <span className="text-[11px] font-bold">{label}</span>}
                </button>
              ))}
            </div>

            {/* 3-Column Tight Portrait Media Grid */}
            {profileGridPosts.length > 0 ? (
              <div className="grid grid-cols-3 gap-0.5 pt-0.5">
                {profileGridPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      const idx = enrichedPosts.findIndex((p) => p.id === post.id);
                      if (idx >= 0) {
                        setFeedScope('for-you');
                        setFeedIndex(idx);
                        setScreen('home');
                      }
                    }}
                    className="relative aspect-[3/4] bg-[#140A20] overflow-hidden group cursor-pointer"
                  >
                    {post.mediaType === 'youtube' ? (
                      <img
                        src={getYouTubeThumbnailUrl(post.youtubeUrl || post.mediaUrl) || ''}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                    ) : post.mediaType === 'video' ? (
                      <video
                        src={post.mediaUrl}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                    ) : (
                      <ResilientImage
                        src={post.mediaUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                        fallbackTitle={post.title}
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 to-transparent" />
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-white tabular-nums">
                      <Play className="w-2.5 h-2.5 fill-white" />
                      {formatCompactCount(post.viewsCount || 0)}
                    </span>
                    {isOwnProfile && post.creatorId === myCreator?.id && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeletePost(post.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.stopPropagation();
                            void handleDeletePost(post.id);
                          }
                        }}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-rose-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Delete post"
                      >
                        <Trash2 className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-12 px-6 text-center text-xs text-purple-200/60">
                {profileTab === 'posts'
                  ? 'No posts published yet.'
                  : profileTab === 'saved'
                  ? 'No saved posts yet.'
                  : 'Nothing here yet.'}
              </div>
            )}
          </div>
        )}

        {/* ================= SCREEN 3: CREATOR DASHBOARD / STUDIO (STRICTLY PRIVATE) ================= */}
        {screen === 'studio' &&
          (!session || !myCreator ? (
            <div className="min-h-full bg-gradient-to-b from-[#200834] via-[#0B0414] to-[#06020A] text-white flex flex-col items-center justify-center px-6 text-center pb-28">
              <div className="w-16 h-16 rounded-full bg-[#EC008C]/20 border border-[#EC008C]/50 flex items-center justify-center mb-4">
                <Lock className="w-7 h-7 text-[#EC008C]" />
              </div>
              <h2 className="text-xl font-extrabold">Private Creator Studio</h2>
              <p className="text-xs text-purple-200/75 max-w-xs mt-1.5 leading-relaxed">
                Creator Studio is strictly private to each creator account. Sign in to view only your own analytics, wallet, sounds, and earnings.
              </p>
              <button
                type="button"
                onClick={() => requireSignIn()}
                className="mt-5 px-7 py-3 rounded-full bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-extrabold shadow-[0_6px_24px_rgba(236,0,140,0.45)] cursor-pointer"
              >
                Sign In to My Studio
              </button>
            </div>
          ) : (
            <TalentDashboardView
              accessToken={session.access_token}
              myDisplayName={myDisplayName}
              avatarUrl={myCreator.avatarUrl}
              studio={studio}
              sounds={sounds}
              onBack={() => setScreen('profile')}
              onOpenSettings={() => setScreen('settings')}
              onOpenCoinsModal={() => setShowCoinsModal(true)}
              onOpenLive={() => setScreen('live')}
              regionLabel={appControl?.regionLabel || 'Worldwide'}
              enabledPaymentMethods={appControl?.paymentMethods}
              onRefreshStudio={refreshStudioOnly}
              onRefreshSounds={refreshSoundsOnly}
              onUseSoundInPost={(sound) => {
                if (!requireSignIn()) return;
                setPostSoundId(sound.id);
                setScreen('post');
              }}
              onFlash={flash}
            />
          ))}

        {/* ================= SCREEN 4: ADVERTISE ================= */}
        {screen === 'advertise' && (
          <TalentAdvertiseView
            onBack={() => setScreen('profile')}
            defaultName={myCreator?.fullName || ''}
            defaultEmail={myCreator?.email || ''}
            onFlash={flash}
          />
        )}

        {/* ================= SCREEN 5: SETTINGS & PRIVACY ================= */}
        {screen === 'settings' && (
          <TalentSettingsView
            displayName={myDisplayName}
            handle={toHandle(myDisplayName)}
            avatarUrl={myCreator?.avatarUrl}
            isSignedIn={Boolean(session)}
            onBack={() => setScreen('profile')}
            onOpenSecurity={() => setScreen('security')}
            onOpenNotifications={() => setScreen('notifications')}
            onOpenHelp={() => {
              setActiveTeamChat(true);
              setActivePeer(null);
              setScreen('chats');
            }}
            onOpenProfileEdit={() => {
              if (!requireSignIn()) return;
              setEditingProfile(true);
              setScreen('profile');
            }}
            onOpenInstall={() => setShowInstallModal(true)}
            onSignOut={handleSignOut}
            onRequireSignIn={() => requireSignIn()}
            emailVerified={Boolean(myCreator?.emailVerified || emailVerifiedLocal)}
            appVersion={appControl?.appVersion || '1.0.0'}
            minVersion={appControl?.minVersion || '1.0.0'}
            regionLabel={appControl?.regionLabel || 'Worldwide'}
            onSendEmailCode={async () => {
              if (!session?.access_token) return { ok: false, error: 'Please sign in first.' };
              return sendEmailVerifyCode(session.access_token);
            }}
            onConfirmEmailCode={async (code: string) => {
              if (!session?.access_token) return { ok: false, error: 'Please sign in first.' };
              const res = await confirmEmailVerifyCode(session.access_token, code);
              if (res.ok) setEmailVerifiedLocal(true);
              return res;
            }}
          />
        )}

        {/* ================= SCREEN 6: SECURITY ================= */}
        {screen === 'security' && (
          <TalentSecurityView
            lastSignIn={session?.user?.last_sign_in_at}
            authProvider={myCreator?.authProvider || 'email'}
            onBack={() => setScreen('settings')}
            onChangePassword={handleSecurityPasswordReset}
          />
        )}

        {/* ================= SCREEN 7: NOTIFICATIONS ================= */}
        {screen === 'notifications' && (
          <TalentNotificationsView
            onBack={() => setScreen('chats')}
            onSelectCategory={() => {
              setScreen('chats');
            }}
          />
        )}

        {/* ================= SCREEN 8: CHATS & MESSAGES ================= */}
        {screen === 'chats' && (
          <div className="min-h-full bg-[#06020A] text-white flex flex-col pb-28">
            {/* Active Conversation View */}
            {activeTeamChat || activePeer ? (
              <div className="flex flex-col h-full min-h-[620px]">
                <div className="sticky top-0 z-20 px-4 py-3 bg-[#06020A]/95 border-b border-white/10 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTeamChat(false);
                      setActivePeer(null);
                    }}
                    className="p-1 -ml-1 rounded-full hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  {activeTeamChat ? (
                    <TalentEmblem size={36} />
                  ) : (
                    <DarkAvatar
                      src={activePeer?.avatarUrl}
                      name={activePeer?.name || 'Creator'}
                      size={36}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">
                      {activeTeamChat ? 'GRSEI Team' : activePeer?.name}
                    </p>
                    <p className="text-[11px] text-purple-200/65">
                      {activeTeamChat ? 'Official Support' : 'Direct Message'}
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {activeTeamChat ? (
                    teamMessages.length === 0 ? (
                      <p className="text-center text-xs text-purple-200/60 py-10">
                        Message GRSEI Team for support or collaborations.
                      </p>
                    ) : (
                      teamMessages.map((m) => {
                        const mine = m.senderRole !== 'admin';
                        return (
                          <div
                            key={m.id}
                            className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs ${
                                mine
                                  ? 'bg-gradient-to-r from-[#EC008C] to-[#9333EA] text-white'
                                  : 'bg-[#190D29] border border-white/10 text-purple-50'
                              }`}
                            >
                              <p>{m.message}</p>
                              <p className="mt-1 text-[9px] opacity-70">
                                {formatShortDate(m.createdAt)}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )
                  ) : activeThreadObj?.messages.length ? (
                    activeThreadObj.messages.map((m) => {
                      const mine = m.senderId === session?.user?.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs ${
                              mine
                                ? 'bg-gradient-to-r from-[#EC008C] to-[#9333EA] text-white'
                                : 'bg-[#190D29] border border-white/10 text-purple-50'
                            }`}
                          >
                            <p>{m.message}</p>
                            <p className="mt-1 text-[9px] opacity-70">
                              {formatShortDate(m.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-center text-xs text-purple-200/60 py-10">
                      Say hello to {activePeer?.name}!
                    </p>
                  )}
                  <div ref={msgBottomRef} />
                </div>

                <form
                  onSubmit={activeTeamChat ? handleSendTeamMessage : handleSendPeerDm}
                  className="p-3 border-t border-white/10 bg-[#0A0412] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={activeTeamChat ? teamDraft : peerDraft}
                    onChange={(e) =>
                      activeTeamChat
                        ? setTeamDraft(e.target.value)
                        : setPeerDraft(e.target.value)
                    }
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2.5 rounded-full bg-[#190D29] border border-white/10 text-xs text-white placeholder:text-purple-200/45 focus:outline-none focus:border-[#EC008C]"
                  />
                  <button
                    type="submit"
                    disabled={activeTeamChat ? teamSending : peerSending}
                    className="w-10 h-10 rounded-full bg-gradient-to-r from-[#EC008C] to-[#7C3AED] flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Send"
                  >
                    <Send className="w-4 h-4 text-white" />
                  </button>
                </form>
              </div>
            ) : (
              /* Inbox List View matching Screen 8 */
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setChatTopTab('chats')}
                      className={`text-sm font-bold pb-1 cursor-pointer ${
                        chatTopTab === 'chats'
                          ? 'text-white border-b-2 border-[#EC008C]'
                          : 'text-purple-200/60'
                      }`}
                    >
                      Chats
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('notifications')}
                      className="text-sm font-bold pb-1 text-purple-200/60 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      Notifications
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatTopTab('messages')}
                      className={`text-sm font-bold pb-1 inline-flex items-center gap-1 cursor-pointer ${
                        chatTopTab === 'messages'
                          ? 'text-white border-b-2 border-[#EC008C]'
                          : 'text-purple-200/60'
                      }`}
                    >
                      Messages
                      {peerThreads.length > 0 && (
                        <span className="px-1.5 py-0.5 text-[9px] rounded-full bg-[#EC008C] text-white">
                          {peerThreads.length}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Search bar */}
                <div className="relative">
                  <Search className="w-4 h-4 text-purple-200/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    placeholder="Search chats..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#150C21] border border-white/10 text-xs text-white placeholder:text-purple-200/45 focus:outline-none focus:border-[#EC008C]"
                  />
                </div>

                {!session ? (
                  <div className="py-10 text-center space-y-3">
                    <TalentEmblem size={64} className="mx-auto" />
                    <p className="text-sm font-bold">Sign in to message creators</p>
                    <button
                      type="button"
                      onClick={() => requireSignIn()}
                      className="px-6 py-2.5 rounded-xl bg-[#EC008C] text-xs font-bold cursor-pointer"
                    >
                      Sign In / Join
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Pinned GRSEI Team Row */}
                    <button
                      type="button"
                      onClick={() => {
                        setActivePeer(null);
                        setActiveTeamChat(true);
                      }}
                      className="w-full p-3 rounded-2xl bg-[#150C21] hover:bg-[#1E1030] border border-[#7C3AED]/30 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <TalentEmblem size={44} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white flex items-center gap-1">
                          GRSEI Team
                          <BadgeCheck className="w-3.5 h-3.5 text-[#1D9BF0]" />
                        </p>
                        <p className="text-xs text-purple-200/70 truncate">
                          {teamMessages[teamMessages.length - 1]?.message ||
                            'Welcome to Talent Unbound!'}
                        </p>
                      </div>
                      <span className="text-[10px] text-purple-200/50">
                        {teamMessages.length > 0
                          ? formatShortDate(teamMessages[teamMessages.length - 1].createdAt)
                          : 'Official'}
                      </span>
                    </button>

                    {/* Real Peer Threads */}
                    {filteredThreads.map((t) => (
                      <button
                        key={t.threadKey}
                        type="button"
                        onClick={() => {
                          setActiveTeamChat(false);
                          setActivePeer({
                            id: t.otherId,
                            name: t.otherName,
                            avatarUrl: t.otherAvatarUrl,
                          });
                        }}
                        className="w-full p-3 rounded-2xl bg-[#120A1D] hover:bg-[#1C0F2C] border border-white/8 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <DarkAvatar src={t.otherAvatarUrl} name={t.otherName} size={44} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{t.otherName}</p>
                          <p className="text-xs text-purple-200/65 truncate">{t.lastMessage}</p>
                        </div>
                        <span className="text-[10px] text-purple-200/50">
                          {formatShortDate(t.lastAt)}
                        </span>
                      </button>
                    ))}

                    {filteredThreads.length === 0 && (
                      <p className="text-center text-xs text-purple-200/55 py-6">
                        Start a conversation from any creator profile in Discover.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= DISCOVER / EXPLORE ================= */}
        {screen === 'discover' && (
          <TalentExploreView
            myAvatarUrl={myCreator?.avatarUrl}
            myDisplayName={myDisplayName}
            myUserId={session?.user?.id}
            unreadNotifications={
              peerThreads.filter(
                (t) =>
                  session?.user?.id &&
                  t.lastSenderId &&
                  t.lastSenderId !== session.user.id
              ).length
            }
            creators={creators}
            posts={enrichedPosts}
            liveRooms={liveRooms}
            verifiedCreatorIds={studio.verifiedCreatorIds}
            followingMap={social.followingMap}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenMyProfile={() => {
              if (!session || !myCreator) {
                requireSignIn();
                return;
              }
              setShowProfileMenu(false);
              setShowProfileActionsDrop(false);
              setHubPanel(null);
              setViewingProfileId(myCreator.id);
              setProfileTab('posts');
              setScreen('profile');
            }}
            onOpenNotifications={() => setScreen('notifications')}
            onOpenCreatorProfile={(id) => openCreatorProfile(id)}
            onToggleFollow={(id) => void handleToggleFollow(id)}
            onOpenPost={(post) => setActiveVideoPost(post)}
            onToggleLike={(postId) => void handleToggleLike(postId)}
            onOpenComments={(postId) => void handleToggleComments(postId)}
            onOpenLive={() => setScreen('live')}
            onOpenAdvertise={() => setScreen('advertise')}
            onOpenCreatePost={() => setScreen('post')}
          />
        )}

        {/* ================= CREATE POST (+) — TIKTOK STUDIO ================= */}
        {screen === 'post' && (
          <TalentUploadStudio
            isSignedIn={Boolean(session)}
            sounds={sounds}
            initialSoundId={postSoundId}
            onRequireSignIn={() => {
              requireSignIn();
            }}
            onClose={() => setScreen('home')}
            onPublish={handleStudioPublish}
            onFlash={flash}
          />
        )}

        {/* ================= LIVE HUB ================= */}
        {screen === 'live' && (
          <div className="min-h-full bg-[#06020A] text-white pb-28">
            <div className="sticky top-0 z-20 px-4 py-3 bg-[#06020A]/95 border-b border-white/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setScreen('home')}
                className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
                <span className="w-2 h-2 rounded-full bg-[#EC008C] animate-pulse" />
                Talent Unbound LIVE
              </span>
              <button
                type="button"
                onClick={() => setShowCoinsModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" />
                {studio.coinBalance}
              </button>
            </div>
            <div className="p-3 bg-white text-slate-900 rounded-2xl m-2">
              <TalentLiveHub
                accessToken={session?.access_token}
                myCreatorId={session?.user?.id}
                myDisplayName={myDisplayName}
                coinBalance={studio.coinBalance}
                verifiedCreatorIds={studio.verifiedCreatorIds}
                onCoinBalanceChange={(next) =>
                  setStudio((prev) => ({ ...prev, coinBalance: next }))
                }
                onOpenCoinsModal={() => setShowCoinsModal(true)}
                onRequireSignIn={requireSignIn}
                onFlash={flash}
              />
            </div>
          </div>
        )}
      </div>

      {/* ================= FLOATING ROUNDED-PILL GLASS NAVIGATION DOCK ================= */}
      {screen !== 'post' && (
        <div
          className="fixed bottom-0 inset-x-0 z-40 px-4 pointer-events-none flex justify-center"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
        >
          <nav
            aria-label="Talent Unbound navigation"
            className="pointer-events-auto w-full max-w-[340px] h-16 px-2.5 rounded-full bg-[#12061E]/90 backdrop-blur-2xl border border-[#A855F7]/35 shadow-[0_14px_38px_rgba(0,0,0,0.72),0_0_28px_rgba(124,58,237,0.28)] grid grid-cols-5 items-center"
          >
            <button
              type="button"
              onClick={() => setScreen('home')}
              aria-label="Home"
              className={`mx-auto w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                screen === 'home'
                  ? 'bg-gradient-to-tr from-[#EC008C] to-[#FF2E93] text-white shadow-[0_0_20px_rgba(236,0,140,0.65)] scale-105'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              <Home className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setScreen('discover')}
              aria-label="Discover"
              className={`mx-auto w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                screen === 'discover'
                  ? 'bg-gradient-to-tr from-[#EC008C] to-[#FF2E93] text-white shadow-[0_0_20px_rgba(236,0,140,0.65)] scale-105'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              <Compass className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setScreen('post')}
              aria-label="Create Post"
              className="mx-auto w-11 h-11 rounded-full bg-white text-[#06020A] flex items-center justify-center shadow-[0_0_18px_rgba(236,0,140,0.6)] hover:scale-105 transition-transform cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[3]" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!session) {
                  requireSignIn();
                  return;
                }
                setScreen('studio');
              }}
              aria-label="My Private Studio"
              className={`mx-auto w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                screen === 'studio'
                  ? 'bg-gradient-to-tr from-[#EC008C] to-[#FF2E93] text-white shadow-[0_0_20px_rgba(236,0,140,0.65)] scale-105'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              <Film className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!session || !myCreator) {
                  requireSignIn();
                  return;
                }
                setShowProfileMenu(false);
                setShowProfileActionsDrop(false);
                setHubPanel(null);
                setViewingProfileId(myCreator.id);
                setProfileTab('posts');
                setScreen('profile');
              }}
              aria-label="My Profile"
              className={`mx-auto w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                screen === 'profile' && isOwnProfile
                  ? 'bg-gradient-to-tr from-[#EC008C] to-[#FF2E93] text-white shadow-[0_0_20px_rgba(236,0,140,0.65)] scale-105'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              <User className="w-5 h-5" />
            </button>
          </nav>
        </div>
      )}

      {/* ================= COMMENTS DRAWER ================= */}
      {openCommentsPostId && (
        <div
          className="absolute inset-0 z-50 bg-black/75 flex items-end"
          onClick={() => setOpenCommentsPostId(null)}
        >
          <div
            className="w-full max-h-[68%] bg-[#130A1F] border-t border-[#7C3AED]/40 rounded-t-3xl p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-sm font-bold">Comments</h3>
              <button
                type="button"
                onClick={() => setOpenCommentsPostId(null)}
                className="p-1 text-purple-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-3">
              {(commentsByPost[openCommentsPostId] || []).length === 0 ? (
                <p className="text-xs text-purple-200/60 text-center py-6">
                  Be the first to comment!
                </p>
              ) : (
                (commentsByPost[openCommentsPostId] || []).map((c) => (
                  <div key={c.id} className="flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-white">{c.creatorName}</p>
                      <p className="text-purple-100/85 mt-0.5">{c.text}</p>
                    </div>
                    {session?.user?.id === c.creatorId && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(openCommentsPostId, c.id)}
                        className="text-rose-400 p-1 cursor-pointer"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="pt-2 border-t border-white/10 flex gap-2">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3.5 py-2 rounded-full bg-[#090412] border border-white/15 text-xs text-white focus:outline-none focus:border-[#EC008C]"
              />
              <button
                type="button"
                disabled={commentBusy}
                onClick={() => handleAddComment(openCommentsPostId)}
                className="px-4 py-2 rounded-full bg-[#EC008C] text-xs font-bold cursor-pointer"
              >
                Post
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= YOUTUBE VIDEO MODAL ================= */}
      {activeVideoPost && (
        <div
          className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setActiveVideoPost(null)}
        >
          <div
            className="w-full max-w-md space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setActiveVideoPost(null)}
                className="p-2 rounded-full bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
              <iframe
                src={getYouTubeEmbedUrl(activeVideoPost.youtubeUrl || activeVideoPost.mediaUrl) || ''}
                title={activeVideoPost.title}
                className="w-full h-full"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= FOLLOWERS / FOLLOWING MODAL ================= */}
      {followModal && (
        <div
          className="absolute inset-0 z-50 bg-black/80 flex items-end"
          onClick={() => setFollowModal(null)}
        >
          <div
            className="w-full max-h-[65%] bg-[#130A1F] border-t border-[#7C3AED]/40 rounded-t-3xl p-4 space-y-3 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{followModal.title}</h3>
              <button
                type="button"
                onClick={() => setFollowModal(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {followModal.ids.length === 0 ? (
              <p className="text-xs text-purple-200/60 text-center py-6">None yet.</p>
            ) : (
              followModal.ids.map((id) => {
                const c = creators.find((x) => x.id === id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setFollowModal(null);
                      openCreatorProfile(id);
                    }}
                    className="w-full p-2.5 rounded-xl bg-white/5 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <DarkAvatar
                      src={c?.avatarUrl}
                      name={c?.stageName || c?.fullName || 'Creator'}
                      size={36}
                    />
                    <span className="text-xs font-bold">
                      {c?.stageName || c?.fullName || 'Creator'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= EDIT PROFILE MODAL ================= */}
      {editingProfile && (
        <div
          className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setEditingProfile(false)}
        >
          <form
            onSubmit={handleSaveProfileDetails}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#130A1F] border border-[#7C3AED]/40 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Edit Profile</h3>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-3.5 py-2 rounded-xl bg-[#090412] border border-white/15 text-xs text-white"
            />
            <input
              type="text"
              value={editStageName}
              onChange={(e) => setEditStageName(e.target.value)}
              placeholder="Stage / Creator Name"
              className="w-full px-3.5 py-2 rounded-xl bg-[#090412] border border-white/15 text-xs text-white"
            />
            <select
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#090412] border border-white/15 text-xs text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Bio"
              className="w-full px-3.5 py-2 rounded-xl bg-[#090412] border border-white/15 text-xs text-white resize-none"
            />
            <button
              type="submit"
              disabled={profileSaving}
              className="w-full py-2.5 rounded-xl bg-[#EC008C] text-xs font-bold cursor-pointer"
            >
              {profileSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* ================= COINS TOP-UP MODAL ================= */}
      {showCoinsModal && (
        <div
          className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setShowCoinsModal(false)}
        >
          <form
            onSubmit={handleModalCoinSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#130A1F] border border-[#7C3AED]/40 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-300" />
                Get Coins
              </h3>
              <button
                type="button"
                onClick={() => setShowCoinsModal(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(paypalPackages && paypalPackages.length > 0 ? paypalPackages : COIN_PACKAGES).map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setModalCoinPkg(pkg.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    modalCoinPkg === pkg.id
                      ? 'bg-[#EC008C]/20 border-[#EC008C]'
                      : 'bg-[#090412] border-white/10'
                  }`}
                >
                  <p className="text-xs font-bold text-white">{pkg.coins} Coins</p>
                  <p className="text-[11px] text-amber-300">${pkg.priceUsd}</p>
                </button>
              ))}
            </div>
            {paypalCatalogNote && (
              <p className="text-[10px] text-purple-200/65 leading-snug">{paypalCatalogNote}</p>
            )}
            {appControl?.paymentMethods?.paypal !== false && (
              <button
                type="button"
                disabled={paypalCheckoutBusy}
                onClick={() => void handleStartPayPalCoinCheckout()}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#1D9BF0] text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {paypalCheckoutBusy
                  ? 'Creating Sandbox Order...'
                  : `Pay with ${PAYPAL_ENV_LABEL}`}
              </button>
            )}
            <div className="pt-2 border-t border-white/10 space-y-2.5">
              {appControl?.paymentNote && (
                <p className="text-[11px] text-purple-200/75 leading-relaxed">
                  {appControl.paymentNote}
                </p>
              )}
              <select
                value={modalCoinMethod}
                onChange={(e) => setModalCoinMethod(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#090412] border border-white/15 text-xs text-white"
              >
                {appControl?.paymentMethods?.mobileMoney !== false && (
                  <option value="Mobile Money">Mobile Money (M-Pesa / Lumicash / EcoCash / MTN)</option>
                )}
                {appControl?.paymentMethods?.bankTransfer !== false && (
                  <option value="Bank Transfer">International Bank Transfer (SWIFT / IBAN)</option>
                )}
                {appControl?.paymentMethods?.paypal !== false && (
                  <option value="PayPal">PayPal Manual Reference</option>
                )}
                {appControl?.paymentMethods?.card !== false && (
                  <option value="Card">Card (Visa / Mastercard)</option>
                )}
              </select>
              <input
                type="text"
                required
                value={modalCoinRef}
                onChange={(e) => setModalCoinRef(e.target.value)}
                placeholder={`${modalCoinMethod} reference code`}
                className="w-full px-3.5 py-2 rounded-xl bg-[#090412] border border-white/15 text-xs text-white"
              />
              <button
                type="submit"
                disabled={modalCoinBusy}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold cursor-pointer"
              >
                {modalCoinBusy ? 'Submitting...' : 'Submit Manual Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= AUTH MODAL ================= */}
      {showAuthModal && (
        <div
          className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="w-full max-w-sm bg-[#130A1F] border border-[#7C3AED]/45 rounded-2xl p-5 space-y-4 max-h-[90%] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <TalentEmblem size={36} />
                <div>
                  <h3 className="text-sm font-extrabold">
                    {authMode === 'login'
                      ? 'Sign In'
                      : authMode === 'signup'
                      ? 'Join Talent Unbound'
                      : authMode === 'recovery'
                      ? 'Set New Password'
                      : 'Reset Password'}
                  </h3>
                  <p className="text-[11px] text-purple-200/65">Real Creator Account</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="p-1 text-purple-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {authMsg && (
              <p
                className={`text-xs px-3 py-2 rounded-xl font-semibold ${
                  authMsg.type === 'ok'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {authMsg.text}
              </p>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-2.5">
              {authMode === 'signup' && (
                <>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#090412] border border-white/15 text-xs text-white focus:border-[#EC008C] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#090412] border border-white/15 text-xs text-white focus:border-[#EC008C] focus:outline-none"
                  />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#090412] border border-white/15 text-xs text-white focus:border-[#EC008C] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {authMode !== 'recovery' && (
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090412] border border-white/15 text-xs text-white focus:border-[#EC008C] focus:outline-none"
                />
              )}

              {authMode !== 'forgot' && (
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === 'recovery' ? 'New Password (8+ chars)' : 'Password'}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#090412] border border-white/15 text-xs text-white focus:border-[#EC008C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-200/60 cursor-pointer"
                    aria-label="Toggle password"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              )}

              {(authMode === 'signup' || authMode === 'recovery') && (
                <div className="relative">
                  <input
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#090412] border border-white/15 text-xs text-white focus:border-[#EC008C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-200/60 cursor-pointer"
                    aria-label="Toggle confirm password"
                  >
                    {showConfirmPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'login'
                  ? 'Sign In'
                  : authMode === 'signup'
                  ? 'Create Account'
                  : authMode === 'recovery'
                  ? 'Save New Password'
                  : 'Send Reset Link'}
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-purple-200/75 pt-1">
              {authMode === 'login' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot');
                      setAuthMsg(null);
                    }}
                    className="hover:text-white cursor-pointer"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthMsg(null);
                    }}
                    className="font-bold text-[#EC008C] hover:underline cursor-pointer"
                  >
                    Create Account
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthMsg(null);
                  }}
                  className="font-bold text-[#EC008C] hover:underline cursor-pointer mx-auto"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Own Profile Menu Drawer */}
      <TalentProfileMenuDrawer
        open={showProfileMenu && isOwnProfile}
        displayName={myDisplayName}
        handle={toHandle(myDisplayName)}
        avatarUrl={myCreator?.avatarUrl}
        onClose={() => setShowProfileMenu(false)}
        onSelect={handleProfileMenuSelect}
      />

      {/* Full-screen Hub Panel Overlay (Wallet, QR, Academy, LIVE Centre, Activity, etc.) */}
      {hubPanel && (
        <div className="fixed inset-0 z-50 bg-[#06020A] overflow-y-auto">
          <div className="max-w-md mx-auto min-h-full">
            <TalentHubPanel
              kind={hubPanel}
              displayName={myDisplayName}
              handle={toHandle(myDisplayName)}
              avatarUrl={myCreator?.avatarUrl}
              studio={studio}
              paypalWallet={paypalWallet}
              subscriptionBusy={paypalSubBusy}
              onStartSubscription={() => void handleStartPayPalSubscription()}
              savedCount={social.savedPostIds.length}
              likedCount={enrichedPosts.filter((p) => p.likedByMe).length}
              isSignedIn={Boolean(session)}
              onBack={() => setHubPanel(null)}
              onOpenCoinsModal={() => {
                setHubPanel(null);
                setShowCoinsModal(true);
              }}
              onOpenLiveRoom={() => {
                setHubPanel(null);
                setScreen('live');
              }}
              onOpenMonetize={() => {
                setHubPanel(null);
                setScreen('studio');
              }}
              onFlash={flash}
            />
          </div>
        </div>
      )}

      {/* Official One-Tap App Install Modal */}
      <TalentInstallModal
        open={showInstallModal}
        onClose={() => setShowInstallModal(false)}
      />
    </div>
  );
}
