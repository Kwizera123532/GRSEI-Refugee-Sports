import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Play,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Video,
  X,
  Youtube,
  AlertCircle,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import {
  supabase,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
} from '../lib/supabase';
import {
  fetchAuthProviderStatus,
  isBackendUnavailableStatus,
  normalizeSocialUrl,
  signupTalentViaBackend,
  fetchTalentFeedFromSupabase,
  fetchMyTalentFromSupabase,
  saveTalentProfileToSupabase,
  uploadTalentMediaToSupabase,
  createTalentPostInSupabase,
  deleteTalentPostInSupabase,
  type AuthProviderStatus,
  type FeaturedCreatorSummary,
  type InvitedFriendSummary,
} from '../lib/talentSupabase';
import { useCms } from '../context/CmsContext';
import { DEFAULT_CMS_STATE } from '../data/defaults';
import { trackGoogleAdsConversion } from '../lib/googleAds';
import type { TalentCreator, TalentLevel, TalentPost } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { TalentUnboundHistory } from '../components/TalentUnboundHistory';

const TALENT_CATEGORIES = [
  'Football & Athletics',
  'Music & Acoustic',
  'Dance & Traditional Drumming',
  'Visual Arts & Painting',
  'Storytelling & Spoken Word',
  'Digital Media & Technology',
  "Women's Crafts & Creative Design",
] as const;

const PENDING_PROFILE_KEY = 'grsei_talent_pending_profile';
const PROFILE_TIMEOUT_MS = 8000;

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timerId: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timerId = window.setTimeout(() => {
          reject(new Error(`${label} timed out`));
        }, ms);
      }),
    ]);
  } finally {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  }
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  ms: number = PROFILE_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timerId);
  }
}

function getLevelMeta(level: TalentLevel) {
  switch (level) {
    case 'Level 3: Gold':
      return {
        label: 'Level 3 · Gold Champion',
        colorClass: 'text-amber-300 bg-amber-950/60 border-amber-500/40',
        nextTarget: 6,
        nextLabel: 'Maximum Tier Reached',
      };
    case 'Level 2: Silver':
      return {
        label: 'Level 2 · Silver Ambassador',
        colorClass: 'text-slate-200 bg-slate-800/80 border-slate-500/40',
        nextTarget: 6,
        nextLabel: 'Level 3 · Gold (6 friends)',
      };
    case 'Level 1: Bronze':
      return {
        label: 'Level 1 · Bronze Creator',
        colorClass: 'text-orange-300 bg-orange-950/60 border-orange-500/40',
        nextTarget: 3,
        nextLabel: 'Level 2 · Silver (3 friends)',
      };
    default:
      return {
        label: 'Starter Creator',
        colorClass: 'text-sky-300 bg-[#071122] border-white/15',
        nextTarget: 1,
        nextLabel: 'Level 1 · Bronze (1 friend)',
      };
  }
}

