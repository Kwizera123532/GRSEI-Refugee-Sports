import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import type { Session } from '@supabase/supabase-js';
import {
  BadgeCheck,
  Bell,
  Bookmark,
  Camera,
  Check,
  Coins,
  Crown,
  Eye,
  EyeOff,
  Film,
  Heart,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  Music2,
  Play,
  PlusSquare,
  Radio,
  Search,
  Send,
  Share2,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  Youtube,
  Home,
  Settings,
  ShieldCheck,
  LockKeyhole,
  BellRing,
  Clock3,
  CircleHelp,
  ChevronRight,
  Globe2,
  Megaphone,
} from 'lucide-react';
import { supabase, getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '../lib/supabase';
import { COIN_PACKAGES } from '../lib/talentEcosystemConfig';
import {
  addPostComment,
  compressImageToDataUrl,
  deletePostComment,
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
  sendPeerDmMessage,
  sendTalentChatMessage,
  signupTalentViaBackend,
  toggleFollowCreator,
  toggleLikePost,
  toggleSavePost,
  updateTalentProfile,
  type TalentSocialSummary,
} from '../lib/talentSupabase';
import type {
  TalentChatMessage,
  TalentComment,
  TalentCreator,
  TalentPeerThread,
  TalentPost,
  TalentPublicProfile,
  TalentSound,
  TalentStudioStatus,
} from '../types';
import { ResilientImage } from './ResilientImage';
import { PWAInstallButton } from './PWAInstallButton';
import { TalentLiveHub } from './TalentLiveHub';
import { TalentCreatorStudio } from './TalentCreatorStudio';
import { TalentAdsManager } from './TalentAdsManager';

type AppTab = 'feed' | 'live' | 'creators' | 'post' | 'studio' | 'messages' | 'saved' | 'profile' | 'settings' | 'security' | 'notifications' | 'ads';
type AuthMode = 'login' | 'signup' | 'forgot';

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

function Avatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const cls =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-base'
      : size === 'xl'
      ? 'w-24 h-24 text-2xl'
      : 'w-10 h-10 text-sm';
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${cls} rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${cls} rounded-full bg-[#0A2240] text-[#FDE68A] font-semibold flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(name)}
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

export function TalentSocialApp({ onFeedUpdated }: { onFeedUpdated?: () => void }) {
  const nativeApp = Capacitor.isNativePlatform();
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [tab, setTab] = useState<AppTab>('feed');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');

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

  // App data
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

  // Feed filters & modals
  const [feedFilter, setFeedFilter] = useState<'all' | 'video' | 'photo'>('all');
  const [creatorSearch, setCreatorSearch] = useState('');
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [followModal, setFollowModal] = useState<{
    title: string;
    ids: string[];
  } | null>(null);
  const [activeVideoPost, setActiveVideoPost] = useState<TalentPost | null>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());

  // Comments drawer per post
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, TalentComment[]>>({});
  const [commentInput, setCommentInput] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  // Profile editor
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

  // Creator economy (Verification, Monetization, Coins, Sounds)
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
  const [modalCoinRef, setModalCoinRef] = useState('');
  const [modalCoinBusy, setModalCoinBusy] = useState(false);

  // Messaging (Peer DMs + GRSEI Team Support)
  const [msgTab, setMsgTab] = useState<'peers' | 'team'>('peers');
  const [peerThreads, setPeerThreads] = useState<TalentPeerThread[]>([]);
  const [activePeer, setActivePeer] = useState<{ id: string; name: string; avatarUrl?: string } | null>(null);
  const [peerDraft, setPeerDraft] = useState('');
  const [peerSending, setPeerSending] = useState(false);
  const [teamMessages, setTeamMessages] = useState<TalentChatMessage[]>([]);
  const [teamDraft, setTeamDraft] = useState('');
  const [teamSending, setTeamSending] = useState(false);
  const [showActivityPanel, setShowActivityPanel] = useState(false);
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
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const loadCommunityData = useCallback(
    async (activeSession: Session | null) => {
      const token = activeSession?.access_token;
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const [feedRes, dirList, socialData, studioData, soundsList] = await Promise.all([
          fetch('/api/talent/feed', { headers })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetchTalentCreatorsDirectory(token),
          fetchTalentSocialState(token),
          fetchTalentStudioStatus(token),
          fetchTalentSounds(),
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

        if (dirList.length > 0) {
          setCreators(dirList);
        } else if (Array.isArray(feedRes?.featuredCreators)) {
          setCreators(
            feedRes.featuredCreators.map((c: Record<string, unknown>) => ({
              id: String(c.id || ''),
              fullName: String(c.displayName || 'Creator'),
              category: String(c.category || 'Creator'),
              avatarUrl: typeof c.avatarUrl === 'string' ? c.avatarUrl : undefined,
              level: (String(c.level || 'Starter') as TalentPublicProfile['level']),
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
            coverUrl:
              typeof tp.coverUrl === 'string' && tp.coverUrl ? tp.coverUrl : undefined,
            authProvider: mine?.creator?.authProvider || 'email',
            status: mine?.creator?.status || 'pending',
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
    },
    []
  );

  useEffect(() => {
    if (!authReady) return;
    void loadCommunityData(session);
  }, [authReady, session, loadCommunityData]);

  // Load chats when on messages tab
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
    if (!session?.access_token || tab !== 'messages') return;
    void loadMessages();
    const timer = window.setInterval(() => {
      void loadMessages();
    }, 4500);
    return () => window.clearInterval(timer);
  }, [session?.access_token, tab, loadMessages]);

  useEffect(() => {
    if (tab === 'messages' && msgBottomRef.current) {
      msgBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [tab, msgTab, teamMessages.length, peerThreads, activePeer?.id]);

  const requireSignIn = useCallback((): boolean => {
    if (session?.access_token) return true;
    setAuthMode('login');
    setAuthMsg(null);
    setShowAuthModal(true);
    return false;
  }, [session?.access_token]);

  // Merge live social counts into posts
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

  const visibleFeedPosts = useMemo(() => {
    if (feedFilter === 'all') return enrichedPosts;
    if (feedFilter === 'photo') return enrichedPosts.filter((p) => p.mediaType === 'photo');
    return enrichedPosts.filter((p) => p.mediaType === 'video' || p.mediaType === 'youtube');
  }, [enrichedPosts, feedFilter]);

  const savedPosts = useMemo(
    () => enrichedPosts.filter((p) => p.savedByMe || social.savedPostIds.includes(p.id)),
    [enrichedPosts, social.savedPostIds]
  );

  const myDisplayName = myCreator?.stageName || myCreator?.fullName || 'Creator';

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    setAuthBusy(true);
    try {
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
          setAuthMsg({
            type: 'ok',
            text: 'Password reset link sent to your email.',
          });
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

      // Sign up
      if (!fullName.trim()) {
        setAuthMsg({ type: 'err', text: 'Enter your full name.' });
        return;
      }
      if (!phone.trim()) {
        setAuthMsg({ type: 'err', text: 'Enter your phone number.' });
        return;
      }
      if (password.length < 6) {
        setAuthMsg({ type: 'err', text: 'Password must be at least 6 characters.' });
        return;
      }
      if (password !== confirmPassword) {
        setAuthMsg({ type: 'err', text: 'Passwords do not match.' });
        return;
      }

      const res = await signupTalentViaBackend({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        password,
        category,
      });

      if (!res.ok) {
        setAuthMsg({ type: 'err', text: res.error || 'Could not create account.' });
        return;
      }

      const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (loginErr || !loginData.session) {
        setAuthMsg({
          type: 'ok',
          text: 'Application submitted. Please sign in; GRSEI approval is still required before you can publish.',
        });
        setAuthMode('login');
        return;
      }

      // Fire signup notification quietly in background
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
      setTab('profile');
      flash('ok', 'Your creator account is ready. You can start publishing now.');
      onFeedUpdated?.();
    } finally {
      setAuthBusy(false);
    }
  };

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
      flash('ok', res.saved ? 'Saved to your collection.' : 'Removed from saved.');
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
        // user canceled or unsupported, fall through to copy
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
      if (res.ok) {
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
        flash('ok', kind === 'avatar' ? 'Profile photo updated.' : 'Cover updated.');
      } else {
        flash('err', res.error || 'Could not upload image.');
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
    const res = await updateTalentProfile(session.access_token, {
      fullName: editFullName.trim(),
      stageName: editStageName.trim(),
      category: editCategory,
      bio: editBio.trim(),
    });
    if (res.ok && res.profile) {
      setMyCreator((prev) =>
        prev
          ? {
              ...prev,
              fullName: res.profile!.fullName,
              stageName: res.profile!.stageName || undefined,
              category: res.profile!.category,
              bio: res.profile!.bio || undefined,
            }
          : prev
      );
      setCreators((prev) =>
        prev.map((c) =>
          c.id === session.user.id
            ? {
                ...c,
                fullName: res.profile!.fullName,
                stageName: res.profile!.stageName || undefined,
                category: res.profile!.category,
                bio: res.profile!.bio || undefined,
              }
            : c
        )
      );
      setEditingProfile(false);
      flash('ok', 'Profile saved.');
    } else {
      flash('err', res.error || 'Could not save profile.');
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
        if (dur < 15 || dur > 60) {
          setPostErr(`Short videos must be 15 to 60 seconds (selected: ${Math.round(dur)}s).`);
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
    if (myCreator.status === 'rejected') {
      flash('err', 'Your creator account is restricted. Contact GRSEI support for help.');
      setTab('profile');
      return;
    }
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
            postMediaType === 'video'
              ? 'Select a 15–60s video file.'
              : 'Select a photo file.'
          );
          return;
        }
        const uploadRes = await fetch('/api/talent/upload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': postFile.type || 'application/octet-stream',
            'X-File-Name': postFile.name,
          },
          body: postFile,
        }).catch(() => null);
        if (!uploadRes) {
          setPostErr('Secure upload service is unavailable. Please try again later.');
          return;
        }
        const upData = (await uploadRes.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
        };
        if (!uploadRes.ok || !upData.url) {
          setPostErr(upData.error || 'Secure upload failed. Please try again.');
          return;
        }
        mediaUrl = upData.url;
      }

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
      }).catch(() => null);
      if (!res) {
        setPostErr('Secure publishing service is unavailable. Please try again later.');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        post?: TalentPost;
        error?: string;
      };
      if (!res.ok || !data.post) {
        setPostErr(data.error || 'Could not publish post.');
        return;
      }
      setPosts((prev) => [data.post!, ...prev]);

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
      setTab('feed');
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
      reference: modalCoinRef.trim(),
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

  const handleDeletePost = async (postId: string) => {
    if (!session) return;
    try {
      const res = await fetch(`/api/talent/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) {
        flash('err', 'Secure service could not delete this post. No changes were made.');
        return;
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      flash('ok', 'Post deleted.');
      onFeedUpdated?.();
    } catch {
      flash('err', 'Secure delete service is unavailable. Please try again later.');
    }
  };

  const openCreatorProfile = (id: string) => {
    setViewingProfileId(id);
    setTab('profile');
  };

  const openPeerChat = (target: { id: string; name: string; avatarUrl?: string }) => {
    if (!requireSignIn() || !session || target.id === session.user.id) return;
    setActivePeer(target);
    setMsgTab('peers');
    setTab('messages');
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

  const filteredCreators = useMemo(() => {
    const q = creatorSearch.trim().toLowerCase();
    if (!q) return creators;
    return creators.filter(
      (c) =>
        (c.stageName || c.fullName).toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.bio || '').toLowerCase().includes(q)
    );
  }, [creators, creatorSearch]);

  // Active profile object (own or another creator)
  const targetProfileId = viewingProfileId || myCreator?.id || null;
  const isOwnProfile = Boolean(myCreator && targetProfileId === myCreator.id);
  const viewedProfile: TalentPublicProfile | null = useMemo(() => {
    if (!targetProfileId) return null;
    if (isOwnProfile && myCreator) {
      const fIds = social.followersMap[myCreator.id] || [];
      const fgIds = social.followingMap[myCreator.id] || [];
      return {
        id: myCreator.id,
        fullName: myCreator.fullName,
        stageName: myCreator.stageName,
        category: myCreator.category,
        bio: myCreator.bio,
        avatarUrl: myCreator.avatarUrl,
        coverUrl: myCreator.coverUrl,
        level: myCreator.level,
        followersCount: fIds.length,
        followingCount: fgIds.length,
        postsCount: enrichedPosts.filter((p) => p.creatorId === myCreator.id).length,
      };
    }
    const found = creators.find((c) => c.id === targetProfileId);
    if (!found) return null;
    const fIds = social.followersMap[found.id] || [];
    const fgIds = social.followingMap[found.id] || [];
    return {
      ...found,
      followersCount: fIds.length,
      followingCount: fgIds.length,
      postsCount: enrichedPosts.filter((p) => p.creatorId === found.id).length,
      isFollowing: Boolean(myCreator && fIds.includes(myCreator.id)),
    };
  }, [targetProfileId, isOwnProfile, myCreator, creators, social.followersMap, social.followingMap, enrichedPosts]);

  const profilePosts = useMemo(
    () =>
      targetProfileId
        ? enrichedPosts.filter((p) => p.creatorId === targetProfileId)
        : [],
    [enrichedPosts, targetProfileId]
  );

  const activePeerThread = useMemo(
    () =>
      activePeer
        ? peerThreads.find((t) => t.otherId === activePeer.id) || null
        : null,
    [peerThreads, activePeer]
  );

  const renderPostCard = (post: TalentPost) => {
    const isYoutube = post.mediaType === 'youtube';
    const isVideo = post.mediaType === 'video';
    const thumb = isYoutube ? getYouTubeThumbnailUrl(post.youtubeUrl) : post.mediaUrl;
    const isOwner = Boolean(myCreator && post.creatorId === myCreator.id);
    const commentsOpen = openCommentsPostId === post.id;
    const comments = commentsByPost[post.id] || [];

    return (
      <article
        key={post.id}
        id={`post-${post.id}`}
        className={nativeApp ? "tu-native-post relative bg-black overflow-hidden" : "bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"}
      >
        <div className={nativeApp ? "tu-native-author px-4 py-3 flex items-center justify-between gap-3" : "px-4 py-3 flex items-center justify-between gap-3"}>
          <button
            type="button"
            onClick={() => openCreatorProfile(post.creatorId)}
            className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
          >
            <Avatar src={post.creatorAvatarUrl} name={post.creatorName} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0A2240] truncate hover:underline inline-flex items-center gap-1 max-w-full">
                <span className="truncate">{post.creatorName}</span>
                {studio.verifiedCreatorIds.includes(post.creatorId) && (
                  <BadgeCheck
                    className="w-4 h-4 text-[#0072CE] shrink-0"
                    aria-label="Verified Creator"
                  />
                )}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {post.creatorCategory} · {formatShortDate(post.createdAt)}
              </p>
            </div>
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={() => void handleDeletePost(post.id)}
              className="p-2 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
              aria-label="Delete post"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className={nativeApp ? "tu-native-media bg-black relative" : "bg-slate-950 relative"}>
          {isVideo ? (
            <video
              src={post.mediaUrl}
              controls
              playsInline
              preload="metadata"
              onPlay={() => void handleRecordView(post.id)}
              className={nativeApp ? "tu-native-video w-full h-full object-cover bg-black" : "w-full max-h-[520px] object-contain bg-black"}
            />
          ) : isYoutube ? (
            <button
              type="button"
              onClick={() => {
                setActiveVideoPost(post);
                void handleRecordView(post.id);
              }}
              className="w-full aspect-video relative group cursor-pointer block"
            >
              <ResilientImage
                src={thumb}
                alt={post.title}
                className="w-full h-full object-cover"
                fallbackTitle={post.title}
              />
              <span className="absolute inset-0 bg-black/25 group-hover:bg-black/35 flex items-center justify-center transition-colors">
                <span className="w-14 h-14 rounded-full bg-[#0A2240]/90 text-white flex items-center justify-center shadow-lg">
                  <Play className="w-6 h-6 ml-0.5" />
                </span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveVideoPost(post);
                void handleRecordView(post.id);
              }}
              className={nativeApp ? "tu-native-image w-full h-full overflow-hidden block cursor-pointer" : "w-full max-h-[520px] overflow-hidden block cursor-pointer"}
            >
              <ResilientImage
                src={post.mediaUrl}
                alt={post.title}
                className={nativeApp ? "w-full h-full object-cover" : "w-full max-h-[520px] object-cover"}
                fallbackTitle={post.title}
              />
            </button>
          )}
        </div>

        <div className={nativeApp ? "tu-native-details p-4 space-y-3" : "p-4 space-y-3"}>
          {/* Action bar */}
          <div className={nativeApp ? "tu-native-actions flex items-center justify-between gap-2" : "flex items-center justify-between gap-2"}>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => void handleToggleLike(post.id)}
                className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                  post.likedByMe ? 'text-rose-600' : 'text-slate-600 hover:text-rose-600'
                }`}
              >
                <Heart
                  className={`w-5 h-5 ${post.likedByMe ? 'fill-rose-600' : ''}`}
                />
                <span>{post.likesCount || 0}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleToggleComments(post.id)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0A2240] cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{post.commentsCount || 0}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShare(post)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0A2240] cursor-pointer"
                aria-label="Share"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Eye className="w-4 h-4" />
                <span>{post.viewsCount || 0}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleToggleSave(post.id)}
                className={`p-1 transition-colors cursor-pointer ${
                  post.savedByMe ? 'text-[#0A2240]' : 'text-slate-500 hover:text-[#0A2240]'
                }`}
                aria-label="Save post"
              >
                <Bookmark
                  className={`w-5 h-5 ${post.savedByMe ? 'fill-[#0A2240]' : ''}`}
                />
              </button>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-base text-[#0A2240]">{post.title}</h3>
            {post.caption && (
              <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap leading-relaxed">
                {post.caption}
              </p>
            )}
          </div>

          {/* Comments Drawer */}
          {commentsOpen && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="max-h-56 overflow-y-auto space-y-2.5">
                {comments.length === 0 ? (
                  <p className="text-xs text-slate-400">No comments yet.</p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="flex items-start gap-2.5">
                      <Avatar src={c.creatorAvatarUrl} name={c.creatorName} size="sm" />
                      <div className="flex-1 bg-slate-50 rounded-xl px-3 py-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openCreatorProfile(c.creatorId)}
                            className="font-semibold text-[#0A2240] hover:underline cursor-pointer"
                          >
                            {c.creatorName}
                          </button>
                          <div className="flex items-center gap-2 text-slate-400">
                            <span>{formatShortDate(c.createdAt)}</span>
                            {myCreator && c.creatorId === myCreator.id && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteComment(post.id, c.id)}
                                className="hover:text-red-600 cursor-pointer"
                                aria-label="Delete comment"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-slate-700 mt-0.5 break-words">{c.text}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddComment(post.id);
                    }
                  }}
                  maxLength={600}
                  placeholder={session ? 'Write a comment...' : 'Sign in to comment...'}
                  className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:border-[#0A2240] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={commentBusy}
                  onClick={() => void handleAddComment(post.id)}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Post
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <section id="creator-portal" className={nativeApp ? "tu-native-app scroll-mt-0 bg-black text-white" : "scroll-mt-24 py-10 sm:py-14 bg-[#F4F6F9]"}>
      <div className={nativeApp ? "tu-native-app-inner mx-auto space-y-0" : "max-w-5xl mx-auto px-4 sm:px-6 space-y-6"}>
        {/* Toast */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg ${
              toast.type === 'ok' ? 'bg-[#0A2240] text-white' : 'bg-red-600 text-white'
            }`}
          >
            {toast.text}
          </div>
        )}

        {nativeApp && (
          <div className="tu-native-quickbar" role="toolbar" aria-label="Live and activity">
            <button type="button" className={tab === 'live' ? 'tu-quick-action is-live active' : 'tu-quick-action is-live'} onClick={() => setTab('live')}>
              <Radio className="w-4 h-4" /><span>LIVE</span><i />
            </button>
            <div className="tu-quickbar-brand">Talent <span>Unbound</span></div>
            <div className="tu-quickbar-actions">
              <button type="button" className="tu-icon-action" aria-label="Advertise with Talent Unbound" onClick={() => { setShowActivityPanel(false); setTab('ads'); }}><Megaphone className="w-5 h-5" /></button>
              <button type="button" className={tab === 'messages' ? 'tu-icon-action active' : 'tu-icon-action'} aria-label="Messages and chats" onClick={() => { if (!requireSignIn()) return; setTab('messages'); }}>
                <MessageCircle className="w-5 h-5" />
                {peerThreads.length > 0 && <span className="tu-action-dot" />}
              </button>
              <button type="button" className={tab === 'settings' ? 'tu-icon-action active' : 'tu-icon-action'} aria-label="Settings" onClick={() => { if (!requireSignIn()) return; setShowActivityPanel(false); setTab('settings'); }}><Settings className="w-5 h-5" /></button>
              <button type="button" className={showActivityPanel ? 'tu-icon-action active' : 'tu-icon-action'} aria-label="Activity and notifications" onClick={() => { if (!requireSignIn()) return; setShowActivityPanel(false); setTab('notifications'); }}>
                <Bell className="w-5 h-5" />
                {(peerThreads.length + teamMessages.length) > 0 && <span className="tu-action-dot" />}
              </button>
            </div>
            {showActivityPanel && (
              <div className="tu-activity-panel">
                <div className="flex items-center justify-between gap-3">
                  <strong>Activity & updates</strong>
                  <button type="button" aria-label="Close activity" onClick={() => setShowActivityPanel(false)}><X className="w-4 h-4" /></button>
                </div>
                <button type="button" className="tu-activity-link" onClick={() => { setShowActivityPanel(false); if (requireSignIn()) setTab('messages'); }}>
                  <MessageCircle className="w-4 h-4" />
                  <span><b>Messages & chats</b><small>{peerThreads.length} conversations available</small></span>
                </button>
                <button type="button" className="tu-activity-link" onClick={() => { setShowActivityPanel(false); setTab('live'); }}>
                  <Radio className="w-4 h-4" />
                  <span><b>LIVE</b><small>Explore live sessions</small></span>
                </button>
                <p className="tu-activity-note">New account, creator and platform notifications will appear here when the notifications service is connected.</p>
              </div>
            )}
          </div>
        )}
        {/* Top Bar */}
        <div className={nativeApp ? "tu-native-topbar bg-black text-white flex items-center justify-between gap-2" : "bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3"}>
          <div className="flex items-center gap-2.5">
            <img
              src="/talent-unbound-icon.png"
              alt="Talent Unbound"
              className="w-9 h-9 rounded-xl shadow-xs shrink-0 hidden sm:block"
            />
            <nav className={nativeApp ? "tu-native-nav flex items-center justify-around gap-1" : "flex flex-wrap items-center gap-1"}>
              {(
                [
                  { id: 'feed', label: 'Home', icon: Home },
                  { id: 'creators', label: 'Discover', icon: Search },
                  { id: 'post', label: 'Create', icon: PlusSquare },
                  { id: 'studio', label: 'Studio', icon: Crown },
                  { id: 'saved', label: 'Saved', icon: Bookmark },
                  { id: 'profile', label: 'Profile', icon: User },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (
                        (item.id === 'post' ||
                          item.id === 'studio' ||
                          item.id === 'saved' ||
                          item.id === 'profile') &&
                        !session
                      ) {
                        requireSignIn();
                        return;
                      }
                      if (item.id === 'profile') setViewingProfileId(myCreator?.id || null);
                      setTab(item.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0A2240] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0A2240]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setTab('ads')} className="rounded-xl border border-fuchsia-300/30 bg-fuchsia-500/10 px-3 py-2 text-xs font-bold text-fuchsia-700 hover:bg-fuchsia-500/15">Advertise</button>
            <div className="hidden md:flex">
              <PWAInstallButton variant="compact" />
            </div>
            {session && myCreator ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setViewingProfileId(myCreator.id);
                    setTab('profile');
                  }}
                  className="flex items-center gap-2 pr-1 cursor-pointer"
                >
                  <Avatar src={myCreator.avatarUrl} name={myDisplayName} size="sm" />
                  <span className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-[#0A2240] max-w-[130px] truncate">
                    <span className="truncate">{myDisplayName}</span>
                    {studio.verifiedBadge && (
                      <BadgeCheck className="w-4 h-4 text-[#0072CE] shrink-0" />
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setTab('feed');
                    setViewingProfileId(null);
                  }}
                  className="p-2 text-slate-500 hover:text-red-600 rounded-lg cursor-pointer"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthMsg(null);
                    setShowAuthModal(true);
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A2240] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthMsg(null);
                    setShowAuthModal(true);
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl cursor-pointer"
                >
                  Join
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SECURITY SCREEN — visual destination matching the approved reference; backend controls remain accurately labelled. */}
        {tab === 'security' && (
          <div className="tu-settings-page">
            <div className="flex items-center gap-3 px-1 py-4">
              <button type="button" onClick={() => setTab('settings')} className="tu-settings-back" aria-label="Back to settings">‹</button>
              <div><h1 className="text-2xl font-extrabold">Security</h1><p className="text-sm opacity-65">Protect your Talent Unbound account.</p></div>
            </div>
            <section className="tu-settings-group">
              <h2>PASSWORD</h2>
              <button type="button" className="tu-settings-row" onClick={() => { setAuthMode('forgot'); setAuthMsg(null); setShowAuthModal(true); }}>
                <LockKeyhole className="tu-settings-icon" /><span><b>Password</b><small>Request a secure password reset link by email</small></span><span className="tu-settings-status">Change</span>
              </button>
            </section>
            <section className="tu-settings-group">
              <h2>ACCOUNT PROTECTION</h2>
              <div className="tu-settings-row tu-settings-static"><ShieldCheck className="tu-settings-icon" /><span><b>Two-step verification</b><small>Additional sign-in verification</small></span><span className="tu-settings-status">Coming soon</span></div>
              <div className="tu-settings-row tu-settings-static"><Eye className="tu-settings-icon" /><span><b>Login activity</b><small>Recent account access history</small></span><span className="tu-settings-status">Coming soon</span></div>
              <div className="tu-settings-row tu-settings-static"><LockKeyhole className="tu-settings-icon" /><span><b>Device management</b><small>Manage signed-in devices</small></span><span className="tu-settings-status">Coming soon</span></div>
            </section>
            <section className="tu-settings-group">
              <h2>SESSIONS</h2>
              <button type="button" className="tu-settings-row" onClick={async () => { const { error } = await supabase.auth.signOut({ scope: 'global' }); if (error) flash('err', error.message); else { setTab('feed'); setViewingProfileId(null); flash('ok', 'Signed out from all active sessions.'); } }}>
                <LogOut className="tu-settings-icon" /><span><b>Log out of all devices</b><small>End active sessions for this account</small></span><ChevronRight />
              </button>
            </section>
            <div className="tu-settings-security-card p-4 text-sm text-violet-100">Your account is protected by your sign-in credentials. Two-step verification and device history are not active yet.</div>
          </div>
        )}

        {/* NOTIFICATIONS SCREEN — activity information only; push delivery is not represented as enabled. */}
        {tab === 'notifications' && (
          <div className="tu-settings-page">
            <div className="flex items-center gap-3 px-1 py-4">
              <button type="button" onClick={() => setTab('settings')} className="tu-settings-back" aria-label="Back to settings">‹</button>
              <div><h1 className="text-2xl font-extrabold">Notifications</h1><p className="text-sm opacity-65">Your activity and account updates.</p></div>
            </div>
            <section className="tu-settings-group">
              <h2>ACTIVITY</h2>
              <div className="tu-settings-row tu-settings-static"><Heart className="tu-settings-icon" /><span><b>Likes</b><small>When someone likes your content</small></span><span className="tu-settings-status">Coming soon</span></div>
              <div className="tu-settings-row tu-settings-static"><MessageCircle className="tu-settings-icon" /><span><b>Comments</b><small>Comments on your posts</small></span><span className="tu-settings-status">Coming soon</span></div>
              <div className="tu-settings-row tu-settings-static"><Users className="tu-settings-icon" /><span><b>New followers</b><small>When someone follows your profile</small></span><span className="tu-settings-status">Coming soon</span></div>
              <div className="tu-settings-row tu-settings-static"><MessageCircle className="tu-settings-icon" /><span><b>Messages</b><small>New creator and support messages</small></span><span className="tu-settings-status">Open Chats</span></div>
              <div className="tu-settings-row tu-settings-static"><Radio className="tu-settings-icon" /><span><b>LIVE</b><small>Live sessions and creator activity</small></span><span className="tu-settings-status">Coming soon</span></div>
            </section>
            <section className="tu-settings-group">
              <h2>SYSTEM UPDATES</h2>
              <div className="tu-settings-row tu-settings-static"><BellRing className="tu-settings-icon" /><span><b>Platform updates</b><small>Important Talent Unbound announcements</small></span><span className="tu-settings-status">Coming soon</span></div>
              <div className="tu-settings-row tu-settings-static"><Megaphone className="tu-settings-icon" /><span><b>Promotions</b><small>Creator opportunities and promotions</small></span><span className="tu-settings-status">Coming soon</span></div>
            </section>
            <button type="button" className="tu-settings-logout" onClick={() => { if (requireSignIn()) setTab('messages'); }}>Open Chats</button>
            <p className="text-center text-[11px] opacity-50 py-4">Push notifications are not enabled in this release.</p>
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && (
          <div className={nativeApp ? "tu-settings-page" : "max-w-3xl mx-auto space-y-5"}>
            <div className="flex items-center gap-3 px-1 py-4">
              <button type="button" onClick={() => setTab('profile')} className="tu-settings-back" aria-label="Back to profile">‹</button>
              <div className="min-w-0">
                <h1 className="text-2xl font-extrabold tracking-tight">Settings & privacy</h1>
                <p className="text-sm opacity-65">Manage your Talent Unbound account and experience.</p>
              </div>
            </div>

            <div className="tu-settings-account">
              <Avatar src={myCreator?.avatarUrl} name={myDisplayName} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="font-bold truncate">{myDisplayName}</p>
                <p className="text-xs opacity-65 truncate">{session?.user?.email || 'Signed-in account'}</p>
                <p className="text-[11px] opacity-50 mt-1">Talent Unbound account</p>
              </div>
              <button type="button" className="tu-settings-small" onClick={() => { setViewingProfileId(myCreator?.id || null); setTab('profile'); }}>View profile</button>
            </div>

            <section className="tu-settings-group">
              <h2>ACCOUNT</h2>
              <button type="button" className="tu-settings-row" onClick={() => { setViewingProfileId(myCreator?.id || null); setTab('profile'); setEditingProfile(true); }}>
                <User className="tu-settings-icon" /><span><b>Account information</b><small>Profile name, creator identity and personal details</small></span><ChevronRight />
              </button>
              <button type="button" className="tu-settings-row" onClick={() => { setAuthMode('forgot'); setAuthMsg(null); setShowAuthModal(true); }}>
                <LockKeyhole className="tu-settings-icon" /><span><b>Password and sign-in</b><small>Request a secure password reset link by email</small></span><ChevronRight />
              </button>
              <div className="tu-settings-row tu-settings-static">
                <Globe2 className="tu-settings-icon" /><span><b>Account email</b><small>{session?.user?.email || 'Not available'}</small></span>
              </div>
            </section>

            <section className="tu-settings-group">
              <h2>SECURITY</h2>
              <button type="button" className="tu-settings-row" onClick={() => setTab('security')}>
                <ShieldCheck className="tu-settings-icon" /><span><b>Security checkup</b><small>Reset your password if you suspect account access is unsafe</small></span><ChevronRight />
              </button>
              <button type="button" className="tu-settings-row" onClick={async () => { const { error } = await supabase.auth.signOut({ scope: 'global' }); if (error) flash('err', error.message); else { setTab('feed'); setViewingProfileId(null); setShowActivityPanel(false); flash('ok', 'Signed out from all active sessions.'); } }}>
                <LogOut className="tu-settings-icon" /><span><b>Log out of all devices</b><small>End active Talent Unbound sessions for this account</small></span><ChevronRight />
              </button>
              <p className="tu-settings-footnote">For stronger protection, use a unique password and keep access to your email account secure. Device/session history and two-step verification will appear here when the security backend is enabled.</p>
            </section>

            <section className="tu-settings-group">
              <h2>PRIVACY</h2>
              <div className="tu-settings-row tu-settings-static">
                <Eye className="tu-settings-icon" /><span><b>Private account</b><small>Private-account approval controls are not connected yet.</small></span><span className="tu-settings-status">Coming soon</span>
              </div>
              <div className="tu-settings-row tu-settings-static">
                <Users className="tu-settings-icon" /><span><b>Interactions and comments</b><small>Comment, mention and message permissions need server-side privacy controls.</small></span><span className="tu-settings-status">Coming soon</span>
              </div>
              <div className="tu-settings-row tu-settings-static">
                <ShieldCheck className="tu-settings-icon" /><span><b>Blocked accounts</b><small>Block and report management is not connected yet.</small></span><span className="tu-settings-status">Coming soon</span>
              </div>
            </section>

            <section className="tu-settings-group">
              <h2>PREFERENCES</h2>
              <button type="button" className="tu-settings-row" onClick={() => setTab('notifications')}>
                <BellRing className="tu-settings-icon" /><span><b>Notifications</b><small>Push, email and activity notification preferences</small></span><ChevronRight />
              </button>
              <div className="tu-settings-row tu-settings-static">
                <Clock3 className="tu-settings-icon" /><span><b>Screen time</b><small>Daily usage reminders and wellbeing tools</small></span><span className="tu-settings-status">Coming soon</span>
              </div>
            </section>

            <section className="tu-settings-group">
              <h2>BUSINESS & PARTNERSHIPS</h2>
              <button type="button" className="tu-settings-row" onClick={() => setTab('ads')}>
                <Globe2 className="tu-settings-icon" /><span><b>Advertise with Talent Unbound</b><small>Reach global audiences through sponsored videos and creator partnerships</small></span><ChevronRight />
              </button>
            </section>

            <section className="tu-settings-group">
              <h2>SUPPORT & ABOUT</h2>
              <div className="tu-settings-row tu-settings-static">
                <CircleHelp className="tu-settings-icon" /><span><b>Help centre</b><small>Guides, safety information and contact support</small></span>
              </div>
              <div className="tu-settings-row tu-settings-static">
                <Globe2 className="tu-settings-icon" /><span><b>About Talent Unbound</b><small>Talent Has No Borders · A GRSEI platform</small></span>
              </div>
            </section>

            <button type="button" className="tu-settings-logout" onClick={async () => { const { error } = await supabase.auth.signOut({ scope: 'global' }); if (error) flash('err', error.message); else { setTab('feed'); setViewingProfileId(null); setShowActivityPanel(false); flash('ok', 'You have been logged out.'); } }}>
              <LogOut className="w-4 h-4" /> Log out
            </button>
            <p className="text-center text-[11px] opacity-45 pb-8">Talent Unbound · Owned by GRSEI · v1.0</p>
          </div>
        )}

        {/* TALENT UNBOUND ADS / ADVERTISER INQUIRIES */}
        {tab === 'ads' && <TalentAdsManager onBack={() => setTab('feed')} />}

        {/* FEED TAB */}
        {tab === 'feed' && (
          <div className={nativeApp ? "tu-native-feed-wrap" : "space-y-5"}>
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1">
                {(['all', 'video', 'photo'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFeedFilter(f)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize cursor-pointer ${
                      feedFilter === f
                        ? 'bg-[#0A2240] text-white'
                        : 'text-slate-600 hover:text-[#0A2240]'
                    }`}
                  >
                    {f === 'all' ? 'All' : f === 'video' ? 'Shorts' : 'Photos'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (requireSignIn()) setTab('post');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl cursor-pointer"
              >
                <PlusSquare className="w-4 h-4" />
                <span>New Post</span>
              </button>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((n) => (
                  <div key={n} className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : visibleFeedPosts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
                <Film className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-sm text-slate-600">No posts yet. Be the first to share a short or photo.</p>
                <button
                  type="button"
                  onClick={() => {
                    if (requireSignIn()) setTab('post');
                  }}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0A2240] rounded-xl cursor-pointer"
                >
                  Create Post
                </button>
              </div>
            ) : (
              <div className={nativeApp ? "tu-native-feed mx-auto" : "max-w-2xl mx-auto space-y-6"}>
                {visibleFeedPosts.map(renderPostCard)}
              </div>
            )}
          </div>
        )}

        {/* LIVE TAB */}
        {tab === 'live' && (
          <TalentLiveHub
            accessToken={session?.access_token}
            myCreatorId={myCreator?.id}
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
        )}

        {/* CREATOR STUDIO TAB */}
        {tab === 'studio' && session && (
          <TalentCreatorStudio
            accessToken={session.access_token}
            myDisplayName={myDisplayName}
            studio={studio}
            sounds={sounds}
            onRefreshStudio={refreshStudioOnly}
            onRefreshSounds={refreshSoundsOnly}
            onUseSoundInPost={(s) => {
              setPostSoundId(s.id);
              setPostMediaType('video');
              setTab('post');
              flash('ok', `Selected sound: ${s.title}`);
            }}
            onOpenCoinsModal={() => setShowCoinsModal(true)}
            onFlash={flash}
          />
        )}

        {/* CREATORS DIRECTORY TAB */}
        {tab === 'creators' && (
          <div className="space-y-5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={creatorSearch}
                onChange={(e) => setCreatorSearch(e.target.value)}
                placeholder="Search creators..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#0A2240] focus:outline-none"
              />
            </div>

            {filteredCreators.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                No creators found.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCreators.map((c) => {
                  const display = c.stageName || c.fullName;
                  const isMe = Boolean(myCreator && c.id === myCreator.id);
                  const fIds = social.followersMap[c.id] || [];
                  const fgIds = social.followingMap[c.id] || [];
                  const isFollowing = Boolean(myCreator && fIds.includes(myCreator.id));
                  return (
                    <div
                      key={c.id}
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col"
                    >
                      <div className="h-20 bg-gradient-to-r from-[#0A2240] via-[#12335D] to-[#15803D] relative overflow-hidden">
                        {c.coverUrl && (
                          <img
                            src={c.coverUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="px-4 pb-4 flex-1 flex flex-col">
                        <div className="-mt-7 mb-2 flex items-end justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openCreatorProfile(c.id)}
                            className="rounded-full ring-2 ring-white cursor-pointer"
                          >
                            <Avatar src={c.avatarUrl} name={display} size="lg" />
                          </button>
                          {!isMe && (
                            <button
                              type="button"
                              onClick={() => void handleToggleFollow(c.id)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                                isFollowing
                                  ? 'bg-slate-100 text-[#0A2240]'
                                  : 'bg-[#0A2240] text-white hover:bg-[#12335D]'
                              }`}
                            >
                              {isFollowing ? (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Following</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-3.5 h-3.5" />
                                  <span>Follow</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openCreatorProfile(c.id)}
                          className="text-left cursor-pointer"
                        >
                          <p className="font-semibold text-[#0A2240] truncate hover:underline inline-flex items-center gap-1 max-w-full">
                            <span className="truncate">{display}</span>
                            {studio.verifiedCreatorIds.includes(c.id) && (
                              <BadgeCheck className="w-4 h-4 text-[#0072CE] shrink-0" />
                            )}
                          </p>
                          <p className="text-xs text-[#0072CE] font-medium">{c.category}</p>
                        </button>
                        {c.bio && (
                          <p className="text-xs text-slate-600 mt-2 line-clamp-2">{c.bio}</p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                          <span>
                            <strong className="text-[#0A2240]">{fIds.length}</strong> followers
                          </span>
                          <span>
                            <strong className="text-[#0A2240]">{fgIds.length}</strong> following
                          </span>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openCreatorProfile(c.id)}
                            className="flex-1 py-1.5 text-xs font-semibold text-[#0A2240] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                          >
                            Profile
                          </button>
                          {!isMe && (
                            <button
                              type="button"
                              onClick={() =>
                                openPeerChat({
                                  id: c.id,
                                  name: display,
                                  avatarUrl: c.avatarUrl,
                                })
                              }
                              className="flex-1 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                            >
                              Message
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* POST COMPOSER TAB */}
        {tab === 'post' && session && (
          <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">New Post</h2>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'video', label: 'Short (15–60s)', icon: Film },
                  { id: 'photo', label: 'Photo', icon: ImageIcon },
                  { id: 'youtube', label: 'YouTube', icon: Youtube },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setPostMediaType(m.id);
                      setPostFile(null);
                      setPostFileDuration(null);
                      setPostErr('');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl border cursor-pointer ${
                      postMediaType === m.id
                        ? 'bg-[#0A2240] text-white border-[#0A2240]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handlePublishPost} className="space-y-4">
              <input
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                maxLength={140}
                placeholder="Title"
                className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
              />
              <textarea
                value={postCaption}
                onChange={(e) => setPostCaption(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Caption..."
                className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none resize-none"
              />

              {postMediaType === 'youtube' ? (
                <input
                  type="url"
                  value={postYoutubeUrl}
                  onChange={(e) => setPostYoutubeUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                />
              ) : (
                <label className="block border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-[#0A2240] transition-colors">
                  <input
                    type="file"
                    accept={postMediaType === 'video' ? 'video/*' : 'image/*'}
                    onChange={(e) => void handlePostFileChange(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  {postFile ? (
                    <div className="space-y-1 text-sm text-[#0A2240] font-semibold">
                      <Check className="w-5 h-5 mx-auto text-[#15803D]" />
                      <p className="truncate">{postFile.name}</p>
                      {postFileDuration !== null && (
                        <p className="text-xs text-[#15803D]">{postFileDuration}s</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600">
                      {postMediaType === 'video'
                        ? 'Choose a short video (15s – 60s)'
                        : 'Choose a photo'}
                    </p>
                  )}
                </label>
              )}

              {/* Work With Artists Sound Picker */}
              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2240]">
                  <Music2 className="w-3.5 h-3.5 text-[#0072CE]" />
                  <span>Use Sound (Work With Artists)</span>
                </label>
                <select
                  value={postSoundId}
                  onChange={(e) => setPostSoundId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2240] focus:outline-none"
                >
                  <option value="">Original audio (no library sound)</option>
                  {sounds.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} — {s.artistName} ({s.durationSeconds}s)
                    </option>
                  ))}
                </select>
              </div>

              {postErr && <p className="text-sm text-red-600">{postErr}</p>}

              <button
                type="submit"
                disabled={postBusy}
                className="w-full py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-xl cursor-pointer"
              >
                {postBusy ? 'Publishing...' : 'Publish'}
              </button>
            </form>
          </div>
        )}

        {/* MESSAGES TAB */}
        {tab === 'messages' && session && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="flex border-b border-slate-200">
              <button
                type="button"
                onClick={() => setMsgTab('peers')}
                className={`flex-1 py-3 text-sm font-semibold cursor-pointer ${
                  msgTab === 'peers'
                    ? 'bg-[#0A2240] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Members
              </button>
              <button
                type="button"
                onClick={() => setMsgTab('team')}
                className={`flex-1 py-3 text-sm font-semibold cursor-pointer ${
                  msgTab === 'team'
                    ? 'bg-[#0A2240] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                GRSEI Team
              </button>
            </div>

            {msgTab === 'peers' ? (
              <div className="grid grid-cols-1 md:grid-cols-12 min-h-[440px]">
                <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-100 max-h-[440px] overflow-y-auto">
                  {peerThreads.map((t) => (
                    <button
                      key={t.threadKey}
                      type="button"
                      onClick={() =>
                        setActivePeer({
                          id: t.otherId,
                          name: t.otherName,
                          avatarUrl: t.otherAvatarUrl,
                        })
                      }
                      className={`w-full text-left p-3.5 flex items-center gap-3 cursor-pointer ${
                        activePeer?.id === t.otherId ? 'bg-[#0A2240]/5' : 'hover:bg-slate-50'
                      }`}
                    >
                      <Avatar src={t.otherAvatarUrl} name={t.otherName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0A2240] truncate">
                          {t.otherName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{t.lastMessage}</p>
                      </div>
                    </button>
                  ))}
                  {creators
                    .filter(
                      (c) =>
                        c.id !== session.user.id &&
                        !peerThreads.some((t) => t.otherId === c.id)
                    )
                    .map((c) => {
                      const d = c.stageName || c.fullName;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setActivePeer({ id: c.id, name: d, avatarUrl: c.avatarUrl })
                          }
                          className={`w-full text-left p-3.5 flex items-center gap-3 cursor-pointer ${
                            activePeer?.id === c.id ? 'bg-[#0A2240]/5' : 'hover:bg-slate-50'
                          }`}
                        >
                          <Avatar src={c.avatarUrl} name={d} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#0A2240] truncate">{d}</p>
                            <p className="text-xs text-slate-400 truncate">{c.category}</p>
                          </div>
                        </button>
                      );
                    })}
                </div>

                <div className="md:col-span-8 flex flex-col">
                  {!activePeer ? (
                    <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
                      Select a creator to start chatting.
                    </div>
                  ) : (
                    <>
                      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
                        <Avatar src={activePeer.avatarUrl} name={activePeer.name} size="sm" />
                        <button
                          type="button"
                          onClick={() => openCreatorProfile(activePeer.id)}
                          className="text-sm font-semibold text-[#0A2240] hover:underline cursor-pointer"
                        >
                          {activePeer.name}
                        </button>
                      </div>
                      <div className="flex-1 max-h-[340px] overflow-y-auto p-4 bg-[#F8FAFC] space-y-2.5">
                        {(activePeerThread?.messages || []).map((m) => {
                          const mine = m.senderId === session.user.id;
                          return (
                            <div
                              key={m.id}
                              className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                                  mine
                                    ? 'bg-[#0A2240] text-white rounded-br-sm'
                                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                                }`}
                              >
                                <p className="whitespace-pre-wrap break-words">{m.message}</p>
                                <p
                                  className={`text-[10px] mt-1 ${
                                    mine ? 'text-slate-300' : 'text-slate-400'
                                  }`}
                                >
                                  {formatShortDate(m.createdAt)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                        <div ref={msgBottomRef} />
                      </div>
                      <form
                        onSubmit={handleSendPeerDm}
                        className="p-3 border-t border-slate-200 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={peerDraft}
                          onChange={(e) => setPeerDraft(e.target.value)}
                          maxLength={1200}
                          placeholder={`Message ${activePeer.name}...`}
                          className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={peerSending || !peerDraft.trim()}
                          className="p-2.5 bg-[#15803D] text-white rounded-xl hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                          aria-label="Send message"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col min-h-[420px]">
                <div className="flex-1 max-h-[340px] overflow-y-auto p-4 bg-[#F8FAFC] space-y-2.5">
                  {teamMessages.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 py-8">
                      Send a message to the GRSEI team.
                    </p>
                  ) : (
                    teamMessages.map((m) => {
                      const mine = m.senderRole === 'creator';
                      return (
                        <div
                          key={m.id}
                          className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                              mine
                                ? 'bg-[#0A2240] text-white rounded-br-sm'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                            }`}
                          >
                            {!mine && (
                              <p className="text-[11px] font-semibold text-[#15803D] mb-0.5">
                                GRSEI Team
                              </p>
                            )}
                            <p className="whitespace-pre-wrap break-words">{m.message}</p>
                            <p
                              className={`text-[10px] mt-1 ${
                                mine ? 'text-slate-300' : 'text-slate-400'
                              }`}
                            >
                              {formatShortDate(m.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={msgBottomRef} />
                </div>
                <form
                  onSubmit={handleSendTeamMessage}
                  className="p-3 border-t border-slate-200 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={teamDraft}
                    onChange={(e) => setTeamDraft(e.target.value)}
                    maxLength={1500}
                    placeholder="Message GRSEI Team..."
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={teamSending || !teamDraft.trim()}
                    className="p-2.5 bg-[#15803D] text-white rounded-xl hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* SAVED TAB */}
        {tab === 'saved' && session && (
          <div className="max-w-2xl mx-auto space-y-6">
            {savedPosts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
                No saved posts yet.
              </div>
            ) : (
              savedPosts.map(renderPostCard)
            )}
          </div>
        )}

        {/* PROFILE TAB */}
        {tab === 'profile' && viewedProfile && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              {/* Cover Banner */}
              <div className="h-44 sm:h-56 bg-gradient-to-r from-[#0A2240] via-[#12335D] to-[#15803D] relative overflow-hidden">
                {viewedProfile.coverUrl && (
                  <img
                    src={viewedProfile.coverUrl}
                    alt="Cover"
                    className="w-full h-full object-cover"
                  />
                )}
                {isOwnProfile && (
                  <>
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
                    <button
                      type="button"
                      disabled={profileSaving}
                      onClick={() => coverInputRef.current?.click()}
                      className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/60 hover:bg-black/75 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Cover</span>
                    </button>
                  </>
                )}
              </div>

              <div className="px-6 pb-6">
                <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
                  <div className="relative">
                    <div className="rounded-full ring-4 ring-white bg-white">
                      <Avatar
                        src={viewedProfile.avatarUrl}
                        name={viewedProfile.stageName || viewedProfile.fullName}
                        size="xl"
                      />
                    </div>
                    {isOwnProfile && (
                      <>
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
                        <button
                          type="button"
                          disabled={profileSaving}
                          onClick={() => avatarInputRef.current?.click()}
                          className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#0A2240] text-white flex items-center justify-center shadow ring-2 ring-white cursor-pointer"
                          aria-label="Change profile photo"
                        >
                          <Camera className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    {isOwnProfile ? (
                      <button
                        type="button"
                        onClick={() => setEditingProfile((v) => !v)}
                        className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A2240] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                      >
                        {editingProfile ? 'Cancel' : 'Edit Profile'}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleToggleFollow(viewedProfile.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer ${
                            viewedProfile.isFollowing
                              ? 'bg-slate-100 text-[#0A2240]'
                              : 'bg-[#0A2240] text-white hover:bg-[#12335D]'
                          }`}
                        >
                          {viewedProfile.isFollowing ? (
                            <>
                              <UserCheck className="w-4 h-4" />
                              <span>Following</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-4 h-4" />
                              <span>Follow</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openPeerChat({
                              id: viewedProfile.id,
                              name: viewedProfile.stageName || viewedProfile.fullName,
                              avatarUrl: viewedProfile.avatarUrl,
                            })
                          }
                          className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl cursor-pointer"
                        >
                          Message
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <h2 className="font-serif text-2xl font-semibold text-[#0A2240] inline-flex items-center gap-2">
                    <span>{viewedProfile.stageName || viewedProfile.fullName}</span>
                    {studio.verifiedCreatorIds.includes(viewedProfile.id) && (
                      <BadgeCheck
                        className="w-5 h-5 text-[#0072CE] shrink-0"
                        aria-label="Verified Creator"
                      />
                    )}
                  </h2>
                  <p className="text-xs font-semibold text-[#0072CE] uppercase tracking-wider">
                    {viewedProfile.category}
                  </p>
                  {viewedProfile.bio && (
                    <p className="text-sm text-slate-600 max-w-2xl whitespace-pre-wrap">
                      {viewedProfile.bio}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center gap-6 text-sm">
                    <span>
                      <strong className="text-[#0A2240]">{profilePosts.length}</strong>{' '}
                      <span className="text-slate-500">posts</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFollowModal({
                          title: 'Followers',
                          ids: social.followersMap[viewedProfile.id] || [],
                        })
                      }
                      className="hover:underline cursor-pointer"
                    >
                      <strong className="text-[#0A2240]">
                        {viewedProfile.followersCount}
                      </strong>{' '}
                      <span className="text-slate-500">followers</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFollowModal({
                          title: 'Following',
                          ids: social.followingMap[viewedProfile.id] || [],
                        })
                      }
                      className="hover:underline cursor-pointer"
                    >
                      <strong className="text-[#0A2240]">
                        {viewedProfile.followingCount}
                      </strong>{' '}
                      <span className="text-slate-500">following</span>
                    </button>
                  </div>
                </div>

                {isOwnProfile && editingProfile && (
                  <form
                    onSubmit={handleSaveProfileDetails}
                    className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <input
                      type="text"
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      placeholder="Full Name"
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={editStageName}
                      onChange={(e) => setEditStageName(e.target.value)}
                      placeholder="Stage Name"
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                    />
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none bg-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      maxLength={400}
                      placeholder="Short bio..."
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                    />
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={profileSaving}
                        className="px-6 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl cursor-pointer disabled:opacity-50"
                      >
                        {profileSaving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            <div className="max-w-2xl mx-auto space-y-6">
              {profilePosts.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                  No posts yet.
                </div>
              ) : (
                profilePosts.map(renderPostCard)
              )}
            </div>
          </div>
        )}
      </div>

      {/* Followers / Following Modal */}
      {followModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFollowModal(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-[#0A2240]">{followModal.title}</h3>
              <button
                type="button"
                onClick={() => setFollowModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {followModal.ids.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">No members yet.</p>
              ) : (
                followModal.ids.map((uid) => {
                  const c = creators.find((x) => x.id === uid);
                  const name = c ? c.stageName || c.fullName : 'Member';
                  return (
                    <button
                      key={uid}
                      type="button"
                      onClick={() => {
                        setFollowModal(null);
                        openCreatorProfile(uid);
                      }}
                      className="w-full px-5 py-3 flex items-center gap-3 hover:bg-slate-50 text-left cursor-pointer"
                    >
                      <Avatar src={c?.avatarUrl} name={name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0A2240] truncate">
                          {name}
                        </p>
                        {c?.category && (
                          <p className="text-xs text-slate-500 truncate">{c.category}</p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Media Lightbox */}
      {activeVideoPost && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveVideoPost(null)}
        >
          <div
            className="w-full max-w-3xl bg-black rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 text-white border-b border-white/10">
              <p className="text-sm font-semibold truncate">{activeVideoPost.title}</p>
              <button
                type="button"
                onClick={() => setActiveVideoPost(null)}
                className="p-1 text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {activeVideoPost.mediaType === 'youtube' &&
            getYouTubeEmbedUrl(activeVideoPost.youtubeUrl) ? (
              <div className="aspect-video">
                <iframe
                  src={getYouTubeEmbedUrl(activeVideoPost.youtubeUrl)!}
                  title={activeVideoPost.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <img
                src={activeVideoPost.mediaUrl}
                alt={activeVideoPost.title}
                className="w-full max-h-[75vh] object-contain"
              />
            )}
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 bg-[#06152B]/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#0A2240]">
                {authMode === 'login'
                  ? 'Sign In'
                  : authMode === 'signup'
                  ? 'Create Account'
                  : 'Reset Password'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="p-6 space-y-3.5">
              {authMode === 'signup' && (
                <>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                  />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </>
              )}

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
              />

              {authMode !== 'forgot' && (
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              )}

              {authMode === 'signup' && (
                <div className="relative">
                  <input
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}

              {authMsg && (
                <p
                  className={`text-xs font-medium ${
                    authMsg.type === 'ok' ? 'text-[#15803D]' : 'text-red-600'
                  }`}
                >
                  {authMsg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl cursor-pointer disabled:opacity-50"
              >
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'login'
                  ? 'Sign In'
                  : authMode === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                {authMode === 'login' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signup');
                        setAuthMsg(null);
                      }}
                      className="font-semibold text-[#0A2240] hover:underline cursor-pointer"
                    >
                      Create account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('forgot');
                        setAuthMsg(null);
                      }}
                      className="hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthMsg(null);
                    }}
                    className="font-semibold text-[#0A2240] hover:underline cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Coins Top-Up Modal */}
      {showCoinsModal && (
        <div
          className="fixed inset-0 z-50 bg-[#06152B]/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCoinsModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-500" />
                <h3 className="font-serif text-xl font-semibold text-[#0A2240]">
                  Get Gift Coins
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCoinsModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleModalCoinSubmit} className="p-6 space-y-4">
              <p className="text-xs text-slate-500">
                Current balance:{' '}
                <strong className="text-[#0A2240] tabular-nums">
                  {studio.coinBalance.toLocaleString()} coins
                </strong>
                . Coins are credited once your payment reference is verified.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {COIN_PACKAGES.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setModalCoinPkg(pkg.id)}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      modalCoinPkg === pkg.id
                        ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-400'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-slate-500">{pkg.label}</p>
                    <p className="text-base font-bold text-[#0A2240] tabular-nums">
                      {pkg.coins.toLocaleString()}
                      {pkg.bonusCoins > 0 ? `+${pkg.bonusCoins}` : ''} coins
                    </p>
                    <p className="text-xs font-bold text-amber-700">${pkg.priceUsd} USD</p>
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={modalCoinRef}
                onChange={(e) => setModalCoinRef(e.target.value)}
                maxLength={140}
                placeholder="Payment reference (Lumicash / EcoCash / Receipt)"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
              />
              <button
                type="submit"
                disabled={modalCoinBusy}
                className="w-full py-2.5 text-sm font-semibold text-[#06152B] bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-50 rounded-xl cursor-pointer"
              >
                {modalCoinBusy ? 'Submitting...' : 'Request Coin Top-Up'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
