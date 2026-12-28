import type { User } from '@supabase/supabase-js';
import {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  STORAGE_BUCKET,
  supabase,
  getMediaPublicUrl,
  isSafeHttpUrl,
} from './supabase';
import type {
  AdminEcosystemData,
  AdminPeerThread,
  TalentChatMessage,
  TalentChatThread,
  TalentComment,
  TalentCreator,
  TalentLevel,
  TalentLiveEvent,
  TalentLiveRoom,
  TalentPeerMessage,
  TalentPeerThread,
  TalentPost,
  TalentPublicProfile,
  TalentSound,
  TalentSponsoredAd,
  TalentAdRequest,
  TalentStudioStatus,
} from '../types';

export const TALENT_CREATORS_TABLE = 'talent_creators';
export const TALENT_POSTS_TABLE = 'talent_posts';

export interface AuthProviderStatus {
  email: boolean;
  google: boolean;
  facebook: boolean;
  mailerAutoconfirm: boolean;
  loaded: boolean;
}

export interface FeaturedCreatorSummary {
  id: string;
  displayName: string;
  category: string;
  level: TalentLevel;
  referralCount: number;
  socialLink1: string;
  socialLink2: string;
}

export interface InvitedFriendSummary {
  id: string;
  name: string;
  category: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

export function isBackendUnavailableStatus(status: number): boolean {
  return status === 404 || status === 405 || status === 502 || status === 503;
}

export function normalizeSocialUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z0-9.-]+\.[a-z]{2,}(\/.*|\?.*)?$/i.test(trimmed)
    ? `https://${trimmed}`
    : '';
  if (!withProtocol || !isSafeHttpUrl(withProtocol)) {
    return '';
  }
  return withProtocol;
}

export interface TalentSignupPayload {
  fullName: string;
  phone: string;
  stageName?: string;
  email: string;
  password: string;
  category?: string;
  bio?: string;
  socialLink1?: string;
  socialLink2?: string;
  referredByCode?: string;
}

export interface TalentSignupApiResult {
  ok: boolean;
  fallbackRequired?: boolean;
  alreadyRegistered?: boolean;
  autoConfirmed?: boolean;
  creator?: TalentCreator;
  error?: string;
}

export async function signupTalentViaBackend(
  payload: TalentSignupPayload
): Promise<TalentSignupApiResult> {
  try {
    const res = await fetch('/api/talent/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      autoConfirmed?: boolean;
      creator?: TalentCreator;
      error?: string;
      code?: string;
    };

    if (res.ok && data.ok) {
      return {
        ok: true,
        autoConfirmed: Boolean(data.autoConfirmed),
        creator: data.creator,
      };
    }

    if (
      isBackendUnavailableStatus(res.status) ||
      data.code === 'SIGNUP_ADMIN_NOT_CONFIGURED' ||
      data.code === 'NODE_BACKEND_REQUIRED'
    ) {
      return { ok: false, fallbackRequired: true };
    }

    if (res.status === 409 || data.code === 'ALREADY_REGISTERED') {
      return {
        ok: false,
        alreadyRegistered: true,
        error:
          data.error ||
          'This email is already registered. Please switch to "Creator Login" to sign in.',
      };
    }

    return {
      ok: false,
      error: data.error || 'Unable to create your creator account right now.',
    };
  } catch {
    return { ok: false, fallbackRequired: true };
  }
}

export function computeTalentLevel(referralCount: number): TalentLevel {
  if (referralCount >= 6) return 'Level 3: Gold';
  if (referralCount >= 3) return 'Level 2: Silver';
  if (referralCount >= 1) return 'Level 1: Bronze';
  return 'Starter';
}