export function TalentUnboundPage() {
  const { cms } = useCms();
  const [searchParams] = useSearchParams();
  const urlRefCode = (searchParams.get('ref') || '').trim().toUpperCase();
  const urlMode = searchParams.get('mode') || '';

  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authTab, setAuthTab] = useState<'register' | 'login' | 'reset'>('register');
  const [isRecoveryMode, setIsRecoveryMode] = useState(urlMode === 'reset-password');

  // Public Feed State
  const [feedPosts, setFeedPosts] = useState<TalentPost[]>([]);
  const [featuredCreators, setFeaturedCreators] = useState<FeaturedCreatorSummary[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedFilter, setFeedFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [selectedShowcasePost, setSelectedShowcasePost] = useState<TalentPost | null>(null);

  // Authenticated Creator State
  const [creatorProfile, setCreatorProfile] = useState<TalentCreator | null>(null);
  const [myPosts, setMyPosts] = useState<TalentPost[]>([]);
  const [invitedFriends, setInvitedFriends] = useState<InvitedFriendSummary[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);

  // Auth & Onboarding Form Inputs
  const [fullName, setFullName] = useState('');
  const [stageName, setStageName] = useState('');
  const [category, setCategory] = useState<string>(TALENT_CATEGORIES[0]);
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [socialLink1, setSocialLink1] = useState('');
  const [socialLink2, setSocialLink2] = useState('');
  const [referralCodeInput, setReferralCodeInput] = useState(urlRefCode);

  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [providerStatus, setProviderStatus] = useState<AuthProviderStatus>({
    email: true,
    google: false,
    facebook: false,
    mailerAutoconfirm: false,
    loaded: false,
  });

  // Post Upload State
  const [postMode, setPostMode] = useState<'photo' | 'video' | 'youtube'>('photo');
  const [postTitle, setPostTitle] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [postYoutubeUrl, setPostYoutubeUrl] = useState('');
  const [postFile, setPostFile] = useState<File | null>(null);
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [postStatusMsg, setPostStatusMsg] = useState<string | null>(null);
  const [postError, setPostError] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Edit Profile & Social Links
  const [editingLinks, setEditingLinks] = useState(false);

  const creatorProfileRef = useRef<TalentCreator | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const autoSavedDraftUsersRef = useRef<Set<string>>(new Set());
  const lastLoadedUserIdRef = useRef<string | null>(null);
  const inFlightLoadRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    creatorProfileRef.current = creatorProfile;
  }, [creatorProfile]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (urlRefCode) {
      setReferralCodeInput(urlRefCode);
    }
  }, [urlRefCode]);

  useEffect(() => {
    if (!selectedShowcasePost) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedShowcasePost(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedShowcasePost]);

  const loadPublicFeed = useCallback(async () => {
    setFeedLoading(true);
    try {
      const supaFeed = await fetchTalentFeedFromSupabase();
      if (supaFeed && (supaFeed.posts.length > 0 || supaFeed.featuredCreators.length > 0)) {
        setFeedPosts(supaFeed.posts);
        setFeaturedCreators(supaFeed.featuredCreators);
        return;
      }
      const res = await fetch('/api/talent/feed');
      if (res.ok) {
        const data = await res.json();
        setFeedPosts(Array.isArray(data.posts) ? data.posts : []);
        setFeaturedCreators(
          Array.isArray(data.featuredCreators) ? data.featuredCreators : []
        );
      }
    } catch {
      // Clean empty fallback
    } finally {
      setFeedLoading(false);
    }
  }, []);

  const applyLoadedProfile = useCallback(
    (
      creator: TalentCreator | null,
      posts: TalentPost[],
      invited: InvitedFriendSummary[]
    ) => {
      creatorProfileRef.current = creator;
      setCreatorProfile(creator);
      setMyPosts(posts);
      setInvitedFriends(invited);
      if (creator) {
        setFullName(creator.fullName || '');
        setStageName(creator.stageName || '');
        setCategory(creator.category || TALENT_CATEGORIES[0]);
        setBio(creator.bio || '');
        setSocialLink1(creator.socialLink1 || '');
        setSocialLink2(creator.socialLink2 || '');
      }
    },
    []
  );

  const saveCreatorApplication = useCallback(
    async (
      currentSession: Session,
      payload: {
        fullName: string;
        stageName: string;
        category: string;
        bio: string;
        socialLink1: string;
        socialLink2: string;
        referredByCode: string;
      }
    ): Promise<{ ok: boolean; creator?: TalentCreator; error?: string }> => {
      // 1. Prefer backend endpoint (uses service role on production/Node and avoids unnecessary client auth update events)
      try {
        const res = await fetchWithTimeout(
          '/api/talent/register',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${currentSession.access_token}`,
            },
            body: JSON.stringify(payload),
          },
          10000
        );
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data.creator) {
            return { ok: true, creator: data.creator as TalentCreator };
          }
        } else if (!isBackendUnavailableStatus(res.status)) {
          const errData = await res.json().catch(() => ({}));
          return {
            ok: false,
            error: errData.error || 'Could not save your creator profile.',
          };
        }
      } catch {
        // Fall through to direct Supabase client path
      }

      // 2. Fallback path: save directly via authenticated Supabase client
      const supaResult = await saveTalentProfileToSupabase(
        currentSession.user,
        payload,
        creatorProfileRef.current
      );

      if (supaResult.error) {
        return { ok: false, error: supaResult.error };
      }

      if (supaResult.isNew) {
        void fetch('/api/talent/notify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentSession.access_token}`,
          },
          body: JSON.stringify({
            fullName: payload.fullName,
            category: payload.category,
            socialLink1: payload.socialLink1,
            socialLink2: payload.socialLink2,
            referralCode: supaResult.creator.referralCode,
          }),
        }).catch(() => undefined);
      }

      return { ok: true, creator: supaResult.creator };
    },
    []
  );

  const loadCreatorProfile = useCallback(
    async (
      currentSession: Session,
      options?: { force?: boolean; background?: boolean }
    ) => {
      if (inFlightLoadRef.current && !options?.force) {
        return inFlightLoadRef.current;
      }

      const run = async () => {
        const shouldShowSpinner = !creatorProfileRef.current && !options?.background;
        if (shouldShowSpinner) {
          setProfileLoading(true);
        }

        try {
          let loadedCreator: TalentCreator | null = null;
          let loadedPosts: TalentPost[] = [];
          let loadedInvited: InvitedFriendSummary[] = [];

          // 1. Try backend /api/talent/me with strict timeout
          try {
            const res = await fetchWithTimeout('/api/talent/me', {
              headers: { Authorization: `Bearer ${currentSession.access_token}` },
            });
            if (res.ok) {
              const data = await res.json().catch(() => ({}));
              if (data.creator) {
                loadedCreator = data.creator as TalentCreator;
                loadedPosts = Array.isArray(data.posts) ? data.posts : [];
                loadedInvited = Array.isArray(data.invitedFriends)
                  ? data.invitedFriends
                  : [];
              }
            }
          } catch {
            // Fall through to Supabase client query
          }

          // 2. Fallback to direct Supabase query with strict timeout
          if (!loadedCreator) {
            try {
              const supaData = await withTimeout(
                fetchMyTalentFromSupabase(currentSession.user),
                PROFILE_TIMEOUT_MS,
                'Creator profile fetch'
              );
              loadedCreator = supaData.creator;
              loadedPosts = supaData.posts;
              loadedInvited = supaData.invitedFriends;
            } catch {
              // Keep existing profile if any
            }
          }

          // 3. Complete a pending registration draft once per user if no profile exists yet
          if (
            !loadedCreator &&
            !autoSavedDraftUsersRef.current.has(currentSession.user.id)
          ) {
            type DraftProfile = {
              fullName: string;
              stageName: string;
              category: string;
              bio: string;
              socialLink1: string;
              socialLink2: string;
              referredByCode: string;
            };
            let draft: DraftProfile | null = null;
            const raw = sessionStorage.getItem(PENDING_PROFILE_KEY);
            if (raw) {
              try {
                draft = JSON.parse(raw) as DraftProfile;
              } catch {
                draft = null;
              }
            }
            if (!draft && currentSession.user.user_metadata?.talent_profile_draft) {
              draft = currentSession.user.user_metadata
                .talent_profile_draft as DraftProfile;
            }
            if (
              draft &&
              draft.fullName &&
              draft.socialLink1 &&
              draft.socialLink2
            ) {
              autoSavedDraftUsersRef.current.add(currentSession.user.id);
              try {
                const saved = await saveCreatorApplication(currentSession, draft);
                if (saved.ok && saved.creator) {
                  sessionStorage.removeItem(PENDING_PROFILE_KEY);
                  loadedCreator = saved.creator;
                }
              } catch {
                // Leave cleanly so manual form appears if draft save fails
              }
            }
          }

          lastLoadedUserIdRef.current = currentSession.user.id;
          if (loadedCreator || !creatorProfileRef.current) {
            applyLoadedProfile(loadedCreator, loadedPosts, loadedInvited);
          }
        } finally {
          setProfileLoading(false);
          inFlightLoadRef.current = null;
        }
      };

      const promise = run();
      inFlightLoadRef.current = promise;
      return promise;
    },
    [applyLoadedProfile, saveCreatorApplication]
  );

  const loadCreatorProfileRef = useRef(loadCreatorProfile);
  useEffect(() => {
    loadCreatorProfileRef.current = loadCreatorProfile;
  }, [loadCreatorProfile]);

  useEffect(() => {
    void loadPublicFeed();
    void fetchAuthProviderStatus().then(setProviderStatus);
  }, [loadPublicFeed]);

  useEffect(() => {
    // Surface OAuth redirect error descriptions clearly if Google/Facebook returns an error
    const queryErr = searchParams.get('error_description') || searchParams.get('error');
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const hashErr = hashParams.get('error_description') || hashParams.get('error');
    const oauthErr = queryErr || hashErr;
    if (oauthErr) {
      setAuthError(decodeURIComponent(oauthErr.replace(/\+/g, ' ')));
    }
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    const readyFailsafe = window.setTimeout(() => {
      if (mounted) setAuthReady(true);
    }, 5000);

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        window.clearTimeout(readyFailsafe);
        setSession(data.session);
        setAuthReady(true);
        if (data.session) {
          const metaName = String(
            data.session.user.user_metadata?.full_name ||
              data.session.user.user_metadata?.name ||
              ''
          );
          if (metaName) {
            setFullName((prev) => prev || metaName);
          }
          void loadCreatorProfileRef.current(data.session);
        }
      })
      .catch(() => {
        if (!mounted) return;
        window.clearTimeout(readyFailsafe);
        setAuthReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthReady(true);

      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }

      if (!nextSession) {
        lastLoadedUserIdRef.current = null;
        creatorProfileRef.current = null;
        setCreatorProfile(null);
        setMyPosts([]);
        setInvitedFriends([]);
        setProfileLoading(false);
        return;
      }

      // Prevent redundant loading cycles when metadata updates or token refreshes occur for the already-loaded creator
      if (
        (event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') &&
        creatorProfileRef.current?.id === nextSession.user.id
      ) {
        return;
      }

      if (
        event === 'INITIAL_SESSION' &&
        (lastLoadedUserIdRef.current === nextSession.user.id ||
          inFlightLoadRef.current !== null)
      ) {
        return;
      }

      const metaName = String(
        nextSession.user.user_metadata?.full_name ||
          nextSession.user.user_metadata?.name ||
          ''
      );
      if (metaName) {
        setFullName((prev) => prev || metaName);
      }

      const isSameUser =
        creatorProfileRef.current?.id === nextSession.user.id;
      void loadCreatorProfileRef.current(nextSession, {
        background: isSameUser,
      });
    });

    return () => {
      mounted = false;
      window.clearTimeout(readyFailsafe);
      listener.subscription.unsubscribe();
    };
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const scrollToPortal = (tab?: 'register' | 'login' | 'reset') => {
    if (tab) setAuthTab(tab);
    scrollToSection('creator-portal');
  };

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    const timer = window.setTimeout(() => {
      scrollToSection(hash);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [scrollToSection]);

  const handleOAuthLogin = async (provider: 'google' | 'facebook') => {
    setAuthError(null);
    setAuthMessage(null);
    setNeedsEmailConfirm(false);

    const providerLabel = provider === 'google' ? 'Google (Gmail)' : 'Facebook';
    if (providerStatus.loaded && !providerStatus[provider]) {
      setAuthError(
        `${providerLabel} sign-in is not turned on yet in the Supabase project settings (Authentication → Providers → ${
          provider === 'google' ? 'Google' : 'Facebook'
        } is currently Off). Please sign up or log in using Email & Password right below — it works immediately.`
      );
      return;
    }

    setAuthLoading(true);
    try {
      const redirectTarget = referralCodeInput
        ? `${window.location.origin}/talent-unbound?ref=${encodeURIComponent(referralCodeInput)}`
        : `${window.location.origin}/talent-unbound`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: redirectTarget },
      });
      if (error) {
        setAuthError(
          `${providerLabel} sign-in could not start (${error.message}). Please verify ${providerLabel} is enabled in Supabase Authentication Providers and Redirect URL includes ${window.location.origin}/talent-unbound, or use Email & Password below.`
        );
      }
    } catch {
      setAuthError('Unable to start social login right now.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) {
      setAuthError('Enter your email address above first.');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/talent-unbound` },
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthMessage(
          `Confirmation email re-sent to ${email.trim()}. Check your Inbox and Spam folder, click the confirmation link, then sign in under Creator Login.`
        );
      }
    } catch {
      setAuthError('Could not resend confirmation email right now.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setNeedsEmailConfirm(false);

    const cleanFullName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const normalizedLink1 = normalizeSocialUrl(socialLink1);
    const normalizedLink2 = normalizeSocialUrl(socialLink2);

    if (cleanFullName.length < 2) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthError('Please enter a valid email address (e.g. yourname@gmail.com).');
      return;
    }
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }
    if (!normalizedLink1 || !normalizedLink2) {
      setAuthError(
        'Please provide two valid social media links (e.g. facebook.com/yourname and tiktok.com/@yourname).'
      );
      return;
    }
    if (normalizedLink1.toLowerCase() === normalizedLink2.toLowerCase()) {
      setAuthError('Your two social media links must be different profiles.');
      return;
    }

    setSocialLink1(normalizedLink1);
    setSocialLink2(normalizedLink2);

    const profilePayload = {
      fullName: cleanFullName,
      stageName: stageName.trim(),
      category,
      bio: bio.trim(),
      socialLink1: normalizedLink1,
      socialLink2: normalizedLink2,
      referredByCode: referralCodeInput.trim().toUpperCase(),
    };

    setAuthLoading(true);
    try {
      // 1. Preferred path: instant server-assisted signup (auto-confirms account + saves creator profile)
      const apiSignup = await signupTalentViaBackend({
        ...profilePayload,
        email: cleanEmail,
        password,
      });

      if (apiSignup.ok) {
        if (apiSignup.creator) {
          setCreatorProfile(apiSignup.creator);
        }
        const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        trackGoogleAdsConversion(cms.googleAds, 'talent_join', {
          dedupeKey: `talent-join-${cleanEmail}`,
        });
        if (loginErr || !loginData.session) {
          setAuthTab('login');
          setEmail(cleanEmail);
          setAuthMessage(
            'Your Talent Unbound account was created! Sign in below with your email and password.'
          );
          return;
        }
        setAuthMessage(
          'Welcome to Talent Unbound! Your account is active and GRSEI has received your verification request (15 minutes to 4 hours).'
        );
        return;
      }

      if (apiSignup.alreadyRegistered) {
        setEmail(cleanEmail);
        setAuthTab('login');
        setAuthError(
          apiSignup.error ||
            'This email is already registered. Switch to "Creator Login" below to sign in, or use "Reset Password".'
        );
        return;
      }

      if (!apiSignup.fallbackRequired) {
        setAuthError(apiSignup.error || 'Could not create your creator account.');
        return;
      }

      // 2. Fallback path (local Node preview without SUPABASE_SECRET_KEY)
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/talent-unbound`,
          data: {
            full_name: cleanFullName,
            talent_profile_draft: profilePayload,
          },
        },
      });

      if (error) {
        const lowerErr = error.message.toLowerCase();
        if (lowerErr.includes('already registered')) {
          setEmail(cleanEmail);
          setAuthError(
            'This email is already registered. Switch to "Creator Login" above to sign in with your password, or use "Reset Password".'
          );
          setAuthTab('login');
        } else if (lowerErr.includes('rate limit') || lowerErr.includes('sending confirmation')) {
          setAuthError(
            'Email verification service is temporarily rate-limited in preview mode. On the live website (grseirefugeesports.org) instant signup works without waiting for confirmation emails.'
          );
        } else {
          setAuthError(error.message);
        }
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setEmail(cleanEmail);
        setAuthError(
          'An account with this email already exists. Please switch to "Creator Login" to sign in, or "Reset Password" if needed.'
        );
        setAuthTab('login');
        return;
      }

      if (data.session?.access_token) {
        const saved = await saveCreatorApplication(data.session, profilePayload);
        if (!saved.ok || !saved.creator) {
          setAuthError(saved.error || 'Account created, but profile save failed.');
          return;
        }
        setCreatorProfile(saved.creator);
        trackGoogleAdsConversion(cms.googleAds, 'talent_join', {
          dedupeKey: `talent-join-${cleanEmail}`,
        });
        setAuthMessage(
          'Registration submitted! GRSEI has received your application. Verification takes 15 minutes to 4 hours.'
        );
      } else {
        sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(profilePayload));
        setNeedsEmailConfirm(true);
        setAuthMessage(
          `Confirmation link sent to ${cleanEmail}. Please open your email inbox (or spam folder), click the confirmation link, and then sign in via Creator Login.`
        );
      }
    } catch {
      setAuthError('Connection error while creating your account. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setAuthError(null);
    setAuthMessage(null);

    const cleanFullName = fullName.trim();
    const normalizedLink1 = normalizeSocialUrl(socialLink1);
    const normalizedLink2 = normalizeSocialUrl(socialLink2);

    if (cleanFullName.length < 2) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!normalizedLink1 || !normalizedLink2) {
      setAuthError(
        'Please enter two valid social media links (e.g. facebook.com/yourname and tiktok.com/@yourname).'
      );
      return;
    }
    if (normalizedLink1.toLowerCase() === normalizedLink2.toLowerCase()) {
      setAuthError('Please provide two distinct social media links.');
      return;
    }

    setSocialLink1(normalizedLink1);
    setSocialLink2(normalizedLink2);

    const isNewCreatorRegistration = !creatorProfileRef.current;
    setAuthLoading(true);
    try {
      const saved = await saveCreatorApplication(session, {
        fullName: cleanFullName,
        stageName: stageName.trim(),
        category,
        bio: bio.trim(),
        socialLink1: normalizedLink1,
        socialLink2: normalizedLink2,
        referredByCode: referralCodeInput.trim().toUpperCase(),
      });
      if (!saved.ok || !saved.creator) {
        setAuthError(saved.error || 'Could not save your creator profile.');
        return;
      }
      creatorProfileRef.current = saved.creator;
      setCreatorProfile(saved.creator);
      setEditingLinks(false);
      if (isNewCreatorRegistration) {
        trackGoogleAdsConversion(cms.googleAds, 'talent_join', {
          dedupeKey: `talent-join-${session.user.id}`,
        });
      }
      setAuthMessage(
        saved.creator.status === 'approved'
          ? 'Profile updated successfully.'
          : 'Application submitted! Our team has been notified. Verification takes 15 minutes to 4 hours.'
      );
      await loadCreatorProfile(session, { force: true, background: true });
    } catch {
      setAuthError('Network error while saving your profile.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setNeedsEmailConfirm(false);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setAuthError('Please enter your account email address.');
      return;
    }
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }

    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setNeedsEmailConfirm(true);
          setAuthError(
            'Your email address has not been confirmed yet. Check your inbox (and Spam) or click "Resend Confirmation Email" below.'
          );
        } else {
          setAuthError(error.message);
        }
      }
    } catch {
      setAuthError('Unable to sign in right now.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    if (!email.trim()) {
      setAuthError('Please enter your account email address.');
      return;
    }
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/talent-unbound?mode=reset-password`,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthMessage(
          'Password reset link sent! Check your email inbox (and spam folder) to set a new password.'
        );
      }
    } catch {
      setAuthError('Unable to send reset email right now.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    if (newPassword.length < 8) {
      setAuthError('New password must be at least 8 characters.');
      return;
    }
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setAuthError(error.message);
      } else {
        setIsRecoveryMode(false);
        setNewPassword('');
        setAuthMessage('Your password has been updated successfully.');
      }
    } catch {
      setAuthError('Could not update password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setCreatorProfile(null);
    setMyPosts([]);
    setInvitedFriends([]);
    setAuthMessage(null);
    setAuthError(null);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !creatorProfile) return;
    setPostError(null);
    setPostStatusMsg(null);

    if (!postTitle.trim()) {
      setPostError('Please enter a title for your photo or video.');
      return;
    }

    setPostSubmitting(true);
    try {
      let mediaUrl = '';
      let youtubeUrl = '';
      let usedSupabaseUpload = false;

      if (postMode === 'youtube') {
        if (!getYouTubeEmbedUrl(postYoutubeUrl)) {
          setPostError('Please enter a valid YouTube link.');
          setPostSubmitting(false);
          return;
        }
        youtubeUrl = postYoutubeUrl.trim();
        mediaUrl = youtubeUrl;
      } else {
        if (!postFile) {
          setPostError(
            `Please select a ${postMode === 'photo' ? 'photo' : 'short video'} file to upload.`
          );
          setPostSubmitting(false);
          return;
        }
        if (postFile.size > 50 * 1024 * 1024) {
          setPostError(
            `File is too large (${(postFile.size / (1024 * 1024)).toFixed(1)}MB). Maximum allowed size is 50MB.`
          );
          setPostSubmitting(false);
          return;
        }
        const uploadRes = await fetch('/api/talent/upload', {
          method: 'POST',
          headers: {
            'Content-Type': postFile.type || 'application/octet-stream',
            'X-File-Name': encodeURIComponent(postFile.name),
            Authorization: `Bearer ${session.access_token}`,
          },
          body: postFile,
        });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json().catch(() => ({}));
          mediaUrl = uploadData.url || '';
        } else if (isBackendUnavailableStatus(uploadRes.status)) {
          const supaUpload = await uploadTalentMediaToSupabase(session.user.id, postFile);
          if (supaUpload.error || !supaUpload.url) {
            setPostError(supaUpload.error || 'File upload failed in Supabase Storage.');
            setPostSubmitting(false);
            return;
          }
          mediaUrl = supaUpload.url;
          usedSupabaseUpload = true;
        } else {
          const uploadData = await uploadRes.json().catch(() => ({}));
          setPostError(uploadData.error || 'File upload failed. Check format and size (max 50MB).');
          setPostSubmitting(false);
          return;
        }
      }

      if (!usedSupabaseUpload) {
        const postRes = await fetch('/api/talent/posts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            title: postTitle.trim(),
            caption: postCaption.trim(),
            mediaType: postMode,
            mediaUrl,
            youtubeUrl: youtubeUrl || undefined,
          }),
        });
        if (postRes.ok) {
          setPostTitle('');
          setPostCaption('');
          setPostYoutubeUrl('');
          setPostFile(null);
          setPostStatusMsg('Published! Your work is now live in Talent Unbound.');
          await Promise.all([
            loadCreatorProfile(session, { force: true, background: true }),
            loadPublicFeed(),
          ]);
          return;
        }
        if (!isBackendUnavailableStatus(postRes.status)) {
          const postData = await postRes.json().catch(() => ({}));
          setPostError(postData.error || 'Failed to publish post.');
          return;
        }
      }

      const supaPost = await createTalentPostInSupabase(creatorProfile, {
        title: postTitle.trim(),
        caption: postCaption.trim(),
        mediaType: postMode,
        mediaUrl,
        youtubeUrl: youtubeUrl || undefined,
      });
      if (supaPost.error) {
        setPostError(supaPost.error);
        return;
      }

      setPostTitle('');
      setPostCaption('');
      setPostYoutubeUrl('');
      setPostFile(null);
      setPostStatusMsg('Published! Your work is now live in Talent Unbound.');
      await Promise.all([
        loadCreatorProfile(session, { force: true, background: true }),
        loadPublicFeed(),
      ]);
    } catch {
      setPostError('Connection error while publishing your post.');
    } finally {
      setPostSubmitting(false);
    }
  };

  const handleDeleteOwnPost = async (postId: string) => {
    if (!session) return;
    const res = await fetch(`/api/talent/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (res.ok || (isBackendUnavailableStatus(res.status) && (await deleteTalentPostInSupabase(postId)))) {
      await Promise.all([
        loadCreatorProfile(session, { force: true, background: true }),
        loadPublicFeed(),
      ]);
    }
  };

  const inviteUrl = creatorProfile
    ? `${window.location.origin}/talent-unbound?ref=${encodeURIComponent(creatorProfile.referralCode)}`
    : '';

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const visibleFeedPosts = useMemo(() => {
    if (feedFilter === 'all') return feedPosts;
    if (feedFilter === 'photo') return feedPosts.filter((p) => p.mediaType === 'photo');
    return feedPosts.filter((p) => p.mediaType === 'video' || p.mediaType === 'youtube');
  }, [feedPosts, feedFilter]);

  const tierMeta = creatorProfile ? getLevelMeta(creatorProfile.level) : null;

  const talentConfig = cms.talentUnbound || DEFAULT_CMS_STATE.talentUnbound!;

  const talentStructuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Talent Unbound Content Creators – Talent Has No Borders | GRSEI Talent Development Programme',
      url: 'https://www.grseirefugeesports.org/talent-unbound',
      description:
        'Talent Has No Borders. Official GRSEI Talent Development Programme featuring Talent Unbound Content Creators including pioneering creators Milcash and Black Comedy, Talent Unbound Events, and Question of the Moments.',
      about: [
        {
          '@type': 'Thing',
          name: 'GRSEI Talent Development Programme',
        },
        {
          '@type': 'Person',
          name: 'Milcash',
          description:
            'Milcash – Talent Unbound Pioneer Creator who reached a reported milestone of approximately 300,000 followers within approximately three months.',
        },
        {
          '@type': 'Person',
          name: 'Black Comedy',
          description:
            'Black Comedy – Talent Unbound Pioneer Creator who grew from 100,000+ TikTok followers to a reported milestone of more than 150,000 followers.',
        },
      ],
    }),
    []
  );

  return (
    <>
      <SeoHead
        title="Talent Unbound Content Creators – Talent Has No Borders | GRSEI Talent Development Programme"
        description="Discover GRSEI Talent Unbound Content Creators including pioneering creators Milcash and Black Comedy. Talent Has No Borders — building youth opportunities in Burundi."
        keywords="Talent Unbound Content Creators, Milcash – Talent Unbound Pioneer Creator, Black Comedy – Talent Unbound Pioneer Creator, Talent Has No Borders, GRSEI Talent Development Programme"
        structuredData={talentStructuredData}
      />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#040914] via-[#07152B] to-[#0B2245] text-white py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                GRSEI Talent Development Programme · Giharo, Burundi · {talentConfig.slogan}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-tight text-white">
                Talent Unbound
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                An official international stage for refugee and community creators in sport, music, dance, visual arts, and digital innovation. Register your profile, verify two social channels, post photos and videos, and grow through creator levels.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollToPortal('register')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-[#15803D]/25"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Join Now Talent Unbound</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('content-creators')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white border border-[#F59E0B]/40 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Our Creator Journey</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToPortal('login')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white border border-white/25 bg-white/5 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Creator Login</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 grsei-card-3d rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-white">
                Official Onboarding &amp; Tiers
              </h2>
              <div className="space-y-3 text-xs sm:text-sm text-slate-300">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
                  <p>
                    <strong className="text-white">15 Min – 4 Hours Verification:</strong> Every creator submits 2 social media links for official review.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Upload className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
                  <p>
                    <strong className="text-white">Photo &amp; Video Studio:</strong> Verified creators publish photos, videos, and YouTube performances.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Award className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0" aria-hidden="true" />
                  <p>
                    <strong className="text-white">Level 1–3 Progression:</strong> Invite friends to unlock Bronze (1+), Silver (3+), and Gold (6+).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Permanent Content Creators History, About Talent Unbound, Slogan & Connected Activities */}
      <TalentUnboundHistory
        config={talentConfig}
        onJoinClick={() => scrollToPortal('register')}
        onScrollToSection={scrollToSection}
      />

      {/* Creator Registration, Login, Verification & Studio */}
      <section id="creator-portal" className="scroll-mt-32 py-16 sm:py-20 bg-[#050B14] border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Password Recovery Return Flow */}
          {isRecoveryMode && session ? (
            <div className="max-w-lg mx-auto grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl font-semibold text-white">
                  Set Your New Password
                </h2>
                <p className="text-sm text-slate-300">
                  Enter a new password (at least 8 characters) for your Talent Unbound account.
                </p>
              </div>
              {authError && (
                <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                  {authError}
                </div>
              )}
              {authMessage && (
                <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200">
                  {authMessage}
                </div>
              )}
              <form onSubmit={handleSaveNewPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-200">
                    New Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
                >
                  {authLoading ? 'Updating Password...' : 'Save New Password'}
                </button>
              </form>
            </div>
          ) : !authReady ? (
            <div className="py-12 text-center text-sm text-slate-300">
              Loading Talent Unbound creator portal...
            </div>
          ) : !session ? (
            /* Logged-out Auth Card (Register / Login / Forgot Password + Gmail & Facebook) */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="inline-flex p-1 bg-[#071122] border border-white/10 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('register');
                        setAuthError(null);
                        setAuthMessage(null);
                      }}
                      className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                        authTab === 'register'
                          ? 'bg-[#0072CE] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Join Now Talent Unbound
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('login');
                        setAuthError(null);
                        setAuthMessage(null);
                      }}
                      className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                        authTab === 'login'
                          ? 'bg-[#0072CE] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Creator Login
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('reset');
                        setAuthError(null);
                        setAuthMessage(null);
                      }}
                      className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                        authTab === 'reset'
                          ? 'bg-[#0072CE] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Reset Password
                    </button>
                  </div>
                </div>

                {/* Social Sign-In Options (shown only for active OAuth providers; email signup always works immediately) */}
                {authTab !== 'reset' && (providerStatus.google || providerStatus.facebook) && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Quick Sign-In With Your Account
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {providerStatus.google && (
                        <button
                          type="button"
                          disabled={authLoading}
                          onClick={() => void handleOAuthLogin('google')}
                          className="flex items-center justify-center gap-2 py-2.5 px-4 border border-white/15 rounded-lg bg-[#0D1B33] hover:bg-[#132544] text-sm font-semibold text-white transition-colors cursor-pointer"
                        >
                          <span className="font-serif font-bold text-[#38BDF8]">G</span>
                          <span>Continue with Gmail / Google</span>
                        </button>
                      )}
                      {providerStatus.facebook && (
                        <button
                          type="button"
                          disabled={authLoading}
                          onClick={() => void handleOAuthLogin('facebook')}
                          className="flex items-center justify-center gap-2 py-2.5 px-4 border border-[#1877F2] rounded-lg bg-[#1877F2] hover:bg-[#1465D1] text-sm font-semibold text-white transition-colors cursor-pointer"
                        >
                          <span className="font-serif font-bold">f</span>
                          <span>Continue with Facebook</span>
                        </button>
                      )}
                    </div>
                    <div className="relative py-2 flex items-center">
                      <div className="flex-grow border-t border-white/10" />
                      <span className="px-3 text-xs text-slate-400">
                        Or continue with Email &amp; Password
                      </span>
                      <div className="flex-grow border-t border-white/10" />
                    </div>
                  </div>
                )}
                {authTab === 'register' &&
                  providerStatus.loaded &&
                  !providerStatus.google &&
                  !providerStatus.facebook && (
                    <p className="text-xs sm:text-sm text-slate-300">
                      Create your Talent Unbound creator account below using any Gmail, Yahoo, Outlook, or other email address.
                    </p>
                  )}

                {authError && (
                  <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-xs sm:text-sm text-red-200 space-y-2" role="alert">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{authError}</span>
                    </div>
                    {needsEmailConfirm && (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => void handleResendConfirmation()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-md"
                      >
                        Resend Confirmation Email
                      </button>
                    )}
                  </div>
                )}
                {authMessage && (
                  <div className="p-3.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-xs sm:text-sm text-emerald-200 space-y-2">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" aria-hidden="true" />
                      <span>{authMessage}</span>
                    </div>
                    {needsEmailConfirm && (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => void handleResendConfirmation()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md"
                      >
                        Resend Confirmation Email
                      </button>
                    )}
                  </div>
                )}

                {authTab === 'register' && (
                  <form onSubmit={handleEmailRegister} noValidate className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="tu-fullname" className="block text-sm font-medium text-slate-200">
                          Full Name *
                        </label>
                        <input
                          id="tu-fullname"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your legal full name"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="tu-stagename" className="block text-sm font-medium text-slate-200">
                          Creator / Stage Name (Optional)
                        </label>
                        <input
                          id="tu-stagename"
                          type="text"
                          value={stageName}
                          onChange={(e) => setStageName(e.target.value)}
                          placeholder="e.g. DJ Kivu, Amina Arts"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="tu-email" className="block text-sm font-medium text-slate-200">
                          Email Address *
                        </label>
                        <input
                          id="tu-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="tu-password" className="block text-sm font-medium text-slate-200">
                          Password *
                        </label>
                        <div className="relative">
                          <input
                            id="tu-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="tu-category" className="block text-sm font-medium text-slate-200">
                          Talent Category *
                        </label>
                        <select
                          id="tu-category"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        >
                          {TALENT_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="tu-ref" className="block text-sm font-medium text-slate-200">
                          Friend Invite Code (Optional)
                        </label>
                        <input
                          id="tu-ref"
                          type="text"
                          value={referralCodeInput}
                          onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                          placeholder="e.g. TU-KWI4A1B"
                          className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label htmlFor="tu-social1" className="block text-sm font-medium text-slate-200">
                            Social Media Link 1 *
                          </label>
                          <input
                            id="tu-social1"
                            type="text"
                            required
                            value={socialLink1}
                            onChange={(e) => setSocialLink1(e.target.value)}
                            placeholder="facebook.com/yourprofile"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label htmlFor="tu-social2" className="block text-sm font-medium text-slate-200">
                            Social Media Link 2 *
                          </label>
                          <input
                            id="tu-social2"
                            type="text"
                            required
                            value={socialLink2}
                            onChange={(e) => setSocialLink2(e.target.value)}
                            placeholder="tiktok.com/@yourname"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-slate-400">
                        You can paste a full link or type e.g. <span className="text-slate-300">tiktok.com/@yourname</span>, <span className="text-slate-300">facebook.com/yourname</span>, or <span className="text-slate-300">instagram.com/yourname</span>.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="tu-bio" className="block text-sm font-medium text-slate-200">
                        Short Creator Bio (Optional)
                      </label>
                      <textarea
                        id="tu-bio"
                        rows={2}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Describe your sport, music, art, or creative focus..."
                        className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3.5 px-6 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {authLoading ? 'Submitting Application...' : 'Join Now Talent Unbound'}
                    </button>
                  </form>
                )}

                {authTab === 'login' && (
                  <form onSubmit={handleEmailLogin} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="tu-login-email" className="block text-sm font-medium text-slate-200">
                        Creator Email *
                      </label>
                      <input
                        id="tu-login-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="tu-login-password" className="block text-sm font-medium text-slate-200">
                          Password *
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('reset');
                            setAuthError(null);
                            setAuthMessage(null);
                          }}
                          className="text-xs font-semibold text-[#38BDF8] hover:underline"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="tu-login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {authLoading ? 'Signing in...' : 'Sign In to Talent Unbound'}
                    </button>
                  </form>
                )}

                {authTab === 'reset' && (
                  <form onSubmit={handlePasswordResetRequest} className="space-y-4">
                    <div className="space-y-1">
                      <h3 className="font-serif text-xl font-semibold text-white flex items-center gap-2">
                        <KeyRound className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                        <span>Reset Creator Password</span>
                      </h3>
                      <p className="text-xs text-slate-300">
                        Enter your registered email address and we will send a secure password reset link.
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="tu-reset-email" className="block text-sm font-medium text-slate-200">
                        Account Email *
                      </label>
                      <input
                        id="tu-reset-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {authLoading ? 'Sending Reset Link...' : 'Send Password Reset Email'}
                    </button>
                  </form>
                )}
              </div>

              {/* Right Column: Verification & Creator Tiers Explanation */}
              <div className="lg:col-span-5 space-y-6">
                <div className="grsei-card-3d rounded-2xl p-6 space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                    How Official Verification Works
                  </p>
                  <h3 className="font-serif text-xl font-semibold text-white">
                    15 Minutes – 4 Hours Approval
                  </h3>
                  <ol className="list-decimal list-inside space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    <li>Sign up with Gmail/Google, Facebook, or standard email and password.</li>
                    <li>Provide <strong className="text-white">two active social media links</strong> so GRSEI can verify your creative identity.</li>
                    <li>GRSEI leadership receives an instant email notice and verifies profiles within <strong className="text-white">15 minutes to 4 hours</strong>.</li>
                    <li>Once verified, upload unlimited photos and videos directly into Talent Unbound.</li>
                  </ol>
                </div>

                <div className="grsei-card-3d rounded-2xl p-6 space-y-4 border-[#F59E0B]/25">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                    Invite Friends &amp; Grow
                  </p>
                  <h3 className="font-serif text-xl font-semibold text-white">
                    Creator Tiers: Bronze, Silver &amp; Gold
                  </h3>
                  <div className="space-y-2.5 text-xs sm:text-sm text-slate-300">
                    <p>
                      <strong className="text-orange-300">Level 1 · Bronze:</strong> Invite <strong className="text-white">1+</strong> fellow creator
                    </p>
                    <p>
                      <strong className="text-slate-100">Level 2 · Silver:</strong> Invite <strong className="text-white">3+</strong> fellow creators
                    </p>
                    <p>
                      <strong className="text-[#F59E0B]">Level 3 · Gold:</strong> Invite <strong className="text-white">6+</strong> fellow creators for official GRSEI spotlight priority
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : profileLoading && !creatorProfile ? (
            <div className="max-w-lg mx-auto grsei-card-3d rounded-2xl p-8 text-center space-y-4">
              <p className="text-sm font-medium text-slate-200">
                Loading your Talent Unbound creator profile...
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => session && void loadCreatorProfile(session, { force: true })}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : !creatorProfile ? (
            /* Signed in via OAuth/Email, needs to complete 2 Social Media Links onboarding */
            <div className="max-w-2xl mx-auto grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Signed in as {session.user.email}
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-white">
                    Complete Your Talent Unbound Profile
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Add your talent category and two social media links to submit for official verification (15 minutes – 4 hours).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 hover:text-red-300 border border-white/15 rounded-lg shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>

              {authError && (
                <div className="p-3.5 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                  {authError}
                </div>
              )}

              <form onSubmit={handleCompleteProfile} noValidate className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">
                      Stage / Creator Name
                    </label>
                    <input
                      type="text"
                      value={stageName}
                      onChange={(e) => setStageName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">
                      Talent Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    >
                      {TALENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">
                      Friend Invite Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={referralCodeInput}
                      onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. TU-KWI4A1B"
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">
                      Social Media Link 1 *
                    </label>
                    <input
                      type="text"
                      required
                      value={socialLink1}
                      onChange={(e) => setSocialLink1(e.target.value)}
                      placeholder="facebook.com/..."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-200">
                      Social Media Link 2 *
                    </label>
                    <input
                      type="text"
                      required
                      value={socialLink2}
                      onChange={(e) => setSocialLink2(e.target.value)}
                      placeholder="tiktok.com/@..."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 px-6 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                >
                  {authLoading
                    ? 'Submitting Verification Request...'
                    : 'Submit for Official Verification'}
                </button>
              </form>
            </div>
          ) : (
            /* Signed-In Creator Dashboard (Pending / Approved / Rejected + Levels + Posting) */
            <div className="space-y-8">
              {/* Creator Header Bar */}
              <div className="grsei-card-3d rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-semibold px-2.5 py-0.5 rounded border ${
                        creatorProfile.status === 'approved'
                          ? 'text-emerald-300 bg-emerald-950/60 border-emerald-500/40'
                          : creatorProfile.status === 'rejected'
                          ? 'text-red-300 bg-red-950/60 border-red-500/40'
                          : 'text-amber-300 bg-amber-950/60 border-amber-500/40'
                      }`}
                    >
                      {creatorProfile.status === 'approved'
                        ? 'Verified Creator'
                        : creatorProfile.status === 'rejected'
                        ? 'Verification Declined'
                        : 'Pending Verification (15 min – 4 hrs)'}
                    </span>
                    {tierMeta && (
                      <span className={`font-semibold px-2.5 py-0.5 rounded border ${tierMeta.colorClass}`}>
                        {tierMeta.label}
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-white">
                    Welcome, {creatorProfile.stageName || creatorProfile.fullName}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {creatorProfile.category} · {creatorProfile.email} · Signed in via{' '}
                    {creatorProfile.authProvider}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingLinks((prev) => !prev)}
                    className="px-3.5 py-2 text-xs font-semibold text-amber-300 border border-amber-500/35 bg-amber-950/30 rounded-lg hover:bg-amber-950/60"
                  >
                    {editingLinks ? 'Close Profile Editor' : 'Edit My Profile'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadCreatorProfile(session, { force: true })}
                    className="px-3.5 py-2 text-xs font-medium text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                  >
                    Refresh Status
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 border border-white/15 bg-[#071122] rounded-lg hover:bg-white/10"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              {authMessage && (
                <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200">
                  {authMessage}
                </div>
              )}

              {/* My Creator Profile Summary & Editor */}
              <div className="grsei-card-3d rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                      My Creator Profile
                    </p>
                    <h3 className="font-serif text-lg font-semibold text-white">
                      {creatorProfile.fullName}
                      {creatorProfile.stageName ? ` (${creatorProfile.stageName})` : ''}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#F59E0B] bg-[#071122] border border-white/10 px-2.5 py-1 rounded">
                    Code: {creatorProfile.referralCode}
                  </span>
                </div>

                {!editingLinks ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-300">
                    <div className="space-y-1.5">
                      <p>
                        <strong className="text-white">Category:</strong> {creatorProfile.category}
                      </p>
                      <p>
                        <strong className="text-white">Bio:</strong>{' '}
                        {creatorProfile.bio || 'No creator bio added yet — click Edit My Profile to add one.'}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-semibold text-white">Verified Social Channels:</p>
                      <p className="truncate">
                        1.{' '}
                        <a
                          href={creatorProfile.socialLink1}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#38BDF8] hover:underline"
                        >
                          {creatorProfile.socialLink1}
                        </a>
                      </p>
                      <p className="truncate">
                        2.{' '}
                        <a
                          href={creatorProfile.socialLink2}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#38BDF8] hover:underline"
                        >
                          {creatorProfile.socialLink2}
                        </a>
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleCompleteProfile} noValidate className="space-y-4 pt-1">
                    {authError && (
                      <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                        {authError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-200">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-200">Stage / Creator Name</label>
                        <input
                          type="text"
                          value={stageName}
                          onChange={(e) => setStageName(e.target.value)}
                          placeholder="e.g. DJ Kivu, Amina Arts"
                          className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-200">Talent Category *</label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        >
                          {TALENT_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-200">Short Creator Bio</label>
                        <input
                          type="text"
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder="Tell visitors what you create..."
                          className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-200">Social Media Link 1 *</label>
                        <input
                          type="text"
                          required
                          value={socialLink1}
                          onChange={(e) => setSocialLink1(e.target.value)}
                          placeholder="facebook.com/..."
                          className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-200">Social Media Link 2 *</label>
                        <input
                          type="text"
                          required
                          value={socialLink2}
                          onChange={(e) => setSocialLink2(e.target.value)}
                          placeholder="tiktok.com/@..."
                          className="w-full px-3.5 py-2 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                      >
                        {authLoading ? 'Saving Profile...' : 'Save Profile Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingLinks(false)}
                        className="px-4 py-2 text-xs font-medium text-slate-300 border border-white/15 rounded-lg hover:bg-white/10"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left 7 Cols: Either Verification Waiting Card OR Verified Creator Studio */}
                <div className="lg:col-span-7 space-y-6">
                  {creatorProfile.status !== 'approved' ? (
                    <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-5">
                      <div className="flex items-start gap-3">
                        <Clock className="w-6 h-6 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-1.5">
                          <h3 className="font-serif text-xl font-semibold text-white">
                            {creatorProfile.status === 'rejected'
                              ? 'Profile Verification Needs Attention'
                              : 'Account Awaiting Official GRSEI Verification'}
                          </h3>
                          <p className="text-sm text-slate-300 leading-relaxed">
                            {creatorProfile.status === 'rejected'
                              ? 'Your previous submission could not be verified. Update your two active social media links using "Edit My Profile" above or contact contact@grseirefugeesports.org.'
                              : 'Your dashboard and creator profile are active! GRSEI is reviewing your two social media links (typically 15 minutes to 4 hours). Once approved, your Short Video, Photo, and YouTube Shorts Upload Studio unlocks right here automatically.'}
                          </p>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-2 text-xs text-slate-300">
                        <p className="font-semibold text-white">What unlocks once verified:</p>
                        <ul className="list-disc list-inside space-y-1 text-slate-300">
                          <li>Upload Short Videos (MP4, WEBM, MOV up to 50MB)</li>
                          <li>Upload Photos (JPG, PNG, WEBP)</li>
                          <li>Publish YouTube &amp; YouTube Shorts links</li>
                        </ul>
                        <div className="pt-2 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => void loadCreatorProfile(session, { force: true })}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg"
                          >
                            Check Verification Status
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingLinks(true)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-amber-300 border border-amber-500/35 rounded-lg hover:bg-amber-950/40"
                          >
                            Edit Profile &amp; Social Links
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Verified Creator Media Studio */
                    <>
                      <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-5">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                            Verified Creator Studio
                          </p>
                          <h3 className="font-serif text-2xl font-semibold text-white">
                            Post Short Video or Photo to Talent Unbound
                          </h3>
                        </div>

                        <div className="grid grid-cols-3 gap-2 p-1 bg-[#071122] border border-white/10 rounded-lg">
                          <button
                            type="button"
                            onClick={() => {
                              setPostMode('photo');
                              setPostFile(null);
                              setPostError(null);
                            }}
                            className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 ${
                              postMode === 'photo'
                                ? 'bg-[#0072CE] text-white shadow-sm'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPostMode('video');
                              setPostFile(null);
                              setPostError(null);
                            }}
                            className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 ${
                              postMode === 'video'
                                ? 'bg-[#0072CE] text-white shadow-sm'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            <Video className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Short Video</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPostMode('youtube');
                              setPostFile(null);
                              setPostError(null);
                            }}
                            className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 ${
                              postMode === 'youtube'
                                ? 'bg-[#0072CE] text-white shadow-sm'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            <Youtube className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>YouTube / Shorts</span>
                          </button>
                        </div>

                        {postError && (
                          <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                            {postError}
                          </div>
                        )}
                        {postStatusMsg && (
                          <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200">
                            {postStatusMsg}
                          </div>
                        )}

                        <form onSubmit={handleCreatePost} className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="block text-sm font-medium text-slate-200">
                              Title *
                            </label>
                            <input
                              type="text"
                              required
                              value={postTitle}
                              onChange={(e) => setPostTitle(e.target.value)}
                              placeholder="e.g. Freestyle Football Training Session"
                              className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                            />
                          </div>

                          {postMode === 'youtube' ? (
                            <div className="space-y-1.5">
                              <label className="block text-sm font-medium text-slate-200">
                                YouTube or YouTube Shorts Link *
                              </label>
                              <input
                                type="url"
                                required
                                value={postYoutubeUrl}
                                onChange={(e) => setPostYoutubeUrl(e.target.value)}
                                placeholder="https://youtube.com/shorts/... or https://youtu.be/..."
                                className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                              />
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <label className="block text-sm font-medium text-slate-200">
                                Select{' '}
                                {postMode === 'photo'
                                  ? 'Photo (JPG/PNG/WEBP, max 50MB)'
                                  : 'Short Video (MP4/WEBM/MOV, max 50MB)'}{' '}
                                *
                              </label>
                              <input
                                type="file"
                                accept={
                                  postMode === 'photo'
                                    ? 'image/*'
                                    : 'video/mp4,video/webm,video/quicktime,video/x-m4v,video/*'
                                }
                                onChange={(e) => setPostFile(e.target.files?.[0] || null)}
                                className="w-full text-sm text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0072CE] file:text-white hover:file:bg-[#005CA8]"
                              />
                              {postFile && (
                                <p className="text-xs text-emerald-300">
                                  Selected: {postFile.name} (
                                  {(postFile.size / (1024 * 1024)).toFixed(2)} MB)
                                </p>
                              )}
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <label className="block text-sm font-medium text-slate-200">
                              Story / Description
                            </label>
                            <textarea
                              rows={3}
                              value={postCaption}
                              onChange={(e) => setPostCaption(e.target.value)}
                              placeholder="Tell viewers about this performance or artwork..."
                              className="w-full px-3.5 py-2.5 text-sm bg-[#071122] text-slate-100 placeholder:text-slate-400 border border-white/15 rounded-lg focus:border-[#38BDF8]"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={postSubmitting}
                            className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg transition-colors"
                          >
                            {postSubmitting ? 'Uploading & Publishing...' : 'Publish to Talent Unbound'}
                          </button>
                        </form>
                      </div>

                      {/* My Published Works */}
                      <div className="grsei-card-3d rounded-2xl p-6 space-y-4">
                        <h3 className="font-serif text-lg font-semibold text-white">
                          My Published Works ({myPosts.length})
                        </h3>
                        {myPosts.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            You haven&apos;t posted yet. Upload your first photo or video above!
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {myPosts.map((post) => (
                              <div
                                key={post.id}
                                className="p-3 rounded-xl border border-white/10 bg-[#071122] flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-white truncate">
                                    {post.title}
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    {post.mediaType} · {new Date(post.createdAt).toLocaleDateString()}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteOwnPost(post.id)}
                                  className="p-2 text-red-300 hover:bg-red-950/60 border border-red-500/35 rounded-lg shrink-0"
                                  aria-label={`Delete ${post.title}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Right 5 Cols: Invite Friends & Level 1/2/3 Progression */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="grsei-card-3d rounded-2xl p-6 space-y-5">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                        Invite Friends &amp; Unlock Levels
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-white">
                        Creator Ambassador Levels
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Share your invite link with talented friends. Every friend who registers counts toward your creator level:
                      </p>
                    </div>

                    {/* Invite Link Box */}
                    <div className="p-4 rounded-xl bg-[#071122] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-medium">Your Invite Code:</span>
                        <span className="font-mono font-semibold text-[#F59E0B]">
                          {creatorProfile.referralCode}
                        </span>
                      </div>
                      <input
                        type="text"
                        readOnly
                        value={inviteUrl}
                        aria-label="Your Talent Unbound Invite Link"
                        className="w-full px-3 py-2 text-xs font-mono bg-[#050B14] border border-white/15 rounded-lg text-slate-200"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleCopyInvite}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{copiedInvite ? 'Copied!' : 'Copy Invite Link'}</span>
                        </button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Join me on GRSEI Talent Unbound! Showcase your photos & videos officially: ${inviteUrl}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Share WhatsApp</span>
                        </a>
                      </div>
                    </div>

                    {/* Progress & Milestones */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200">Friends Joined</span>
                        <span className="font-mono font-semibold text-[#38BDF8] tabular-nums">
                          {creatorProfile.referralCount} invited
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#071122] border border-white/10 rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r from-[#0072CE] via-[#15803D] to-[#F59E0B] transition-all duration-300 ${
                            [
                              'w-0',
                              'w-1/6',
                              'w-1/3',
                              'w-1/2',
                              'w-2/3',
                              'w-5/6',
                              'w-full',
                            ][Math.min(6, Math.max(0, creatorProfile.referralCount))]
                          }`}
                        />
                      </div>

                      <div className="space-y-2 pt-2">
                        {[
                          {
                            tier: 'Level 1 · Bronze',
                            req: 1,
                            desc: '1+ friend invited · Verified Bronze Creator tier',
                            active: creatorProfile.referralCount >= 1,
                          },
                          {
                            tier: 'Level 2 · Silver',
                            req: 3,
                            desc: '3+ friends invited · Featured Showcase & Event Priority',
                            active: creatorProfile.referralCount >= 3,
                          },
                          {
                            tier: 'Level 3 · Gold',
                            req: 6,
                            desc: '6+ friends invited · Official GRSEI Gold Ambassador',
                            active: creatorProfile.referralCount >= 6,
                          },
                        ].map((m) => (
                          <div
                            key={m.tier}
                            className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                              m.active
                                ? 'border-emerald-500/40 bg-emerald-950/40'
                                : 'border-white/10 bg-[#071122]'
                            }`}
                          >
                            <div>
                              <p className="font-semibold text-white">{m.tier}</p>
                              <p className="text-slate-300">{m.desc}</p>
                            </div>
                            <span
                              className={`font-semibold shrink-0 ${
                                m.active ? 'text-emerald-400' : 'text-slate-400'
                              }`}
                            >
                              {m.active ? 'Unlocked' : `${m.req} req.`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {invitedFriends.length > 0 && (
                      <div className="pt-2 border-t border-white/10 space-y-2">
                        <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                          <span>Invited Creators ({invitedFriends.length})</span>
                        </p>
                        <div className="space-y-1.5 max-h-40 overflow-y-auto">
                          {invitedFriends.map((f) => (
                            <div
                              key={f.id}
                              className="text-xs flex items-center justify-between py-1 border-b border-white/10 last:border-b-0"
                            >
                              <span className="font-medium text-slate-200 truncate">
                                {f.name} · {f.category}
                              </span>
                              <span className="text-slate-400 capitalize shrink-0">{f.status}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Public Talent Unbound Showcase */}
      <section id="creator-showcase" className="scroll-mt-32 py-16 sm:py-24 bg-[#060E1C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                Verified Youth &amp; Community Showcase
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                Talent Unbound Gallery
              </h2>
              <p className="text-sm sm:text-base text-slate-300">
                Photos, performances, and videos shared directly by GRSEI-verified creators.
              </p>
            </div>

            <div className="inline-flex p-1 bg-[#071122] border border-white/10 rounded-lg self-start">
              {(
                [
                  { id: 'all', label: 'All Works' },
                  { id: 'photo', label: 'Photos' },
                  { id: 'video', label: 'Videos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFeedFilter(tab.id)}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                    feedFilter === tab.id
                      ? 'bg-[#0072CE] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {feedLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-72 bg-[#0B172C] border border-white/10 rounded-2xl" />
              ))}
            </div>
          ) : visibleFeedPosts.length === 0 ? (
            <div className="grsei-card-3d rounded-2xl p-10 text-center space-y-4">
              <p className="font-serif text-xl font-semibold text-white">
                Be Among the First Verified Talent Unbound Creators
              </p>
              <p className="text-sm text-slate-300 max-w-xl mx-auto">
                Verified creator photos and videos appear here as soon as profiles pass the 15-minute to 4-hour verification check.
              </p>
              <button
                type="button"
                onClick={() => scrollToPortal('register')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Join Now Talent Unbound</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleFeedPosts.map((post) => {
                const thumb =
                  post.mediaType === 'youtube'
                    ? getYouTubeThumbnailUrl(post.youtubeUrl || post.mediaUrl)
                    : post.mediaType === 'photo'
                    ? post.mediaUrl
                    : null;

                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setSelectedShowcasePost(post)}
                    className="group text-left grsei-card-3d rounded-2xl overflow-hidden flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-[4/3] bg-[#040914] overflow-hidden w-full">
                      {post.mediaType === 'video' ? (
                        <video
                          src={post.mediaUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ResilientImage
                          src={thumb}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          fallbackTitle={post.title}
                        />
                      )}
                      {(post.mediaType === 'video' || post.mediaType === 'youtube') && (
                        <span className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-[#0A3161]/90 border border-white/25 text-white flex items-center justify-center">
                          <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-5 space-y-2 flex-1">
                      <p className="text-xs text-slate-400">
                        {post.creatorName} · {post.creatorCategory} · {post.creatorLevel}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-white group-hover:text-[#38BDF8] transition-colors line-clamp-1">
                        {post.title}
                      </h3>
                      {post.caption && (
                        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                          {post.caption}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Featured Verified Creators Directory */}
          {featuredCreators.length > 0 && (
            <div className="pt-8 border-t border-white/10 space-y-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-semibold text-white">
                  Verified Talent Unbound Creators ({featuredCreators.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {featuredCreators.map((creator) => (
                  <div
                    key={creator.id}
                    className="p-4 rounded-xl border border-white/10 bg-[#071122] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-serif text-base font-semibold text-white truncate">
                        {creator.displayName}
                      </p>
                      <span className="text-xs font-semibold text-[#F59E0B] shrink-0">
                        {creator.level}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{creator.category}</p>
                    <div className="flex items-center gap-3 pt-1 text-xs">
                      <a
                        href={creator.socialLink1}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline"
                      >
                        <span>Social 1</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                      <a
                        href={creator.socialLink2}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline"
                      >
                        <span>Social 2</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Showcase Media Viewer Modal */}
      {selectedShowcasePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#040914]/90"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedShowcasePost(null)}
        >
          <div
            className="w-full max-w-4xl bg-[#0B172C] rounded-2xl overflow-hidden shadow-2xl border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="min-w-0 pr-4">
                <p className="text-xs text-[#38BDF8] font-medium">
                  {selectedShowcasePost.creatorName} · {selectedShowcasePost.creatorCategory} ·{' '}
                  {selectedShowcasePost.creatorLevel}
                </p>
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-white truncate">
                  {selectedShowcasePost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShowcasePost(null)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                aria-label="Close viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#040914] flex items-center justify-center">
              {selectedShowcasePost.mediaType === 'youtube' ? (
                <div className="w-full aspect-video">
                  <iframe
                    src={
                      getYouTubeEmbedUrl(
                        selectedShowcasePost.youtubeUrl || selectedShowcasePost.mediaUrl
                      ) || ''
                    }
                    title={selectedShowcasePost.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : selectedShowcasePost.mediaType === 'video' ? (
                <video
                  src={selectedShowcasePost.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[70vh] bg-black"
                />
              ) : (
                <img
                  src={selectedShowcasePost.mediaUrl}
                  alt={selectedShowcasePost.title}
                  className="w-full max-h-[75vh] object-contain"
                />
              )}
            </div>

            {selectedShowcasePost.caption && (
              <div className="px-6 py-4 bg-[#071122] border-t border-white/10">
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {selectedShowcasePost.caption}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
