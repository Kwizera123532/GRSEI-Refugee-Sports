import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Eye,
  EyeOff,
  LogOut,
  MessageSquare,
  Send,
  Upload,
  Film,
  Image as ImageIcon,
  Youtube,
  Trash2,
  CheckCircle2,
  AlertCircle,
  UserCircle2,
  Phone,
  Mail,
  Clock,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { supabase, isSafeHttpUrl } from '../lib/supabase';
import {
  signupTalentViaBackend,
  saveTalentProfileToSupabase,
  fetchMyTalentFromSupabase,
  uploadTalentMediaToSupabase,
  createTalentPostInSupabase,
  deleteTalentPostInSupabase,
  fetchTalentChatMessages,
  sendTalentChatMessage,
} from '../lib/talentSupabase';
import type { TalentChatMessage, TalentCreator, TalentPost } from '../types';

const CREATOR_CATEGORIES = [
  'Creator',
  'Comedy & Entertainment',
  'Music & Dance',
  'Football & Sports',
  'Storytelling & Spoken Word',
  'Visual Art & Design',
  'Education & Leadership',
];

type AuthMode = 'register' | 'login' | 'forgot';
type DashTab = 'upload' | 'posts' | 'chat';

function formatSeconds(sec: number): string {
  const rounded = Math.round(sec);
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

function measureVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
    };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('Could not read video duration in time.'));
    }, 10000);

    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = video.duration;
      cleanup();
      if (!Number.isFinite(dur) || dur <= 0) {
        reject(new Error('Could not determine video length.'));
        return;
      }
      resolve(dur);
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('This video format could not be read. Please use MP4, WebM, or MOV.'));
    };
    video.src = objectUrl;
  });
}