export function generateClientReferralCode(fullName: string): string {
  const prefix =
    fullName
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'TU';
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TU-${prefix}${rand}`;
}

export async function fetchAuthProviderStatus(): Promise<AuthProviderStatus> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
    });
    if (!res.ok) {
      return {
        email: true,
        google: false,
        facebook: false,
        mailerAutoconfirm: false,
        loaded: false,
      };
    }
    const json = (await res.json()) as {
      external?: Record<string, boolean>;
      mailer_autoconfirm?: boolean;
    };
    return {
      email: json.external?.email !== false,
      google: Boolean(json.external?.google),
      facebook: Boolean(json.external?.facebook),
      mailerAutoconfirm: Boolean(json.mailer_autoconfirm),
      loaded: true,
    };
  } catch {
    return {
      email: true,
      google: false,
      facebook: false,
      mailerAutoconfirm: false,
      loaded: false,
    };
  }
}

interface DbCreatorRow {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  stage_name?: string | null;
  category: string;
  bio?: string | null;
  auth_provider?: string | null;
  social_link_1?: string | null;
  social_link_2?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  submitted_at: string;
  reviewed_at?: string | null;
  referral_code: string;
  referred_by_code?: string | null;
  referral_count?: number | null;
  level?: string | null;
}

interface DbPostRow {
  id: string;
  creator_id: string;
  creator_name: string;
  creator_category: string;
  creator_level: string;
  title: string;
  caption?: string | null;
  media_type: 'photo' | 'video' | 'youtube';
  media_url: string;
  youtube_url?: string | null;
  duration_seconds?: number | null;
  published: boolean;
  created_at: string;
}

function mapCreatorRow(row: DbCreatorRow): TalentCreator {
  const providerRaw = (row.auth_provider || 'email').toLowerCase();
  const authProvider: 'google' | 'facebook' | 'email' =
    providerRaw === 'google' ? 'google' : providerRaw === 'facebook' ? 'facebook' : 'email';
  const count = Number(row.referral_count) || 0;
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone || undefined,
    stageName: row.stage_name || undefined,
    category: row.category || 'Creator',
    bio: row.bio || undefined,
    authProvider,
    socialLink1: row.social_link_1 || undefined,
    socialLink2: row.social_link_2 || undefined,
    status: row.status || 'approved',
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at || undefined,
    referralCode: row.referral_code,
    referredByCode: row.referred_by_code || undefined,
    referralCount: count,
    level: (row.level as TalentLevel) || computeTalentLevel(count),
  };
}

function mapPostRow(row: DbPostRow): TalentPost {
  return {
    id: row.id,
    creatorId: row.creator_id,
    creatorName: row.creator_name,
    creatorCategory: row.creator_category,
    creatorLevel: (row.creator_level as TalentLevel) || 'Starter',
    title: row.title,
    caption: row.caption || '',
    mediaType: row.media_type,
    mediaUrl: row.media_url,
    youtubeUrl: row.youtube_url || undefined,
    durationSeconds:
      row.duration_seconds !== null && row.duration_seconds !== undefined
        ? Number(row.duration_seconds)
        : undefined,
    published: Boolean(row.published),
    createdAt: row.created_at,
  };
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    (err.message || '').includes('does not exist') ||
    (err.message || '').includes('Could not find the table')
  );
}

export async function fetchTalentFeedFromSupabase(): Promise<{
  posts: TalentPost[];
  featuredCreators: FeaturedCreatorSummary[];
} | null> {
  try {
    const [creatorsRes, postsRes] = await Promise.all([
      supabase
        .from(TALENT_CREATORS_TABLE)
        .select('*')
        .eq('status', 'approved')
        .order('submitted_at', { ascending: false }),
      supabase
        .from(TALENT_POSTS_TABLE)
        .select('*')
        .eq('published', true)
        .order('created_at', { ascending: false }),
    ]);

    if (creatorsRes.error || postsRes.error) {
      return null;
    }

    const creators = ((creatorsRes.data as DbCreatorRow[]) || []).map(mapCreatorRow);
    const posts = ((postsRes.data as DbPostRow[]) || []).map(mapPostRow);

    const featuredCreators: FeaturedCreatorSummary[] = creators.map((c) => ({
      id: c.id,
      displayName: c.stageName?.trim() || c.fullName,
      category: c.category,
      level: c.level,
      referralCount: c.referralCount,
      socialLink1: c.socialLink1 || '',
      socialLink2: c.socialLink2 || '',
    }));

    return { posts, featuredCreators };
  } catch {
    return null;
  }
}

export async function fetchMyTalentFromSupabase(user: User): Promise<{
  creator: TalentCreator | null;
  posts: TalentPost[];
  invitedFriends: InvitedFriendSummary[];
  tablesReady: boolean;
}> {
  const metadataProfile = user.user_metadata?.talent_profile as TalentCreator | undefined;

  try {
    const { data: creatorRow, error: creatorErr } = await supabase
      .from(TALENT_CREATORS_TABLE)
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (creatorErr && isMissingTableError(creatorErr)) {
      return {
        creator: metadataProfile || null,
        posts: [],
        invitedFriends: [],
        tablesReady: false,
      };
    }

    if (!creatorRow) {
      return {
        creator: metadataProfile || null,
        posts: [],
        invitedFriends: [],
        tablesReady: !creatorErr,
      };
    }

    const creator = mapCreatorRow(creatorRow as DbCreatorRow);
    const [postsRes, friendsRes] = await Promise.all([
      supabase
        .from(TALENT_POSTS_TABLE)
        .select('*')
        .eq('creator_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from(TALENT_CREATORS_TABLE)
        .select('id, full_name, stage_name, category, status, submitted_at')
        .eq('referred_by_code', creator.referralCode),
    ]);

    const posts = postsRes.error
      ? []
      : ((postsRes.data as DbPostRow[]) || []).map(mapPostRow);
    const invitedFriends: InvitedFriendSummary[] = friendsRes.error
      ? []
      : ((friendsRes.data as Array<{
          id: string;
          full_name: string;
          stage_name?: string | null;
          category: string;
          status: 'pending' | 'approved' | 'rejected';
          submitted_at: string;
        }>) || []
        ).map((f) => ({
          id: f.id,
          name: f.stage_name?.trim() || f.full_name,
          category: f.category,
          status: f.status,
          submittedAt: f.submitted_at,
        }));

    return {
      creator: {
        ...creator,
        referralCount: invitedFriends.filter((f) => f.status !== 'rejected').length || creator.referralCount,
        level: computeTalentLevel(
          invitedFriends.filter((f) => f.status !== 'rejected').length || creator.referralCount
        ),
      },
      posts,
      invitedFriends,
      tablesReady: true,
    };
  } catch {
    return {
      creator: metadataProfile || null,
      posts: [],
      invitedFriends: [],
      tablesReady: false,
    };
  }
}

export async function saveTalentProfileToSupabase(
  user: User,
  payload: {
    fullName: string;
    phone?: string;
    stageName?: string;
    category?: string;
    bio?: string;
    socialLink1?: string;
    socialLink2?: string;
    referredByCode?: string;
  },
  existingCreator: TalentCreator | null
): Promise<{
  creator: TalentCreator;
  isNew: boolean;
  savedToTable: boolean;
  error?: string;
}> {
  const rawProvider = String(user.app_metadata?.provider || 'email').toLowerCase();
  const authProvider: 'google' | 'facebook' | 'email' =
    rawProvider === 'google' ? 'google' : rawProvider === 'facebook' ? 'facebook' : 'email';

  const isNew = !existingCreator;
  const referralCode =
    existingCreator?.referralCode || generateClientReferralCode(payload.fullName);

  const creatorObj: TalentCreator = {
    id: user.id,
    email: (user.email || '').toLowerCase(),
    fullName: payload.fullName,
    phone: payload.phone || existingCreator?.phone || undefined,
    stageName: payload.stageName || undefined,
    category: payload.category || 'Creator',
    bio: payload.bio ? payload.bio.slice(0, 600) : undefined,
    avatarUrl: existingCreator?.avatarUrl,
    coverUrl: existingCreator?.coverUrl,
    authProvider,
    socialLink1: payload.socialLink1 || existingCreator?.socialLink1 || undefined,
    socialLink2: payload.socialLink2 || existingCreator?.socialLink2 || undefined,
    status: existingCreator?.status === 'rejected' ? 'rejected' : 'approved',
    submittedAt: existingCreator?.submittedAt || new Date().toISOString(),
    reviewedAt: existingCreator?.reviewedAt,
    referralCode,
    referredByCode: existingCreator?.referredByCode || payload.referredByCode || undefined,
    referralCount: existingCreator?.referralCount || 0,
    level: existingCreator?.level || 'Starter',
  };

  // Always persist a backup copy in authenticated user_metadata
  const { error: metaError } = await supabase.auth.updateUser({
    data: {
      full_name: payload.fullName,
      phone: creatorObj.phone || null,
      talent_profile: creatorObj,
      talent_profile_draft: null,
    },
  });

  // Also upsert into Supabase talent_creators table if provisioned
  const dbRow = {
    id: creatorObj.id,
    email: creatorObj.email,
    full_name: creatorObj.fullName,
    stage_name: creatorObj.stageName || null,
    category: creatorObj.category,
    bio: creatorObj.bio || null,
    auth_provider: creatorObj.authProvider,
    social_link_1: creatorObj.socialLink1 || '',
    social_link_2: creatorObj.socialLink2 || '',
    status: creatorObj.status,
    submitted_at: creatorObj.submittedAt,
    referral_code: creatorObj.referralCode,
    referred_by_code: creatorObj.referredByCode || null,
    referral_count: creatorObj.referralCount,
    level: creatorObj.level,
  };

  const { error: tableError } = await supabase
    .from(TALENT_CREATORS_TABLE)
    .upsert(dbRow, { onConflict: 'id' });

  if (!tableError) {
    return { creator: creatorObj, isNew, savedToTable: true };
  }

  if (isMissingTableError(tableError)) {
    return {
      creator: creatorObj,
      isNew,
      savedToTable: false,
      error: metaError?.message,
    };
  }

  return {
    creator: creatorObj,
    isNew,
    savedToTable: false,
    error: tableError.message || metaError?.message,
  };
}

function inferTalentMimeType(file: File): string | undefined {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return undefined;
}

export async function uploadTalentMediaToSupabase(
  userId: string,
  file: File
): Promise<{ url: string | null; error: string | null }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `talent-unbound/${userId}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: inferTalentMimeType(file),
  });

  if (error) {
    return { url: null, error: error.message };
  }

  return { url: getMediaPublicUrl(objectPath), error: null };
}

