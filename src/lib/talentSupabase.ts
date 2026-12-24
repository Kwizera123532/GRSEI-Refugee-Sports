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
  TalentChatMessage,
  TalentChatThread,
  TalentCreator,
  TalentLevel,
  TalentPost,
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
): Promise<TalentChatThread[]> {
  try {
    const res = await fetch('/api/admin/chat', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { threads?: TalentChatThread[] };
    return Array.isArray(data.threads) ? data.threads : [];
  } catch {
    return [];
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