export function TalentCreatorPortal({
  onFeedUpdated,
}: {
  onFeedUpdated: () => void;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  // Auth forms
  const [authMode, setAuthMode] = useState<AuthMode>('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Creator');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Creator dashboard
  const [dashTab, setDashTab] = useState<DashTab>('upload');
  const [creator, setCreator] = useState<TalentCreator | null>(null);
  const [myPosts, setMyPosts] = useState<TalentPost[]>([]);
  const [dashNotice, setDashNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Upload post form
  const [mediaType, setMediaType] = useState<'video' | 'photo' | 'youtube'>('video');
  const [postTitle, setPostTitle] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [postFile, setPostFile] = useState<File | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [videoDurationError, setVideoDurationError] = useState<string | null>(null);
  const [checkingDuration, setCheckingDuration] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [publishing, setPublishing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Live Team Chat
  const [chatMessages, setChatMessages] = useState<TalentChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const loadCreatorWorkspace = useCallback(async (activeSession: Session) => {
    const user = activeSession.user;
    const metaProfile = user.user_metadata?.talent_profile as TalentCreator | undefined;
    const fallbackCreator: TalentCreator = metaProfile || {
      id: user.id,
      email: (user.email || '').toLowerCase(),
      fullName: String(user.user_metadata?.full_name || user.email?.split('@')[0] || 'Creator'),
      phone: user.user_metadata?.phone ? String(user.user_metadata.phone) : undefined,
      category: 'Creator',
      authProvider: 'email',
      status: 'approved',
      submittedAt: user.created_at || new Date().toISOString(),
      referralCode: `TU-${user.id.slice(0, 5).toUpperCase()}`,
      referralCount: 0,
      level: 'Starter',
    };
    setCreator(fallbackCreator);

    try {
      const apiRes = await fetch('/api/talent/me', {
        headers: { Authorization: `Bearer ${activeSession.access_token}` },
      });
      if (apiRes.ok) {
        const data = (await apiRes.json()) as {
          creator?: TalentCreator | null;
          posts?: TalentPost[];
        };
        if (data.creator) setCreator(data.creator);
        if (Array.isArray(data.posts)) setMyPosts(data.posts);
        return;
      }
    } catch {
      // Fall through to direct Supabase lookup
    }

    const supaData = await fetchMyTalentFromSupabase(user);
    if (supaData.creator) setCreator(supaData.creator);
    if (supaData.posts.length > 0) setMyPosts(supaData.posts);
  }, []);

  const loadChat = useCallback(async (accessToken: string, silent = false) => {
    if (!silent) setChatLoading(true);
    const msgs = await fetchTalentChatMessages(accessToken);
    setChatMessages(msgs);
    if (!silent) setChatLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthLoading(false);
      if (data.session) {
        void loadCreatorWorkspace(data.session);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
      if (nextSession) {
        void loadCreatorWorkspace(nextSession);
      } else {
        setCreator(null);
        setMyPosts([]);
        setChatMessages([]);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadCreatorWorkspace]);

  // Poll live chat every 4s while signed in on chat tab
  useEffect(() => {
    if (!session || dashTab !== 'chat') return;
    void loadChat(session.access_token);
    const interval = window.setInterval(() => {
      void loadChat(session.access_token, true);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [session, dashTab, loadChat]);

  useEffect(() => {
    if (dashTab === 'chat' && chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages.length, dashTab]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (trimmedPhone.replace(/\D/g, '').length < 6) {
      setAuthError('Please enter a valid phone number.');
      return;
    }
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Password and Confirm Password do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const backendResult = await signupTalentViaBackend({
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        password,
        category,
      });

      if (backendResult.ok) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) {
          setAuthSuccess(
            'Account created! A welcome email from no-reply GRSEI has been sent. Please sign in below.'
          );
          setAuthMode('login');
        } else {
          setPassword('');
          setConfirmPassword('');
          setDashNotice({
            type: 'ok',
            text: 'Welcome to GRSEI Talent Unbound! A welcome email from no-reply GRSEI has been sent, and our team has been notified.',
          });
        }
        return;
      }

      if (backendResult.alreadyRegistered) {
        setAuthError(backendResult.error || 'This email is already registered. Please log in.');
        return;
      }

      if (!backendResult.fallbackRequired) {
        setAuthError(backendResult.error || 'Unable to create your account right now.');
        return;
      }

      // Direct Supabase fallback if backend route unavailable
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            phone: trimmedPhone,
          },
        },
      });
      if (signUpErr) {
        setAuthError(signUpErr.message);
        return;
      }

      if (signUpData.user && signUpData.session) {
        const saved = await saveTalentProfileToSupabase(
          signUpData.user,
          { fullName: trimmedName, phone: trimmedPhone, category },
          null
        );
        setCreator(saved.creator);
        void fetch('/api/talent/notify', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${signUpData.session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fullName: trimmedName,
            phone: trimmedPhone,
            category,
            referralCode: saved.creator.referralCode,
          }),
        }).catch(() => undefined);
        setPassword('');
        setConfirmPassword('');
        setDashNotice({
          type: 'ok',
          text: 'Welcome to GRSEI Talent Unbound! Your creator account is ready.',
        });
      } else {
        setAuthSuccess(
          'Account created! Please check your email inbox to confirm your address, then log in.'
        );
        setAuthMode('login');
      }
    } catch {
      setAuthError('Network error while creating your account. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      setPassword('');
    } catch {
      setAuthError('Unable to sign in right now. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Please enter the email address connected to your account.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/talent-unbound#creator-portal`,
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      setAuthSuccess(
        `Password reset link sent to ${trimmedEmail}. Please check your inbox and spam folder.`
      );
    } catch {
      setAuthError('Unable to send reset email right now.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (newPassword.length < 8) {
      setAuthError('New password must be at least 8 characters long.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setAuthError(error.message);
        return;
      }
      setIsRecoveryMode(false);
      setNewPassword('');
      setDashNotice({ type: 'ok', text: 'Your password has been updated successfully.' });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setDashNotice(null);
    setAuthMode('login');
  };

  const handleSelectPostFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setVideoDuration(null);
    setVideoDurationError(null);
    setPostFile(file);

    if (!file) return;
    if (mediaType === 'video') {
      if (file.size > 50 * 1024 * 1024) {
        setVideoDurationError('Video file exceeds 50MB limit. Please choose a smaller clip.');
        setPostFile(null);
        return;
      }
      setCheckingDuration(true);
      try {
        const dur = await measureVideoDuration(file);
        setVideoDuration(dur);
        if (dur < 15) {
          setVideoDurationError(
            `This video is ${formatSeconds(dur)} (${Math.round(dur)}s). Minimum allowed length is 15 seconds.`
          );
        } else if (dur > 60) {
          setVideoDurationError(
            `This video is ${formatSeconds(dur)} (${Math.round(dur)}s). Maximum allowed length is 60 seconds (1 minute).`
          );
        }
      } catch (err) {
        setVideoDurationError((err as Error).message);
      } finally {
        setCheckingDuration(false);
      }
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !creator) return;
    setDashNotice(null);

    if (!postTitle.trim()) {
      setDashNotice({ type: 'err', text: 'Please enter a title for your post.' });
      return;
    }

    if (mediaType === 'video') {
      if (!postFile) {
        setDashNotice({ type: 'err', text: 'Please select a short video file (15s – 60s).' });
        return;
      }
      if (checkingDuration) {
        setDashNotice({ type: 'err', text: 'Still checking video length. Please wait a second.' });
        return;
      }
      if (videoDuration === null || videoDuration < 15 || videoDuration > 60) {
        setDashNotice({
          type: 'err',
          text:
            videoDurationError ||
            'Shorts videos must be at least 15 seconds and at most 60 seconds (1 minute).',
        });
        return;
      }
    }

    if (mediaType === 'photo' && !postFile) {
      setDashNotice({ type: 'err', text: 'Please select a photo file to upload.' });
      return;
    }

    if (mediaType === 'youtube' && !isSafeHttpUrl(youtubeUrl.trim())) {
      setDashNotice({ type: 'err', text: 'Please paste a valid YouTube link (https://...).' });
      return;
    }

    setPublishing(true);
    try {
      let finalMediaUrl = youtubeUrl.trim();

      if ((mediaType === 'video' || mediaType === 'photo') && postFile) {
        // Upload through the authenticated Worker route only. Do not fall back
        // to direct client-side Storage writes, which could bypass creator approval.
        let uploadRes: Response;
        try {
          uploadRes = await fetch('/api/talent/upload', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              'Content-Type': postFile.type || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
            },
            body: postFile,
          });
        } catch {
          setDashNotice({
            type: 'err',
            text: 'Secure upload service is unavailable. Please try again later.',
          });
          return;
        }

        const uploadData = (await uploadRes.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
        };
        if (!uploadRes.ok || !uploadData.url) {
          setDashNotice({
            type: 'err',
            text: uploadData.error || 'Secure upload failed. Please try again.',
          });
          return;
        }
        finalMediaUrl = uploadData.url;
      }

      let createdPost: TalentPost | null = null;
      try {
        const res = await fetch('/api/talent/posts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: postTitle.trim(),
            caption: postCaption.trim(),
            mediaType,
            mediaUrl: finalMediaUrl,
            ...(mediaType === 'youtube' ? { youtubeUrl: finalMediaUrl } : {}),
            ...(mediaType === 'video' && videoDuration !== null
              ? { durationSeconds: Math.round(videoDuration) }
              : {}),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { post?: TalentPost };
          createdPost = data.post || null;
        } else {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          if (res.status === 400 || res.status === 403) {
            setDashNotice({
              type: 'err',
              text: errData.error || 'Could not publish this post.',
            });
            return;
          }
        }
      } catch {
        // Fallback to direct Supabase insert
      }

      if (!createdPost) {
        const supaPost = await createTalentPostInSupabase(creator, {
          title: postTitle.trim(),
          caption: postCaption.trim(),
          mediaType,
          mediaUrl: finalMediaUrl,
          youtubeUrl: mediaType === 'youtube' ? finalMediaUrl : undefined,
        });
        if (supaPost.error || !supaPost.post) {
          setDashNotice({
            type: 'err',
            text: supaPost.error || 'Could not save post. Please try again.',
          });
          return;
        }
        createdPost = supaPost.post;
      }

      setMyPosts((prev) => [createdPost!, ...prev]);
      setPostTitle('');
      setPostCaption('');
      setPostFile(null);
      setVideoDuration(null);
      setVideoDurationError(null);
      setYoutubeUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setDashNotice({
        type: 'ok',
        text: 'Published! Your post is now live on GRSEI Talent Unbound.',
      });
      onFeedUpdated();
    } finally {
      setPublishing(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!session) return;
    let deleted = false;
    try {
      const res = await fetch(`/api/talent/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) deleted = true;
    } catch {
      // Fallback
    }
    if (!deleted) {
      deleted = await deleteTalentPostInSupabase(postId);
    }
    if (deleted) {
      setMyPosts((prev) => prev.filter((p) => p.id !== postId));
      setDashNotice({ type: 'ok', text: 'Post removed.' });
      onFeedUpdated();
    } else {
      setDashNotice({ type: 'err', text: 'Could not delete post right now.' });
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !creator) return;
    const text = chatDraft.trim();
    if (!text) return;
    setSendingChat(true);
    setChatDraft('');
    const result = await sendTalentChatMessage(
      session.access_token,
      text,
      creator.stageName?.trim() || creator.fullName
    );
    if (result.ok && result.message) {
      setChatMessages((prev) => [...prev, result.message!]);
    } else {
      setChatDraft(text);
      setDashNotice({ type: 'err', text: result.error || 'Could not send chat message.' });
    }
    setSendingChat(false);
  };

  if (authLoading) {
    return (
      <section id="creator-portal" className="py-12 bg-[#FAF8F5] border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-slate-600">
          Loading Talent Unbound portal...
        </div>
      </section>
    );
  }

  return (
    <section
      id="creator-portal"
      className="scroll-mt-24 py-14 sm:py-20 bg-[#FAF8F5] border-b border-slate-200"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {session && isRecoveryMode ? (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">
                Set New Password
              </h2>
              <p className="text-sm text-slate-600">
                Choose a new password for {session.user.email}.
              </p>
            </div>
            {authError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {authError}
              </div>
            )}
            <form onSubmit={handleCompleteRecovery} className="space-y-4">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min. 8 characters)"
                  className="w-full px-3.5 py-2.5 pr-11 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0A2240] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
              >
                {authSubmitting ? 'Saving...' : 'Update Password'}
              </button>
            </form>
          </div>
        ) : !session ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Intro */}
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#15803D]">
                Open Creator Portal
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2240] leading-tight">
                Join Talent Unbound &amp; Share Your Voice.
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Anyone can register in seconds using email, phone number, and password. Log into your creator dashboard to post <strong>15–60 second Shorts</strong>, photos, and chat live with the GRSEI team.
              </p>
              <div className="space-y-3 pt-2 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <Film className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-[#0A2240]">Shorts Videos (15s – 60s):</strong> Upload vertical or horizontal clips up to 1 minute directly from your phone.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <MessageSquare className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-[#0A2240]">Live Team Chat:</strong> Reach the GRSEI team directly inside your dashboard whenever you need support.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#0072CE] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-[#0A2240]">Instant Welcome Email:</strong> You receive a confirmation message from <em>no-reply GRSEI</em> as soon as you join.
                  </span>
                </div>
              </div>
            </div>

            {/* Right Auth Card */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50">
                {(
                  [
                    { id: 'register', label: 'Create Account' },
                    { id: 'login', label: 'Login' },
                    { id: 'forgot', label: 'Forgot Password' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setAuthMode(tab.id);
                      setAuthError(null);
                      setAuthSuccess(null);
                    }}
                    className={`py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                      authMode === tab.id
                        ? 'border-[#0A2240] text-[#0A2240] bg-white'
                        : 'border-transparent text-slate-500 hover:text-[#0A2240]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                {authError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{authError}</span>
                  </div>
                )}
                {authSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{authSuccess}</span>
                  </div>
                )}

                {authMode === 'register' && (
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="tu-fullname" className="block text-xs font-semibold text-slate-700">
                          Full Name *
                        </label>
                        <input
                          id="tu-fullname"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="tu-phone" className="block text-xs font-semibold text-slate-700">
                          Phone Number *
                        </label>
                        <input
                          id="tu-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+257 ..."
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="tu-email" className="block text-xs font-semibold text-slate-700">
                          Email Address *
                        </label>
                        <input
                          id="tu-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="tu-category" className="block text-xs font-semibold text-slate-700">
                          Talent Focus (Optional)
                        </label>
                        <select
                          id="tu-category"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:border-[#0A2240] focus:outline-none"
                        >
                          {CREATOR_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="tu-password" className="block text-xs font-semibold text-slate-700">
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
                            placeholder="Minimum 8 characters"
                            className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0A2240] cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="tu-confirm-password" className="block text-xs font-semibold text-slate-700">
                          Confirm Password *
                        </label>
                        <div className="relative">
                          <input
                            id="tu-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            minLength={8}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat your password"
                            className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0A2240] cursor-pointer"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                    >
                      {authSubmitting ? 'Creating Account...' : 'Create Free Creator Account'}
                    </button>
                  </form>
                )}

                {authMode === 'login' && (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="tu-login-email" className="block text-xs font-semibold text-slate-700">
                        Email Address
                      </label>
                      <input
                        id="tu-login-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="tu-login-password" className="block text-xs font-semibold text-slate-700">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('forgot');
                            setAuthError(null);
                          }}
                          className="text-xs font-semibold text-[#0072CE] hover:underline cursor-pointer"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="tu-login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0A2240] cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#0A2240] hover:bg-[#12335D] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                    >
                      {authSubmitting ? 'Signing In...' : 'Sign In to Dashboard'}
                    </button>
                  </form>
                )}

                {authMode === 'forgot' && (
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <p className="text-sm text-slate-600 flex items-start gap-2">
                      <KeyRound className="w-4 h-4 text-[#0072CE] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Enter the email you registered with. We&apos;ll send you a secure password reset link right away.
                      </span>
                    </p>
                    <div className="space-y-1.5">
                      <label htmlFor="tu-reset-email" className="block text-xs font-semibold text-slate-700">
                        Email Address
                      </label>
                      <input
                        id="tu-reset-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                    >
                      {authSubmitting ? 'Sending Reset Link...' : 'Send Password Reset Link'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Signed-in Creator Dashboard */
          <div className="space-y-6">
            {/* Profile Banner */}
            <div className="bg-[#0A2240] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <UserCircle2 className="w-7 h-7 text-[#FDE68A]" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FDE68A]">
                    Talent Unbound Creator Dashboard
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-white">
                    Welcome, {creator?.fullName || session.user.email}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      {creator?.email || session.user.email}
                    </span>
                    {creator?.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        {creator.phone}
                      </span>
                    )}
                    <span className="font-mono text-emerald-300">
                      Code: {creator?.referralCode}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white border border-white/25 bg-white/10 hover:bg-white/20 rounded-lg self-start md:self-auto cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>

            {dashNotice && (
              <div
                className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
                  dashNotice.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                <span className="flex items-center gap-2">
                  {dashNotice.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{dashNotice.text}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setDashNotice(null)}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Sub-Tabs */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="flex flex-wrap border-b border-slate-200 bg-slate-50">
                {(
                  [
                    { id: 'upload', label: 'Post Short Video / Photo', icon: Upload },
                    { id: 'posts', label: `My Posts (${myPosts.length})`, icon: Film },
                    { id: 'chat', label: 'Live Team Chat', icon: MessageSquare },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDashTab(t.id)}
                      className={`inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                        dashTab === t.id
                          ? 'border-[#15803D] text-[#0A2240] bg-white'
                          : 'border-transparent text-slate-600 hover:text-[#0A2240]'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-6 sm:p-8">
                {dashTab === 'upload' && (
                  <form onSubmit={handlePublishPost} className="max-w-2xl space-y-5">
                    <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                      {(
                        [
                          { id: 'video', label: 'Short Video (15–60s)', icon: Film },
                          { id: 'photo', label: 'Photo', icon: ImageIcon },
                          { id: 'youtube', label: 'YouTube Link', icon: Youtube },
                        ] as const
                      ).map((m) => {
                        const Icon = m.icon;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setMediaType(m.id);
                              setPostFile(null);
                              setVideoDuration(null);
                              setVideoDurationError(null);
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                              mediaType === m.id
                                ? 'bg-[#0A2240] text-white shadow-sm'
                                : 'text-slate-600 hover:text-[#0A2240]'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span className="truncate">{m.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="post-title" className="block text-xs font-semibold text-slate-700">
                        Title *
                      </label>
                      <input
                        id="post-title"
                        type="text"
                        required
                        maxLength={140}
                        value={postTitle}
                        onChange={(e) => setPostTitle(e.target.value)}
                        placeholder={
                          mediaType === 'video'
                            ? 'e.g. Giharo Youth Freestyle Football'
                            : 'Give your post a clear title'
                        }
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                      />
                    </div>

                    {mediaType === 'youtube' ? (
                      <div className="space-y-1.5">
                        <label htmlFor="post-youtube" className="block text-xs font-semibold text-slate-700">
                          YouTube URL *
                        </label>
                        <input
                          id="post-youtube"
                          type="url"
                          required
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          placeholder="https://youtube.com/watch?v=..."
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <label htmlFor="post-file" className="block text-xs font-semibold text-slate-700">
                          {mediaType === 'video'
                            ? 'Upload Short Video (Minimum 15s, Maximum 60s / 1 minute, max 50MB) *'
                            : 'Upload Photo (JPG, PNG, WebP) *'}
                        </label>
                        <input
                          ref={fileInputRef}
                          id="post-file"
                          type="file"
                          accept={mediaType === 'video' ? 'video/mp4,video/webm,video/quicktime,video/*' : 'image/*'}
                          onChange={(e) => void handleSelectPostFile(e)}
                          className="w-full text-sm text-slate-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0A2240] file:text-white hover:file:bg-[#12335D] cursor-pointer"
                        />
                        {mediaType === 'video' && (
                          <div className="text-xs space-y-1">
                            <p className="inline-flex items-center gap-1.5 text-slate-500">
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Only videos between 15 seconds and 1 minute (60s) are accepted.</span>
                            </p>
                            {checkingDuration && (
                              <p className="text-[#0072CE] font-medium">Checking video duration...</p>
                            )}
                            {videoDuration !== null && !videoDurationError && (
                              <p className="text-emerald-700 font-semibold flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>
                                  Duration detected: {formatSeconds(videoDuration)} ({Math.round(videoDuration)}s) — Ready to post!
                                </span>
                              </p>
                            )}
                            {videoDurationError && (
                              <p className="text-red-600 font-semibold flex items-center gap-1.5">
                                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                                <span>{videoDurationError}</span>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="post-caption" className="block text-xs font-semibold text-slate-700">
                        Caption / Story (Optional)
                      </label>
                      <textarea
                        id="post-caption"
                        rows={3}
                        maxLength={1000}
                        value={postCaption}
                        onChange={(e) => setPostCaption(e.target.value)}
                        placeholder="Share the story behind your video or photo..."
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={
                        publishing ||
                        checkingDuration ||
                        (mediaType === 'video' && Boolean(videoDurationError))
                      }
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>{publishing ? 'Publishing...' : 'Publish to Talent Unbound'}</span>
                    </button>
                  </form>
                )}

                {dashTab === 'posts' && (
                  <div className="space-y-4">
                    {myPosts.length === 0 ? (
                      <div className="text-center py-10 text-sm text-slate-600 space-y-3">
                        <p>You haven&apos;t posted any Shorts or photos yet.</p>
                        <button
                          type="button"
                          onClick={() => setDashTab('upload')}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#0A2240] rounded-lg cursor-pointer"
                        >
                          Upload Your First Short (15–60s)
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {myPosts.map((post) => (
                          <div
                            key={post.id}
                            className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col"
                          >
                            <div className="aspect-[4/3] bg-slate-900 relative overflow-hidden">
                              {post.mediaType === 'video' ? (
                                <video
                                  src={post.mediaUrl}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full h-full object-cover"
                                />
                              ) : post.mediaType === 'photo' ? (
                                <img
                                  src={post.mediaUrl}
                                  alt={post.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white text-xs">
                                  YouTube Video
                                </div>
                              )}
                            </div>
                            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0072CE]">
                                  {post.mediaType === 'video'
                                    ? `Short Video${post.durationSeconds ? ` · ${post.durationSeconds}s` : ''}`
                                    : post.mediaType}
                                </p>
                                <h3 className="font-serif text-base font-semibold text-[#0A2240] mt-0.5 line-clamp-2">
                                  {post.title}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleDeletePost(post.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline self-start cursor-pointer"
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

                {dashTab === 'chat' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[#0A2240]">
                          Live Chat With the GRSEI Team
                        </h3>
                        <p className="text-xs text-slate-500">
                          Ask questions, request support, or share updates directly with our team. Updates automatically every few seconds.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadChat(session.access_token)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Refresh</span>
                      </button>
                    </div>

                    <div className="h-80 overflow-y-auto bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-3">
                      {chatLoading ? (
                        <p className="text-xs text-slate-500 text-center py-10">
                          Loading conversation...
                        </p>
                      ) : chatMessages.length === 0 ? (
                        <div className="text-center py-14 space-y-1 text-sm text-slate-500">
                          <MessageSquare className="w-7 h-7 mx-auto text-slate-400" aria-hidden="true" />
                          <p>Say hello to the GRSEI team below!</p>
                        </div>
                      ) : (
                        chatMessages.map((msg) => {
                          const isMine = msg.senderRole === 'creator';
                          return (
                            <div
                              key={msg.id}
                              className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                                  isMine
                                    ? 'bg-[#0A2240] text-white rounded-br-sm'
                                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                                }`}
                              >
                                <p
                                  className={`text-[11px] font-semibold mb-0.5 ${
                                    isMine ? 'text-[#FDE68A]' : 'text-[#15803D]'
                                  }`}
                                >
                                  {isMine ? 'You' : 'GRSEI Team'}
                                </p>
                                <p className="whitespace-pre-wrap break-words leading-relaxed">
                                  {msg.message}
                                </p>
                                <p
                                  className={`text-[10px] mt-1 ${
                                    isMine ? 'text-slate-300' : 'text-slate-400'
                                  }`}
                                >
                                  {new Date(msg.createdAt).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={chatBottomRef} />
                    </div>

                    <form onSubmit={handleSendChat} className="flex items-center gap-2.5">
                      <input
                        type="text"
                        value={chatDraft}
                        onChange={(e) => setChatDraft(e.target.value)}
                        maxLength={1500}
                        placeholder="Write a message to the GRSEI team..."
                        className="flex-1 px-4 py-3 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingChat || !chatDraft.trim()}
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-xl cursor-pointer"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