export async function createTalentPostInSupabase(
  creator: TalentCreator,
  payload: {
    title: string;
    caption: string;
    mediaType: 'photo' | 'video' | 'youtube';
    mediaUrl: string;
    youtubeUrl?: string;
  }
): Promise<{ post: TalentPost | null; error: string | null }> {
  const row = {
    creator_id: creator.id,
    creator_name: creator.stageName?.trim() || creator.fullName,
    creator_category: creator.category,
    creator_level: creator.level,
    title: payload.title,
    caption: payload.caption,
    media_type: payload.mediaType,
    media_url: payload.mediaUrl,
    youtube_url: payload.youtubeUrl || null,
    published: true,
  };

  const { data, error } = await supabase
    .from(TALENT_POSTS_TABLE)
    .insert([row])
    .select('*')
    .single();

  if (error || !data) {
    return { post: null, error: error?.message || 'Unable to save post to Supabase.' };
  }

  return { post: mapPostRow(data as DbPostRow), error: null };
}

export async function deleteTalentPostInSupabase(postId: string): Promise<boolean> {
  const { error } = await supabase.from(TALENT_POSTS_TABLE).delete().eq('id', postId);
  return !error;
}

export async function fetchAllTalentAdminFromSupabase(): Promise<{
  creators: TalentCreator[];
  posts: TalentPost[];
  tablesReady: boolean;
}> {
  const [creatorsRes, postsRes] = await Promise.all([
    supabase.from(TALENT_CREATORS_TABLE).select('*').order('submitted_at', { ascending: false }),
    supabase.from(TALENT_POSTS_TABLE).select('*').order('created_at', { ascending: false }),
  ]);

  if (creatorsRes.error && isMissingTableError(creatorsRes.error)) {
    return { creators: [], posts: [], tablesReady: false };
  }

  const creators = creatorsRes.error
    ? []
    : ((creatorsRes.data as DbCreatorRow[]) || []).map(mapCreatorRow);
  const posts = postsRes.error
    ? []
    : ((postsRes.data as DbPostRow[]) || []).map(mapPostRow);

  return { creators, posts, tablesReady: !creatorsRes.error };
}

export async function updateCreatorStatusInSupabase(
  creatorId: string,
  status: 'approved' | 'rejected' | 'pending'
): Promise<boolean> {
  const { error } = await supabase
    .from(TALENT_CREATORS_TABLE)
    .update({ status, reviewed_at: new Date().toISOString() })
    .eq('id', creatorId);
  return !error;
}

export async function toggleTalentPostInSupabase(
  postId: string,
  published: boolean
): Promise<boolean> {
  const { error } = await supabase
    .from(TALENT_POSTS_TABLE)
    .update({ published })
    .eq('id', postId);
  return !error;
}

export async function fetchTalentChatMessages(
  accessToken: string
): Promise<TalentChatMessage[]> {
  try {
    const res = await fetch('/api/talent/chat', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { messages?: TalentChatMessage[] };
    return Array.isArray(data.messages) ? data.messages : [];
  } catch {
    return [];
  }
}

export async function sendTalentChatMessage(
  accessToken: string,
  message: string,
  creatorName: string
): Promise<{ ok: boolean; message?: TalentChatMessage; error?: string }> {
  try {
    const res = await fetch('/api/talent/chat', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, creatorName }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      message?: TalentChatMessage;
      error?: string;
    };
    if (res.ok && data.ok) {
      return { ok: true, message: data.message };
    }
    return { ok: false, error: data.error || 'Could not send message.' };
  } catch {
    return { ok: false, error: 'Unable to reach GRSEI team chat right now.' };
  }
}

export async function fetchAdminChatThreads(
  accessToken: string
): Promise<{ teamThreads: TalentChatThread[]; peerThreads: AdminPeerThread[] }> {
  try {
    const res = await fetch('/api/admin/chat', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { teamThreads: [], peerThreads: [] };
    const data = (await res.json()) as {
      threads?: TalentChatThread[];
      peerThreads?: AdminPeerThread[];
    };
    return {
      teamThreads: Array.isArray(data.threads) ? data.threads : [],
      peerThreads: Array.isArray(data.peerThreads) ? data.peerThreads : [],
    };
  } catch {
    return { teamThreads: [], peerThreads: [] };
  }
}

export async function sendAdminChatReply(
  accessToken: string,
  payload: {
    creatorId: string;
    creatorName: string;
    creatorEmail: string;
    message: string;
  }
): Promise<{ ok: boolean; message?: TalentChatMessage; error?: string }> {
  try {
    const res = await fetch('/api/admin/chat', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      message?: TalentChatMessage;
      error?: string;
    };
    if (res.ok && data.ok) {
      return { ok: true, message: data.message };
    }
    return { ok: false, error: data.error || 'Could not send reply.' };
  } catch {
    return { ok: false, error: 'Network error while sending reply.' };
  }
}

export interface TalentSocialSummary {
  postStats: Record<
    string,
    {
      viewsCount: number;
      likesCount: number;
      commentsCount: number;
      likedByMe: boolean;
      savedByMe: boolean;
    }
  >;
  followersMap: Record<string, string[]>;
  followingMap: Record<string, string[]>;
  savedPostIds: string[];
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 900,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function fetchTalentCreatorsDirectory(
  accessToken?: string
): Promise<TalentPublicProfile[]> {
  try {
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const res = await fetch('/api/talent/creators', { headers });
    if (!res.ok) return [];
    const data = (await res.json()) as { creators?: TalentPublicProfile[] };
    return Array.isArray(data.creators) ? data.creators : [];
  } catch {
    return [];
  }
}

export async function updateTalentProfile(
  accessToken: string,
  payload: {
    fullName?: string;
    stageName?: string;
    category?: string;
    bio?: string;
    avatarUrl?: string;
    coverUrl?: string;
  }
): Promise<{
  ok: boolean;
  profile?: {
    fullName: string;
    stageName: string;
    category: string;
    bio: string;
    avatarUrl: string;
    coverUrl: string;
  };
  error?: string;
}> {
  try {
    const res = await fetch('/api/talent/profile', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      profile?: {
        fullName: string;
        stageName: string;
        category: string;
        bio: string;
        avatarUrl: string;
        coverUrl: string;
      };
      error?: string;
    };
    if (res.ok && data.ok) {
      return { ok: true, profile: data.profile };
    }
    return { ok: false, error: data.error || 'Could not update profile.' };
  } catch {
    return { ok: false, error: 'Network error while updating profile.' };
  }
}

export async function fetchTalentSocialState(
  accessToken?: string
): Promise<TalentSocialSummary> {
  const empty: TalentSocialSummary = {
    postStats: {},
    followersMap: {},
    followingMap: {},
    savedPostIds: [],
  };
  try {
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const res = await fetch('/api/talent/social', { headers });
    if (!res.ok) return empty;
    const data = (await res.json()) as Partial<TalentSocialSummary>;
    return {
      postStats: data.postStats || {},
      followersMap: data.followersMap || {},
      followingMap: data.followingMap || {},
      savedPostIds: Array.isArray(data.savedPostIds) ? data.savedPostIds : [],
    };
  } catch {
    return empty;
  }
}

export async function toggleFollowCreator(
  accessToken: string,
  targetCreatorId: string
): Promise<{ ok: boolean; following?: boolean; followersCount?: number }> {
  try {
    const res = await fetch('/api/talent/follow', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetCreatorId }),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as {
      ok: boolean;
      following?: boolean;
      followersCount?: number;
    };
  } catch {
    return { ok: false };
  }
}

export async function toggleLikePost(
  accessToken: string,
  postId: string
): Promise<{ ok: boolean; liked?: boolean; likesCount?: number }> {
  try {
    const res = await fetch(`/api/talent/posts/${encodeURIComponent(postId)}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as {
      ok: boolean;
      liked?: boolean;
      likesCount?: number;
    };
  } catch {
    return { ok: false };
  }
}

export async function toggleSavePost(
  accessToken: string,
  postId: string
): Promise<{ ok: boolean; saved?: boolean; savesCount?: number }> {
  try {
    const res = await fetch(`/api/talent/posts/${encodeURIComponent(postId)}/save`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as {
      ok: boolean;
      saved?: boolean;
      savesCount?: number;
    };
  } catch {
    return { ok: false };
  }
}

export async function incrementPostView(postId: string): Promise<number | null> {
  try {
    const res = await fetch(`/api/talent/posts/${encodeURIComponent(postId)}/view`, {
      method: 'POST',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { viewsCount?: number };
    return typeof data.viewsCount === 'number' ? data.viewsCount : null;
  } catch {
    return null;
  }
}

export async function fetchPostComments(postId: string): Promise<TalentComment[]> {
  try {
    const res = await fetch(
      `/api/talent/posts/${encodeURIComponent(postId)}/comments`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { comments?: TalentComment[] };
    return Array.isArray(data.comments) ? data.comments : [];
  } catch {
    return [];
  }
}

export async function addPostComment(
  accessToken: string,
  postId: string,
  text: string,
  creatorName: string
): Promise<{ ok: boolean; comment?: TalentComment; error?: string }> {
  try {
    const res = await fetch(
      `/api/talent/posts/${encodeURIComponent(postId)}/comments`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, creatorName }),
      }
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      comment?: TalentComment;
      error?: string;
    };
    if (res.ok && data.ok) {
      return { ok: true, comment: data.comment };
    }
    return { ok: false, error: data.error || 'Could not post comment.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function deletePostComment(
  accessToken: string,
  commentId: string
): Promise<boolean> {
  try {
    const res = await fetch(
      `/api/talent/comments/${encodeURIComponent(commentId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchPeerDmThreads(
  accessToken: string
): Promise<TalentPeerThread[]> {
  try {
    const res = await fetch('/api/talent/dm', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { threads?: TalentPeerThread[] };
    return Array.isArray(data.threads) ? data.threads : [];
  } catch {
    return [];
  }
}

export async function sendPeerDmMessage(
  accessToken: string,
  payload: {
    recipientId: string;
    recipientName: string;
    senderName: string;
    message: string;
  }
): Promise<{ ok: boolean; message?: TalentPeerMessage; error?: string }> {
  try {
    const res = await fetch('/api/talent/dm', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      message?: TalentPeerMessage;
      error?: string;
    };
    if (res.ok && data.ok) {
      return { ok: true, message: data.message };
    }
    return { ok: false, error: data.error || 'Could not send message.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function fetchTalentStudioStatus(
  accessToken?: string
): Promise<TalentStudioStatus> {
  const fallback: TalentStudioStatus = {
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
  };
  try {
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const res = await fetch('/api/talent/studio', { headers });
    if (!res.ok) return fallback;
    const data = (await res.json()) as Partial<TalentStudioStatus>;
    return {
      ...fallback,
      ...data,
      thresholds: data.thresholds || fallback.thresholds,
      verifiedCreatorIds: Array.isArray(data.verifiedCreatorIds)
        ? data.verifiedCreatorIds
        : [],
      monetizedCreatorIds: Array.isArray(data.monetizedCreatorIds)
        ? data.monetizedCreatorIds
        : [],
      recentRequests: Array.isArray(data.recentRequests) ? data.recentRequests : [],
    };
  } catch {
    return fallback;
  }
}

export async function applyBlueTickVerification(
  accessToken: string,
  payload: { reason: string; socialProofUrl?: string; creatorName?: string }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/talent/verification/apply', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Could not submit verification request.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function applyMonetization(
  accessToken: string,
  payload: { payoutMethod: string; payoutDetails: string; creatorName?: string }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/talent/monetization/apply', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Could not submit monetization application.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function requestCoinPackage(
  accessToken: string,
  payload: { packageId: string; reference: string; creatorName?: string }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/talent/coins/request', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Could not submit coin request.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function fetchTalentSounds(): Promise<TalentSound[]> {
  try {
    const res = await fetch('/api/talent/sounds');
    if (!res.ok) return [];
    const data = (await res.json()) as { sounds?: TalentSound[] };
    return Array.isArray(data.sounds) ? data.sounds : [];
  } catch {
    return [];
  }
}

export async function createTalentSound(
  accessToken: string,
  payload: {
    title: string;
    artistName: string;
    genre: string;
    durationSeconds: number;
    audioUrl?: string;
    workWithArtists?: boolean;
  }
): Promise<{ ok: boolean; sound?: TalentSound; error?: string }> {
  try {
    const res = await fetch('/api/talent/sounds', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      sound?: TalentSound;
      error?: string;
    };
    return res.ok && data.ok
      ? { ok: true, sound: data.sound }
      : { ok: false, error: data.error || 'Could not create sound.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function incrementSoundUse(soundId: string): Promise<void> {
  try {
    await fetch(`/api/talent/sounds/${encodeURIComponent(soundId)}/use`, {
      method: 'POST',
    });
  } catch {
    // Non-blocking counter update
  }
}

export async function fetchLiveRooms(): Promise<TalentLiveRoom[]> {
  try {
    const res = await fetch('/api/talent/live');
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: TalentLiveRoom[] };
    return Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}

export async function startLiveRoom(
  accessToken: string,
  payload: { title: string; category: string; goalLabel?: string }
): Promise<{ ok: boolean; room?: TalentLiveRoom; error?: string }> {
  try {
    const res = await fetch('/api/talent/live', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      room?: TalentLiveRoom;
      error?: string;
    };
    return res.ok && data.ok
      ? { ok: true, room: data.room }
      : { ok: false, error: data.error || 'Could not start LIVE session.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function endLiveRoom(
  accessToken: string,
  roomId: string
): Promise<boolean> {
  try {
    const res = await fetch(`/api/talent/live/${encodeURIComponent(roomId)}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchLiveEvents(
  roomId: string
): Promise<{ room: TalentLiveRoom | null; events: TalentLiveEvent[] }> {
  try {
    const res = await fetch(`/api/talent/live/${encodeURIComponent(roomId)}/events`);
    if (!res.ok) return { room: null, events: [] };
    const data = (await res.json()) as {
      room?: TalentLiveRoom | null;
      events?: TalentLiveEvent[];
    };
    return {
      room: data.room || null,
      events: Array.isArray(data.events) ? data.events : [],
    };
  } catch {
    return { room: null, events: [] };
  }
}

export async function sendLiveChat(
  accessToken: string,
  roomId: string,
  message: string,
  senderName: string
): Promise<{ ok: boolean; event?: TalentLiveEvent; error?: string }> {
  try {
    const res = await fetch(`/api/talent/live/${encodeURIComponent(roomId)}/chat`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, senderName }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      event?: TalentLiveEvent;
      error?: string;
    };
    return res.ok && data.ok
      ? { ok: true, event: data.event }
      : { ok: false, error: data.error || 'Could not send chat.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function sendLiveGift(
  accessToken: string,
  roomId: string,
  giftId: string,
  senderName: string
): Promise<{
  ok: boolean;
  event?: TalentLiveEvent;
  coinBalance?: number;
  giftsReceivedCoins?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`/api/talent/live/${encodeURIComponent(roomId)}/gift`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ giftId, senderName }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      event?: TalentLiveEvent;
      coinBalance?: number;
      giftsReceivedCoins?: number;
      error?: string;
    };
    return res.ok && data.ok
      ? {
          ok: true,
          event: data.event,
          coinBalance: data.coinBalance,
          giftsReceivedCoins: data.giftsReceivedCoins,
        }
      : { ok: false, error: data.error || 'Could not send gift.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function fetchAdminEcosystem(
  accessToken: string
): Promise<AdminEcosystemData | null> {
  try {
    const res = await fetch('/api/admin/ecosystem', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    return (await res.json()) as AdminEcosystemData;
  } catch {
    return null;
  }
}

export async function reviewAdminEcosystem(
  accessToken: string,
  payload: {
    kind: 'verification' | 'monetization' | 'coins';
    id: string;
    decision: 'approved' | 'rejected';
  }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin/ecosystem/review', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Could not save decision.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

/* ==================== EMAIL VERIFICATION CODE ==================== */
export async function sendEmailVerifyCode(
  accessToken: string
): Promise<{ ok: boolean; emailDelivered?: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/talent/verify-email/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      emailDelivered?: boolean;
      message?: string;
      error?: string;
    };
    return res.ok && data.ok
      ? { ok: true, emailDelivered: data.emailDelivered, message: data.message }
      : { ok: false, error: data.error || 'Could not send verification code.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function confirmEmailVerifyCode(
  accessToken: string,
  code: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/talent/verify-email/confirm', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Invalid code.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

/* ==================== SPONSORED ADS & REQUESTS ==================== */
export async function fetchActiveAds(): Promise<TalentSponsoredAd[]> {
  try {
    const res = await fetch('/api/talent/ads');
    if (!res.ok) return [];
    const data = (await res.json()) as { ads?: TalentSponsoredAd[] };
    return Array.isArray(data.ads) ? data.ads : [];
  } catch {
    return [];
  }
}

export function trackAdImpression(adId: string): void {
  void fetch(`/api/talent/ads/${encodeURIComponent(adId)}/impression`, { method: 'POST' }).catch(
    () => undefined
  );
}

export function trackAdClick(adId: string): void {
  void fetch(`/api/talent/ads/${encodeURIComponent(adId)}/click`, { method: 'POST' }).catch(
    () => undefined
  );
}

export async function submitAdRequest(payload: {
  name: string;
  email: string;
  companyName: string;
  adType: string;
  budgetUsd?: string;
  notes: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/talent/ads/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Could not submit request.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function fetchAdminAds(
  accessToken: string
): Promise<{ ads: TalentSponsoredAd[]; requests: TalentAdRequest[] }> {
  try {
    const res = await fetch('/api/admin/ads', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ads: [], requests: [] };
    const data = (await res.json()) as {
      ads?: TalentSponsoredAd[];
      requests?: TalentAdRequest[];
    };
    return {
      ads: Array.isArray(data.ads) ? data.ads : [],
      requests: Array.isArray(data.requests) ? data.requests : [],
    };
  } catch {
    return { ads: [], requests: [] };
  }
}

export async function createAdminAd(
  accessToken: string,
  payload: {
    companyName: string;
    title: string;
    caption: string;
    adType: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    ctaLabel: string;
    ctaUrl: string;
    targetRegion: string;
    budgetUsd?: number;
    status?: 'active' | 'paused';
  }
): Promise<{ ok: boolean; ad?: TalentSponsoredAd; error?: string }> {
  try {
    const res = await fetch('/api/admin/ads', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      ad?: TalentSponsoredAd;
      error?: string;
    };
    return res.ok && data.ok
      ? { ok: true, ad: data.ad }
      : { ok: false, error: data.error || 'Could not create Sponsored Ad.' };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function updateAdminAdStatus(
  accessToken: string,
  id: string,
  status: 'active' | 'paused' | 'ended'
): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/ads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteAdminAd(accessToken: string, id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/ads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function updateAdminAdRequestStatus(
  accessToken: string,
  id: string,
  status: 'new' | 'contacted' | 'approved' | 'rejected'
): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/ads/request/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteAdminAdRequest(accessToken: string, id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/ads/request/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}


