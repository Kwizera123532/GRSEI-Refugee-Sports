
import {
  GRSEI_WEBSITE_BASE,
  getProgramDef,
  renderGrseiNewsletterEmail,
  sanitizeApprovedDonationChoice,
  sanitizeDonationDestination,
  sanitizeEmailUrl,
  stripEmailHeaderNewlines,
} from './src/lib/newsletterTemplate';
import type { NewsletterCampaign, NewsletterProgramSection } from './src/types';

interface WorkerEnv {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  BACKEND_URL?: string;
  RESEND_API_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  UNSUBSCRIBE_SECRET?: string;
  RESEND_FROM?: string;
  SMTP_FROM?: string;
  NOTIFY_EMAIL_TO?: string;
}

const GENERAL_EMAIL = 'contact@grseirefugeesports.org';
const FOUNDER_EMAIL = 'sebastien@grseirefugeesports.org';
const SUPABASE_URL = 'https://sppegdlvstfbhovhparh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_CNny01IpoucG7K_U2tGKpg_iLV75s4h';

const workerSubmissionBuckets = new Map<string, number[]>();

function isWorkerRateLimited(
  ip: string,
  bucketType: 'newsletter' | 'inquiry' = 'inquiry'
): boolean {
  const now = Date.now();
  const windowMs = bucketType === 'newsletter' ? 15 * 60 * 1000 : 5 * 60 * 1000;
  const maxRequests = bucketType === 'newsletter' ? 250 : 20;
  const key = `${bucketType}:${ip}`;
  const recent = (workerSubmissionBuckets.get(key) || []).filter(
    (t) => now - t < windowMs
  );

  if (recent.length >= maxRequests) {
    workerSubmissionBuckets.set(key, recent);
    return true;
  }

  recent.push(now);

  if (workerSubmissionBuckets.size > 1000) {
    workerSubmissionBuckets.clear();
  }

  workerSubmissionBuckets.set(key, recent);
  return false;
}

async function verifySupabaseJwt(
  authHeader: string | null
): Promise<{ id: string; email: string; provider: 'email' | 'google' | 'facebook' } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) return null;

    const user = (await res.json()) as {
      id?: string;
      email?: string;
      app_metadata?: { provider?: string };
    };

    if (!user?.id || !user?.email) return null;

    const rawProvider = String(user.app_metadata?.provider || 'email').toLowerCase();
    const provider: 'email' | 'google' | 'facebook' =
      rawProvider === 'google' ? 'google' : rawProvider === 'facebook' ? 'facebook' : 'email';

    return {
      id: user.id,
      email: user.email.toLowerCase(),
      provider,
    };
  } catch {
    return null;
  }
}

async function supabaseServiceRequest(
  env: WorkerEnv,
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const secretKey = env.SUPABASE_SECRET_KEY?.trim();

  if (!secretKey) {
    throw new Error('SUPABASE_SECRET_KEY is not configured.');
  }

  const headers = new Headers(options.headers);
  headers.set('apikey', secretKey);
  headers.set('Authorization', `Bearer ${secretKey}`);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers,
  });
}

function normalizeWorkerSocialUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z0-9.-]+\.[a-z]{2,}(\/.*|\?.*)?$/i.test(trimmed)
    ? `https://${trimmed}`
    : '';
  if (!withProtocol) return '';
  try {
    const parsed = new URL(withProtocol);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function computeWorkerTalentLevel(
  referralCount: number
): 'Starter' | 'Level 1: Bronze' | 'Level 2: Silver' | 'Level 3: Gold' {
  if (referralCount >= 6) return 'Level 3: Gold';
  if (referralCount >= 3) return 'Level 2: Silver';
  if (referralCount >= 1) return 'Level 1: Bronze';
  return 'Starter';
}

function generateWorkerReferralCode(fullName: string): string {
  const prefix =
    fullName
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'TU';
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 5).toUpperCase();
  return `TU-${prefix}${rand}`;
}

function mapWorkerCreatorRow(row: Record<string, unknown>) {
  const rawProvider = String(row.auth_provider || 'email').toLowerCase();
  const authProvider =
    rawProvider === 'google' ? 'google' : rawProvider === 'facebook' ? 'facebook' : 'email';
  const count = Number(row.referral_count) || 0;
  return {
    id: String(row.id || ''),
    email: String(row.email || '').toLowerCase(),
    fullName: String(row.full_name || ''),
    phone: row.phone ? String(row.phone) : undefined,
    stageName: row.stage_name ? String(row.stage_name) : undefined,
    category: String(row.category || 'Creator'),
    bio: row.bio ? String(row.bio) : undefined,
    authProvider,
    socialLink1: row.social_link_1 ? String(row.social_link_1) : undefined,
    socialLink2: row.social_link_2 ? String(row.social_link_2) : undefined,
    status: (row.status as 'pending' | 'approved' | 'rejected') || 'pending',
    submittedAt: String(row.submitted_at || new Date().toISOString()),
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : undefined,
    referralCode: String(row.referral_code || ''),
    referredByCode: row.referred_by_code ? String(row.referred_by_code) : undefined,
    referralCount: count,
    level: String(row.level || computeWorkerTalentLevel(count)),
  };
}

function mapWorkerPostRow(row: Record<string, unknown>) {
  const durationRaw = Number(row.duration_seconds);
  return {
    id: String(row.id || ''),
    creatorId: String(row.creator_id || ''),
    creatorName: String(row.creator_name || ''),
    creatorCategory: String(row.creator_category || ''),
    creatorLevel: String(row.creator_level || 'Starter'),
    title: String(row.title || ''),
    caption: row.caption ? String(row.caption) : '',
    mediaType: (row.media_type as 'photo' | 'video' | 'youtube') || 'photo',
    mediaUrl: String(row.media_url || ''),
    youtubeUrl: row.youtube_url ? String(row.youtube_url) : undefined,
    durationSeconds: Number.isFinite(durationRaw) && durationRaw > 0 ? Math.round(durationRaw) : undefined,
    published: Boolean(row.published),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function sanitizePhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return stripHeaderNewlines(raw).replace(/[^0-9+\-()\s]/g, '').trim().slice(0, 40);
}

const NO_REPLY_EMAIL = 'noreply@grseirefugeesports.org';
const INFO_EMAIL = 'info@grseirefugeesports.org';
const ALLOWED_SENDER_EMAILS = new Set([NO_REPLY_EMAIL, GENERAL_EMAIL, INFO_EMAIL]);

function buildNoReplyFromAddress(env: WorkerEnv): { primary: string; fallback: string } {
  const primary = `GRSEI Refugee Sports Entertainment Initiative <${NO_REPLY_EMAIL}>`;
  const configured = stripHeaderNewlines(
    env.RESEND_FROM || env.SMTP_FROM || primary
  );
  const angleMatch = configured.match(/<([^>]+)>/);
  const fallbackAddr = angleMatch ? angleMatch[1].trim() : configured;
  const fallback = isValidEmail(fallbackAddr)
    ? `GRSEI Refugee Sports Entertainment Initiative <${fallbackAddr}>`
    : primary;
  return { primary, fallback };
}

async function syncReferrerStats(
  env: WorkerEnv,
  referralCode: string | null | undefined
): Promise<void> {
  const code = (referralCode || '').trim().toUpperCase();
  if (!code) return;
  try {
    const referrerRes = await supabaseServiceRequest(
      env,
      `/rest/v1/talent_creators?referral_code=ilike.${encodeURIComponent(code)}&select=id,referral_code&limit=1`
    );
    if (!referrerRes.ok) return;
    const referrers = (await referrerRes.json()) as Array<{ id?: string; referral_code?: string }>;
    if (!referrers.length || !referrers[0].id || !referrers[0].referral_code) return;
    const referrer = referrers[0];

    const invitedRes = await supabaseServiceRequest(
      env,
      `/rest/v1/talent_creators?referred_by_code=ilike.${encodeURIComponent(
        referrer.referral_code!
      )}&status=neq.rejected&select=id`
    );
    if (!invitedRes.ok) return;
    const invited = (await invitedRes.json()) as Array<{ id?: string }>;
    const count = invited.filter((r) => r.id !== referrer.id).length;
    const level = computeWorkerTalentLevel(count);

    await supabaseServiceRequest(
      env,
      `/rest/v1/talent_creators?id=eq.${encodeURIComponent(referrer.id!)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          referral_count: count,
          level,
        }),
      }
    );
  } catch {
    // Best-effort referral sync
  }
}

async function sendTalentCreatorWelcomeEmail(
  env: WorkerEnv,
  creatorEmail: string,
  fullName: string,
  referralCode: string
): Promise<boolean> {
  if (!env.RESEND_API_KEY?.trim() || !isValidEmail(creatorEmail)) return false;
  const { primary, fallback } = buildNoReplyFromAddress(env);
  const emailPayloadBase = {
    to: [creatorEmail],
    reply_to: `noreply@grseirefugeesports.org`,
    subject: 'We received your Talent Unbound creator application',
    text: [
      `Hello ${fullName},`,
      '',
      'Welcome to GRSEI Talent Unbound! We have received your creator application.',
      '',
      'Your creator account is ready. You can start publishing immediately. Monetization and the verified badge require separate identity checks and review.',
      'Please follow the community rules. GRSEI may restrict or suspend accounts that violate them.',
      '',
      `Your personal invite code: ${referralCode}`,
      `Open your dashboard: ${GRSEI_WEBSITE_BASE}/talent-unbound`,
      '',
      'This is an automated message from no-reply GRSEI.',
      'GRSEI – Giharo Refugee Sports & Entertainment Initiative',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; color: #0F172A; max-width: 600px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden;">
        <div style="background: #0A2240; color: #FFFFFF; padding: 24px;">
          <p style="margin: 0 0 6px; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #FDE68A; font-weight: 700;">
            no-reply GRSEI · Talent Unbound
          </p>
          <h2 style="margin: 0; font-size: 22px; font-weight: 600;">Welcome, ${escapeHtml(fullName)}!</h2>
        </div>
        <div style="padding: 24px; background: #FFFFFF; font-size: 14px; line-height: 1.7;">
          <p>We have received your <strong>GRSEI Talent Unbound</strong> creator application. Your creator account is <strong>ready to use</strong>.</p>
          <p>You can publish immediately. Monetization and the verified badge require separate identity checks and review.</p>
          <p style="margin-top: 16px;">Your personal invite code: <strong style="color:#0A2240;">${escapeHtml(referralCode)}</strong></p>
          <p style="margin: 20px 0;">
            <a href="${GRSEI_WEBSITE_BASE}/talent-unbound#creator-portal" style="display:inline-block;padding:12px 20px;background:#15803D;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;">Go to My Creator Dashboard</a>
          </p>
          <p style="font-size: 12px; color: #64748B; border-top: 1px solid #E2E8F0; padding-top: 14px;">
            This welcome email was sent by <strong>no-reply GRSEI</strong>. Please do not reply directly to this email—use Live Team Chat in your dashboard to talk to us.
          </p>
        </div>
      </div>
    `,
  };

  try {
    const attempt = async (fromAddr: string) =>
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY!.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from: fromAddr, ...emailPayloadBase }),
      });

    const res = await attempt(primary);
    if (res.ok) return true;
    if (fallback !== primary) {
      const retryRes = await attempt(fallback);
      return retryRes.ok;
    }
    return false;
  } catch {
    return false;
  }
}

async function upsertTalentCreatorRowSafe(
  env: WorkerEnv,
  dbRow: Record<string, unknown>
): Promise<Response> {
  const send = (payload: Record<string, unknown>) =>
    supabaseServiceRequest(env, '/rest/v1/talent_creators?on_conflict=id', {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify(payload),
    });

  const firstRes = await send(dbRow);
  if (firstRes.ok) return firstRes;
  const errText = await firstRes.clone().text().catch(() => '');
  if (/phone|column|schema cache/i.test(errText) && 'phone' in dbRow) {
    const { phone: _ignored, ...withoutPhone } = dbRow;
    void _ignored;
    return send(withoutPhone);
  }
  return firstRes;
}

async function insertTalentPostRowSafe(
  env: WorkerEnv,
  row: Record<string, unknown>
): Promise<Response> {
  const send = (payload: Record<string, unknown>) =>
    supabaseServiceRequest(env, '/rest/v1/talent_posts', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });

  const firstRes = await send(row);
  if (firstRes.ok) return firstRes;
  const errText = await firstRes.clone().text().catch(() => '');
  if (/duration_seconds|column|schema cache/i.test(errText) && 'duration_seconds' in row) {
    const { duration_seconds: _ignored, ...withoutDuration } = row;
    void _ignored;
    return send(withoutDuration);
  }
  return firstRes;
}

interface WorkerChatMessage {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorEmail: string;
  senderRole: 'creator' | 'admin';
  senderName: string;
  message: string;
  readByAdmin: boolean;
  readByCreator: boolean;
  createdAt: string;
}

function mapChatFromSubmissionRow(row: Record<string, unknown>): WorkerChatMessage {
  const subject = String(row.subject || '');
  const creatorId = subject.startsWith('__TU_CHAT__:')
    ? subject.slice('__TU_CHAT__:'.length)
    : '';
  const senderRole: 'creator' | 'admin' =
    row.organization_type === 'tu_chat_admin' ? 'admin' : 'creator';
  return {
    id: String(row.id || ''),
    creatorId,
    creatorName: String(row.organization || row.name || 'Creator'),
    creatorEmail: String(row.email || '').toLowerCase(),
    senderRole,
    senderName: String(row.name || (senderRole === 'admin' ? 'GRSEI Team' : 'Creator')),
    message: String(row.message || ''),
    readByAdmin: Boolean(row.reviewed) || senderRole === 'admin',
    readByCreator: senderRole === 'creator' || Boolean(row.reviewed),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapChatFromTableRow(row: Record<string, unknown>): WorkerChatMessage {
  const senderRole: 'creator' | 'admin' =
    row.sender_role === 'admin' ? 'admin' : 'creator';
  return {
    id: String(row.id || ''),
    creatorId: String(row.creator_id || ''),
    creatorName: String(row.creator_name || 'Creator'),
    creatorEmail: String(row.creator_email || '').toLowerCase(),
    senderRole,
    senderName: String(row.sender_name || (senderRole === 'admin' ? 'GRSEI Team' : 'Creator')),
    message: String(row.message || ''),
    readByAdmin: Boolean(row.read_by_admin),
    readByCreator: Boolean(row.read_by_creator),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

async function listWorkerChatMessages(
  env: WorkerEnv,
  creatorId?: string
): Promise<WorkerChatMessage[]> {
  try {
    const filter = creatorId
      ? `?creator_id=eq.${encodeURIComponent(creatorId)}&order=created_at.asc&limit=500`
      : '?order=created_at.asc&limit=1000';
    const tableRes = await supabaseServiceRequest(
      env,
      `/rest/v1/talent_chat_messages${filter}`
    );
    if (tableRes.ok) {
      const rows = (await tableRes.json()) as Array<Record<string, unknown>>;
      return rows.map(mapChatFromTableRow);
    }
  } catch {
    // Fallback to grsei_submissions storage
  }

  try {
    const filter = creatorId
      ? `?subject=eq.${encodeURIComponent(`__TU_CHAT__:${creatorId}`)}&order=created_at.asc&limit=500`
      : '?organization_type=in.(tu_chat_creator,tu_chat_admin)&order=created_at.asc&limit=1000';
    const subRes = await supabaseSubmissionsRequest(env, filter);
    if (!subRes.ok) return [];
    const rows = (await subRes.json()) as Array<Record<string, unknown>>;
    return rows.map(mapChatFromSubmissionRow).filter((m) => Boolean(m.creatorId));
  } catch {
    return [];
  }
}

async function saveWorkerChatMessage(
  env: WorkerEnv,
  msg: Omit<WorkerChatMessage, 'id' | 'createdAt'>
): Promise<WorkerChatMessage | null> {
  const createdAt = new Date().toISOString();
  try {
    const tableRes = await supabaseServiceRequest(env, '/rest/v1/talent_chat_messages', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        creator_id: msg.creatorId,
        creator_name: msg.creatorName,
        creator_email: msg.creatorEmail,
        sender_role: msg.senderRole,
        sender_name: msg.senderName,
        message: msg.message,
        read_by_admin: msg.readByAdmin,
        read_by_creator: msg.readByCreator,
        created_at: createdAt,
      }),
    });
    if (tableRes.ok) {
      const rows = (await tableRes.json()) as Array<Record<string, unknown>>;
      if (rows[0]) return mapChatFromTableRow(rows[0]);
    }
  } catch {
    // Fallback to grsei_submissions storage
  }

  try {
    const subRes = await supabaseSubmissionsRequest(env, '', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        type: 'contact',
        name: msg.senderName,
        email: msg.creatorEmail,
        organization: msg.creatorName,
        organization_type: msg.senderRole === 'admin' ? 'tu_chat_admin' : 'tu_chat_creator',
        subject: `__TU_CHAT__:${msg.creatorId}`,
        message: msg.message,
        reviewed: msg.senderRole === 'admin',
        email_delivered: false,
        email_channel: 'none',
        created_at: createdAt,
      }),
    });
    if (!subRes.ok) return null;
    const rows = (await subRes.json()) as Array<Record<string, unknown>>;
    return rows[0] ? mapChatFromSubmissionRow(rows[0]) : null;
  } catch {
    return null;
  }
}

const SPAM_FLAG_REGEX =
  /https?:\/\/|bit\.ly|tinyurl\.com|t\.me\/|wa\.me\/|whatsapp|telegram|free money|crypto|bitcoin|usdt|forex|investment|click here|win prize|send money|western union|m-?pesa/i;

function isPotentialSpamMessage(text: string): boolean {
  if (!text) return false;
  return SPAM_FLAG_REGEX.test(text);
}

function sanitizeProfileImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/talent-uploads/')) {
    return /^[a-z0-9._/-]+$/i.test(trimmed) ? trimmed : '';
  }
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 450000 ? trimmed : '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed.slice(0, 1000);
    }
  } catch {
    return '';
  }
  return '';
}

function makePeerThreadKey(a: string, b: string): string {
  return [a, b].sort().join('::');
}

interface WorkerSocialRow {
  id: string;
  organization_type?: string;
  subject?: string;
  organization?: string;
  name?: string;
  email?: string;
  message?: string;
  reviewed?: boolean;
  created_at?: string;
}

async function listWorkerSocialRows(
  env: WorkerEnv,
  orgTypeFilter?: string
): Promise<WorkerSocialRow[]> {
  try {
    const filter = orgTypeFilter
      ? `?organization_type=eq.${encodeURIComponent(orgTypeFilter)}&order=created_at.asc&limit=2000`
      : `?organization_type=in.(tu_follow,tu_like,tu_save,tu_comment,tu_view,tu_dm)&order=created_at.asc&limit=5000`;
    const res = await supabaseSubmissionsRequest(env, filter);
    if (!res.ok) return [];
    return (await res.json()) as WorkerSocialRow[];
  } catch {
    return [];
  }
}

async function fetchWorkerCreatorProfileMetaMap(
  env: WorkerEnv
): Promise<
  Map<
    string,
    {
      avatarUrl?: string;
      coverUrl?: string;
      bio?: string;
      stageName?: string;
      category?: string;
      fullName?: string;
    }
  >
> {
  const map = new Map<
    string,
    {
      avatarUrl?: string;
      coverUrl?: string;
      bio?: string;
      stageName?: string;
      category?: string;
      fullName?: string;
    }
  >();
  try {
    const res = await supabaseServiceRequest(
      env,
      '/auth/v1/admin/users?page=1&per_page=200'
    );
    if (!res.ok) return map;
    const data = (await res.json()) as {
      users?: Array<{
        id?: string;
        user_metadata?: Record<string, unknown>;
      }>;
    };
    for (const u of data.users || []) {
      if (!u.id) continue;
      const meta = (u.user_metadata || {}) as Record<string, unknown>;
      const profile = (meta.talent_profile || {}) as Record<string, unknown>;
      const avatarUrl = sanitizeProfileImageUrl(
        profile.avatarUrl ?? meta.avatar_url ?? meta.picture
      );
      const coverUrl = sanitizeProfileImageUrl(profile.coverUrl);
      const bio =
        typeof profile.bio === 'string' ? profile.bio.trim().slice(0, 400) : undefined;
      const stageName =
        typeof profile.stageName === 'string'
          ? profile.stageName.trim().slice(0, 120)
          : undefined;
      const category =
        typeof profile.category === 'string'
          ? profile.category.trim().slice(0, 80)
          : undefined;
      const fullName =
        typeof profile.fullName === 'string'
          ? profile.fullName.trim().slice(0, 120)
          : typeof meta.full_name === 'string'
          ? meta.full_name.trim().slice(0, 120)
          : undefined;
      map.set(u.id, {
        ...(avatarUrl ? { avatarUrl } : {}),
        ...(coverUrl ? { coverUrl } : {}),
        ...(bio !== undefined ? { bio } : {}),
        ...(stageName !== undefined ? { stageName } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(fullName ? { fullName } : {}),
      });
    }
  } catch {
    // ignore metadata read failures
  }
  return map;
}

function buildWorkerSocialSummary(
  rows: WorkerSocialRow[],
  viewerId?: string
): {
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
} {
  const likesByPost = new Map<string, Set<string>>();
  const savesByPost = new Map<string, Set<string>>();
  const commentsByPost = new Map<string, number>();
  const viewsByPost = new Map<string, number>();
  const followers = new Map<string, Set<string>>();
  const following = new Map<string, Set<string>>();
  const savedSet = new Set<string>();

  for (const r of rows) {
    const type = String(r.organization_type || '');
    const subj = String(r.subject || '');
    const org = String(r.organization || '');

    if (type === 'tu_like' && subj.startsWith('__TU_LIKE__:')) {
      const postId = subj.slice('__TU_LIKE__:'.length);
      if (!postId || !org) continue;
      if (!likesByPost.has(postId)) likesByPost.set(postId, new Set());
      likesByPost.get(postId)!.add(org);
    } else if (type === 'tu_save' && subj.startsWith('__TU_SAVE__:')) {
      const postId = subj.slice('__TU_SAVE__:'.length);
      if (!postId || !org) continue;
      if (!savesByPost.has(postId)) savesByPost.set(postId, new Set());
      savesByPost.get(postId)!.add(org);
      if (viewerId && org === viewerId) savedSet.add(postId);
    } else if (type === 'tu_comment' && subj.startsWith('__TU_COMMENT__:')) {
      const postId = subj.slice('__TU_COMMENT__:'.length);
      if (!postId) continue;
      commentsByPost.set(postId, (commentsByPost.get(postId) || 0) + 1);
    } else if (type === 'tu_view' && subj.startsWith('__TU_VIEW__:')) {
      const postId = subj.slice('__TU_VIEW__:'.length);
      if (!postId) continue;
      const count = Math.max(0, Number(r.message || 0) || 0);
      viewsByPost.set(postId, Math.max(viewsByPost.get(postId) || 0, count));
    } else if (type === 'tu_follow' && subj.startsWith('__TU_FOLLOW__:')) {
      const followerId = subj.slice('__TU_FOLLOW__:'.length);
      const targetId = org;
      if (!followerId || !targetId || followerId === targetId) continue;
      if (!followers.has(targetId)) followers.set(targetId, new Set());
      followers.get(targetId)!.add(followerId);
      if (!following.has(followerId)) following.set(followerId, new Set());
      following.get(followerId)!.add(targetId);
    }
  }

  const allPostIds = new Set<string>([
    ...likesByPost.keys(),
    ...savesByPost.keys(),
    ...commentsByPost.keys(),
    ...viewsByPost.keys(),
  ]);
  const postStats: Record<
    string,
    {
      viewsCount: number;
      likesCount: number;
      commentsCount: number;
      likedByMe: boolean;
      savedByMe: boolean;
    }
  > = {};
  for (const pid of allPostIds) {
    const likeSet = likesByPost.get(pid);
    const saveSet = savesByPost.get(pid);
    postStats[pid] = {
      viewsCount: viewsByPost.get(pid) || 0,
      likesCount: likeSet ? likeSet.size : 0,
      commentsCount: commentsByPost.get(pid) || 0,
      likedByMe: Boolean(viewerId && likeSet?.has(viewerId)),
      savedByMe: Boolean(viewerId && saveSet?.has(viewerId)),
    };
  }

  const followersMap: Record<string, string[]> = {};
  for (const [k, s] of followers.entries()) followersMap[k] = Array.from(s);
  const followingMap: Record<string, string[]> = {};
  for (const [k, s] of following.entries()) followingMap[k] = Array.from(s);

  return {
    postStats,
    followersMap,
    followingMap,
    savedPostIds: Array.from(savedSet),
  };
}

interface WorkerPeerMessage {
  id: string;
  threadKey: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  message: string;
  flagged?: boolean;
  createdAt: string;
}

function parsePeerMessageRow(row: WorkerSocialRow): WorkerPeerMessage | null {
  const subj = String(row.subject || '');
  if (!subj.startsWith('__TU_DM__:')) return null;
  const threadKey = subj.slice('__TU_DM__:'.length);
  let meta: {
    senderId?: string;
    senderName?: string;
    recipientId?: string;
    recipientName?: string;
  } = {};
  try {
    meta = JSON.parse(String(row.organization || '{}'));
  } catch {
    return null;
  }
  if (!meta.senderId || !meta.recipientId) return null;
  const message = String(row.message || '');
  return {
    id: String(row.id || ''),
    threadKey,
    senderId: String(meta.senderId),
    senderName: String(meta.senderName || row.name || 'Creator'),
    recipientId: String(meta.recipientId),
    recipientName: String(meta.recipientName || 'Creator'),
    message,
    flagged: Boolean(row.reviewed) || isPotentialSpamMessage(message),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

async function listWorkerPeerMessages(env: WorkerEnv): Promise<WorkerPeerMessage[]> {
  const rows = await listWorkerSocialRows(env, 'tu_dm');
  return rows
    .map(parsePeerMessageRow)
    .filter((m): m is WorkerPeerMessage => Boolean(m));
}


async function supabaseSubmissionsRequest(
  env: WorkerEnv,
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const secretKey = env.SUPABASE_SECRET_KEY?.trim();

  if (!secretKey) {
    throw new Error('SUPABASE_SECRET_KEY is not configured.');
  }

  const headers = new Headers(options.headers);
  headers.set('apikey', secretKey);
  headers.set('Content-Type', 'application/json');

  return fetch(
    `${SUPABASE_URL}/rest/v1/grsei_submissions${path}`,
    {
      ...options,
      headers,
    }
  );
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      // Talent Unbound's native Capacitor shell calls this API with bearer tokens.
      // No cookie credentials are used by these endpoints.
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-File-Name',
      'Access-Control-Max-Age': '86400',
    },
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isValidUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getUnsubscribeSecret(env: WorkerEnv): string {
  return (
    env.UNSUBSCRIBE_SECRET?.trim() ||
    env.SUPABASE_SECRET_KEY?.trim() ||
    env.RESEND_API_KEY?.trim() ||
    ''
  );
}

async function signUnsubscribeToken(email: string, secret: string): Promise<string> {
  if (!secret) return '';
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(`grsei-unsub:${email.trim().toLowerCase()}`)
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyUnsubscribeToken(
  email: string,
  token: string,
  secret: string
): Promise<boolean> {
  if (!secret || !token) return false;
  const expected = await signUnsubscribeToken(email, secret);
  if (expected.length !== token.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  }
  return diff === 0;
}

function isRowUnsubscribed(row: Record<string, unknown>): boolean {
  return (
    row.type === 'newsletter' &&
    (row.organization_type === 'unsubscribed' || row.email_channel === 'unsubscribed')
  );
}

function sanitizeCampaignPayload(
  body: Record<string, unknown>
): { campaign?: Partial<NewsletterCampaign>; error?: string } {
  if (body.campaign && typeof body.campaign === 'object') {
    const raw = body.campaign as Record<string, unknown>;
    const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 180) : '';
    const subject = stripEmailHeaderNewlines(
      typeof raw.subject === 'string' ? raw.subject : title
    ).slice(0, 200);
    if (!subject) {
      return { error: 'Please provide a newsletter email subject (max 200 chars).' };
    }
    const rawSections = Array.isArray(raw.programSections) ? raw.programSections : [];
    const programSections: NewsletterProgramSection[] = rawSections
      .slice(0, 9)
      .map((item) => {
        const s = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const programId = typeof s.programId === 'string' ? s.programId : 'football-for-hope';
        const def = getProgramDef(programId);
        return {
          programId: def.id,
          programTitle: def.title,
          headline: typeof s.headline === 'string' ? s.headline.trim().slice(0, 200) : '',
          featuredStory:
            typeof s.featuredStory === 'string' ? s.featuredStory.trim().slice(0, 4000) : '',
          programUpdate:
            typeof s.programUpdate === 'string' ? s.programUpdate.trim().slice(0, 4000) : '',
          communityStory:
            typeof s.communityStory === 'string' ? s.communityStory.trim().slice(0, 4000) : '',
          imageUrl: sanitizeEmailUrl(typeof s.imageUrl === 'string' ? s.imageUrl : '') || '',
          videoUrl: sanitizeEmailUrl(typeof s.videoUrl === 'string' ? s.videoUrl : '') || '',
          achievements:
            typeof s.achievements === 'string' ? s.achievements.trim().slice(0, 2500) : '',
          upcomingActivities:
            typeof s.upcomingActivities === 'string'
              ? s.upcomingActivities.trim().slice(0, 2500)
              : '',
          ctaLabel:
            typeof s.ctaLabel === 'string' && s.ctaLabel.trim()
              ? s.ctaLabel.trim().slice(0, 60)
              : 'LEARN MORE',
          websiteUrl:
            sanitizeEmailUrl(typeof s.websiteUrl === 'string' ? s.websiteUrl : '') ||
            def.defaultWebsiteUrl,
          donationChoice: sanitizeApprovedDonationChoice(s.donationChoice),
        };
      });

    const welcomeMessage =
      typeof raw.welcomeMessage === 'string' ? raw.welcomeMessage.trim().slice(0, 4000) : '';
    const hasContent =
      Boolean(welcomeMessage) ||
      programSections.some(
        (s) =>
          s.headline ||
          s.featuredStory ||
          s.programUpdate ||
          s.communityStory ||
          s.achievements ||
          s.upcomingActivities
      );

    if (!hasContent) {
      return {
        error: 'Please enter a welcome message or at least one programme update before sending.',
      };
    }

    return {
      campaign: {
        title: title || subject,
        subject,
        issueLabel:
          typeof raw.issueLabel === 'string' ? raw.issueLabel.trim().slice(0, 120) : '',
        topicFocus:
          typeof raw.topicFocus === 'string' ? raw.topicFocus.trim().slice(0, 240) : '',
        welcomeMessage,
        heroImageUrl:
          sanitizeEmailUrl(typeof raw.heroImageUrl === 'string' ? raw.heroImageUrl : '') || '',
        programSections,
        mainCtaLabel:
          typeof raw.mainCtaLabel === 'string' && raw.mainCtaLabel.trim()
            ? raw.mainCtaLabel.trim().slice(0, 60)
            : 'Visit GRSEI Website',
        mainCtaUrl:
          sanitizeEmailUrl(typeof raw.mainCtaUrl === 'string' ? raw.mainCtaUrl : '') ||
          `${GRSEI_WEBSITE_BASE}/programmes`,
        donationDestination: sanitizeDonationDestination(raw.donationDestination),
      },
    };
  }

  const subject = typeof body.subject === 'string' ? stripEmailHeaderNewlines(body.subject) : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!subject || subject.length > 200) {
    return { error: 'Please provide a newsletter subject (max 200 chars).' };
  }
  if (message.length < 10 || message.length > 15000) {
    return { error: 'Newsletter message must be between 10 and 15000 characters.' };
  }
  return {
    campaign: {
      title: subject,
      subject,
      welcomeMessage: message,
      programSections: [],
      donationDestination: 'hope-through-sports',
    },
  };
}

function buildUnsubscribeHtmlPage(email: string, unsubscribed: boolean, errorMsg?: string): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${unsubscribed ? 'Unsubscribed | GRSEI' : 'Unsubscribe | GRSEI'}</title>
</head>
<body style="margin:0;padding:32px 16px;background:#050B14;font-family:'Segoe UI',Arial,sans-serif;color:#E2E8F0;">
  <div style="max-width:540px;margin:40px auto;background:#071122;border:1px solid rgba(255,255,255,0.14);border-radius:16px;padding:32px;text-align:center;">
    <img src="${GRSEI_WEBSITE_BASE}/assets/aistudio/GRSEI-Refugee_-png_86f9841d.png" alt="GRSEI Logo" width="56" height="56" style="background:#FFFFFF;border-radius:12px;padding:6px;margin-bottom:16px;" />
    <h1 style="margin:0 0 12px;font-size:22px;color:#FFFFFF;">${
      unsubscribed ? 'You Have Been Unsubscribed' : 'Unsubscribe Request'
    }</h1>
    <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#CBD5E1;">
      ${
        errorMsg
          ? escapeHtml(errorMsg)
          : unsubscribed
          ? `<strong>${escapeHtml(email)}</strong> has been removed from future GRSEI newsletter mailings.`
          : 'Confirm your email address below to unsubscribe from GRSEI newsletters.'
      }
    </p>
    <a href="${GRSEI_WEBSITE_BASE}" style="display:inline-block;padding:10px 20px;background:#0072CE;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">
      Return to GRSEI Website
    </a>
  </div>
</body>
</html>`;
  return new Response(html, {
    status: errorMsg ? 400 : 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();

  return 'unknown';
}

function validateSpamChecks(
  body: Record<string, unknown>,
  clientIp: string,
  bucketType: 'newsletter' | 'inquiry' = 'inquiry'
): { error: string; status: number } | null {
  if (
    typeof body.website_url === 'string' &&
    body.website_url.trim().length > 0
  ) {
    return { error: 'Spam protection triggered.', status: 400 };
  }

  if (typeof body.formLoadedAt === 'number') {
    const elapsed = Date.now() - body.formLoadedAt;

    if (elapsed >= 0 && elapsed < 600) {
      return {
        error: 'Submission sent too quickly. Please wait a moment and try again.',
        status: 400,
      };
    }
  }

  if (isWorkerRateLimited(clientIp, bucketType)) {
    return {
      error: 'Too many submissions received. Please wait a few minutes before trying again.',
      status: 429,
    };
  }

  return null;
}

function resolveRecipients(env: WorkerEnv): {
  to: string[];
  cc: string[];
} {
  const parsed = (env.NOTIFY_EMAIL_TO || '')
    .split(',')
    .map((item) => stripHeaderNewlines(item))
    .filter((item) => isValidEmail(item));

  if (parsed.length === 0) {
    return {
      to: [GENERAL_EMAIL],
      cc: [FOUNDER_EMAIL],
    };
  }

  return {
    to: [parsed[0]],
    cc: parsed.slice(1),
  };
}

async function sendViaResend(
  env: WorkerEnv,
  params: {
    type: 'contact' | 'partnership' | 'newsletter';
    name: string;
    email: string;
    organization?: string;
    organizationType?: string;
    subject: string;
    message: string;
  }
): Promise<{
  ok: boolean;
  emailId?: string;
  error?: string;
}> {
  const apiKey = env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY missing' };
  }

  const { to, cc } = resolveRecipients(env);

  const fromAddress = stripHeaderNewlines(
    env.RESEND_FROM ||
      env.SMTP_FROM ||
      `GRSEI Website <${GENERAL_EMAIL}>`
  );

  const label =
    params.type === 'partnership'
      ? 'Partnership Inquiry'
      : params.type === 'newsletter'
        ? 'Newsletter Subscription'
        : 'Contact Form Message';

  const submittedAt = new Date().toISOString();
  const safeSubject = stripHeaderNewlines(params.subject);

  const textLines = [
    `GRSEI Website – ${label}`,
    '----------------------------------------',
    `Name: ${params.name}`,
    `Email: ${params.email}`,
    ...(params.organization
      ? [
          `Organization: ${params.organization} (${params.organizationType || 'Partner'})`,
        ]
      : []),
    `Subject: ${safeSubject}`,
    `Submitted At: ${submittedAt}`,
    '----------------------------------------',
    '',
    params.message,
  ].join('\n');

  const htmlBody = `
    <div style="font-family:Arial,sans-serif;color:#0F172A;max-width:640px;margin:auto">
      <div style="background:#0A3161;color:white;padding:20px">
        <p>GRSEI – Giharo Refugee Sports &amp; Entertainment Initiative</p>
        <h2>${escapeHtml(label)}</h2>
      </div>
      <div style="padding:24px">
        <p><strong>Name:</strong> ${escapeHtml(params.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(params.email)}</p>
        ${
          params.organization
            ? `<p><strong>Organization:</strong> ${escapeHtml(params.organization)} (${escapeHtml(params.organizationType || 'Partner')})</p>`
            : ''
        }
        <p><strong>Subject:</strong> ${escapeHtml(safeSubject)}</p>
        <p><strong>Submitted:</strong> ${escapeHtml(submittedAt)}</p>
        <hr />
        <p><strong>Message:</strong></p>
        <p style="white-space:pre-wrap">${escapeHtml(params.message)}</p>
      </div>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to,
        ...(cc.length > 0 ? { cc } : {}),
        reply_to: stripHeaderNewlines(params.email),
        subject: `[GRSEI ${label}] ${safeSubject}`,
        text: textLines,
        html: htmlBody,
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: `Email provider returned ${res.status}`,
      };
    }

    const resData = (await res.json().catch(() => ({}))) as {
      id?: string;
    };

    return {
      ok: true,
      emailId: resData?.id,
    };
  } catch {
    return {
      ok: false,
      error: 'Failed to reach email delivery provider',
    };
  }
}

async function saveSubmission(
  env: WorkerEnv,
  record: {
    type: 'contact' | 'partnership' | 'newsletter';
    name: string;
    email: string;
    organization?: string;
    organizationType?: string;
    subject: string;
    message: string;
  }
): Promise<{ id: string }> {
  const res = await supabaseSubmissionsRequest(
    env,
    '?select=id',
    {
      method: 'POST',
      headers: {
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        type: record.type,
        name: record.name,
        email: record.email,
        organization: record.organization || null,
        organization_type: record.organizationType || null,
        subject: record.subject,
        message: record.message,
        reviewed: false,
        email_delivered: false,
        email_channel: 'none',
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Supabase insert failed: ${res.status}`);
  }

  const rows = (await res.json()) as Array<{ id?: string }>;

  if (!rows.length || !rows[0].id) {
    throw new Error('Supabase did not return a submission ID.');
  }

  return { id: rows[0].id };
}

async function updateSubmissionEmailStatus(
  env: WorkerEnv,
  id: string,
  delivered: boolean
): Promise<void> {
  const res = await supabaseSubmissionsRequest(
    env,
    `?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        email_delivered: delivered,
        email_channel: delivered ? 'resend' : 'error',
      }),
    }
  );

  if (!res.ok) {
    throw new Error('Could not update email delivery status.');
  }
}

async function proxyToBackend(
  request: Request,
  backendUrl: string
): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const targetBase = backendUrl.replace(/\/+$/, '');
  const targetUrl = `${targetBase}${incomingUrl.pathname}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete('host');

  const init: RequestInit = {
    method: request.method,
    headers,
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.arrayBuffer();
  }

  return fetch(targetUrl, init);
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/') && request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-File-Name',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    if (
      url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/talent-uploads/')
    ) {
      // Proxy first if an external Node backend is configured.
      if (
        env.BACKEND_URL &&
        env.BACKEND_URL.trim().startsWith('http')
      ) {
        try {
          const proxied = await proxyToBackend(
            request,
            env.BACKEND_URL.trim()
          );
          const headers = new Headers(proxied.headers);
          headers.set('Access-Control-Allow-Origin', '*');
          headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
          headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-File-Name');
          headers.set('Access-Control-Max-Age', '86400');
          return new Response(proxied.body, {
            status: proxied.status,
            statusText: proxied.statusText,
            headers,
          });
        } catch {
          return jsonResponse(
            {
              error: 'Configured backend server could not be reached.',
              code: 'BACKEND_UNREACHABLE',
            },
            502
          );
        }
      }

      // Health check
      if (
        url.pathname === '/api/health' &&
        request.method === 'GET'
      ) {
        return jsonResponse({
          status: 'ok',
          organization: 'GRSEI',
          runtime: 'cloudflare-worker',
          emailConfigured: Boolean(env.RESEND_API_KEY?.trim()),
          databaseConfigured: Boolean(env.SUPABASE_SECRET_KEY?.trim()),
        });
      }

      // CMS
      if (
        url.pathname === '/api/cms' &&
        request.method === 'GET'
      ) {
        return new Response(null, {
          status: 204,
          headers: {
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-File-Name',
          },
        });
      }

      // Admin email status
      if (
        url.pathname === '/api/admin/email-status' &&
        request.method === 'GET'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser) {
          return jsonResponse(
            { error: 'Authentication required.' },
            401
          );
        }

        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        const configured = Boolean(env.RESEND_API_KEY?.trim());
        const { to, cc } = resolveRecipients(env);

        return jsonResponse({
          configured,
          channel: configured ? 'resend' : 'none',
          recipients: [...to, ...cc],
        });
      }

      // Admin: read all submissions
      if (
        url.pathname === '/api/admin/submissions' &&
        request.method === 'GET'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser) {
          return jsonResponse(
            { error: 'Authentication required.' },
            401
          );
        }

        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        try {
          const allRows: Array<Record<string, unknown>> = [];
          const pageSize = 1000;
          let offset = 0;

          while (offset < 5000) {
            const res = await supabaseSubmissionsRequest(
              env,
              `?select=*&order=created_at.desc&limit=${pageSize}&offset=${offset}`
            );

            if (!res.ok) {
              return jsonResponse(
                { error: 'Could not load submissions from database.' },
                502
              );
            }

            const batch = (await res.json()) as Array<Record<string, unknown>>;
            allRows.push(...batch);
            if (batch.length < pageSize) break;
            offset += pageSize;
          }

          const rows = allRows.filter(
            (r) => !String(r.organization_type || '').startsWith('tu_')
          );

          const submissions = rows.map((row) => {
            const unsubscribed = isRowUnsubscribed(row);
            return {
              id: row.id,
              type: row.type,
              name: row.name,
              email: row.email,
              organization: row.organization,
              organizationType: row.organization_type,
              subject: row.subject,
              message: row.message,
              createdAt: row.created_at,
              reviewed: row.reviewed,
              emailDelivered: row.email_delivered,
              emailChannel: row.email_channel,
              subscriptionStatus:
                row.type === 'newsletter'
                  ? unsubscribed
                    ? 'unsubscribed'
                    : 'active'
                  : undefined,
              unsubscribedAt:
                unsubscribed && typeof row.organization === 'string'
                  ? row.organization
                  : undefined,
            };
          });

          return jsonResponse({ submissions });
        } catch {
          return jsonResponse(
            { error: 'Database connection failed.' },
            500
          );
        }
      }

      // Admin: mark a submission reviewed or unreviewed
      const patchMatch = url.pathname.match(
        /^\/api\/admin\/submissions\/([^/]+)$/
      );

      if (patchMatch && request.method === 'PATCH') {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser) {
          return jsonResponse(
            { error: 'Authentication required.' },
            401
          );
        }

        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        const id = decodeURIComponent(patchMatch[1]);

        if (!isValidUuid(id)) {
          return jsonResponse(
            { error: 'Invalid submission ID.' },
            400
          );
        }

        let body: Record<string, unknown>;

        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse(
            { error: 'Invalid JSON request body.' },
            400
          );
        }

        if (typeof body.reviewed !== 'boolean') {
          return jsonResponse(
            { error: 'The reviewed field must be true or false.' },
            400
          );
        }

        try {
          const res = await supabaseSubmissionsRequest(
            env,
            `?id=eq.${encodeURIComponent(id)}`,
            {
              method: 'PATCH',
              headers: {
                Prefer: 'return=representation',
              },
              body: JSON.stringify({
                reviewed: body.reviewed,
              }),
            }
          );

          if (!res.ok) {
            return jsonResponse(
              { error: 'Could not update submission.' },
              502
            );
          }

          const rows = (await res.json()) as Array<
            Record<string, unknown>
          >;

          if (!rows.length) {
            return jsonResponse(
              { error: 'Submission not found.' },
              404
            );
          }

          return jsonResponse({
            ok: true,
            submission: {
              id: rows[0].id,
              reviewed: rows[0].reviewed,
            },
          });
        } catch {
          return jsonResponse(
            { error: 'Database update failed.' },
            500
          );
        }
      }

      // Admin: delete a submission
      if (patchMatch && request.method === 'DELETE') {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser) {
          return jsonResponse(
            { error: 'Authentication required.' },
            401
          );
        }

        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        const id = decodeURIComponent(patchMatch[1]);

        if (!isValidUuid(id)) {
          return jsonResponse(
            { error: 'Invalid submission ID.' },
            400
          );
        }

        try {
          const res = await supabaseSubmissionsRequest(
            env,
            `?id=eq.${encodeURIComponent(id)}`,
            {
              method: 'DELETE',
              headers: {
                Prefer: 'return=representation',
              },
            }
          );

          if (!res.ok) {
            return jsonResponse(
              { error: 'Could not delete submission.' },
              502
            );
          }

          const rows = (await res.json()) as unknown[];

          if (!rows.length) {
            return jsonResponse(
              { error: 'Submission not found.' },
              404
            );
          }

          return jsonResponse({ ok: true });
        } catch {
          return jsonResponse(
            { error: 'Database delete failed.' },
            500
          );
        }
      }

      // Public one-click or manual newsletter unsubscribe
      if (url.pathname === '/api/newsletter/unsubscribe') {
        const secret = getUnsubscribeSecret(env);
        const nowIso = new Date().toISOString();

        if (request.method === 'GET') {
          const emailParam = stripHeaderNewlines(
            url.searchParams.get('email') || ''
          ).toLowerCase();
          const tokenParam = (url.searchParams.get('token') || '').trim();
          const wantsJson = (request.headers.get('accept') || '').includes('application/json');

          if (!isValidEmail(emailParam) || !(await verifyUnsubscribeToken(emailParam, tokenParam, secret))) {
            if (wantsJson) {
              return jsonResponse({ error: 'Invalid or expired unsubscribe link.' }, 400);
            }
            return buildUnsubscribeHtmlPage(
              emailParam,
              false,
              'This unsubscribe link is invalid or incomplete. Please use the unsubscribe form on www.grseirefugeesports.org/unsubscribe.'
            );
          }

          try {
            await supabaseSubmissionsRequest(
              env,
              `?type=eq.newsletter&email=eq.${encodeURIComponent(emailParam)}`,
              {
                method: 'PATCH',
                headers: { Prefer: 'return=minimal' },
                body: JSON.stringify({
                  organization_type: 'unsubscribed',
                  organization: nowIso,
                }),
              }
            );
          } catch {
            if (wantsJson) {
              return jsonResponse({ error: 'Unable to update subscription preference.' }, 502);
            }
            return buildUnsubscribeHtmlPage(
              emailParam,
              false,
              'Unable to process your unsubscribe request right now. Please try again shortly.'
            );
          }

          if (wantsJson) {
            return jsonResponse({ ok: true, email: emailParam, unsubscribed: true });
          }
          return buildUnsubscribeHtmlPage(emailParam, true);
        }

        if (request.method === 'POST') {
          if (isWorkerRateLimited(getClientIp(request), 'newsletter')) {
            return jsonResponse({ error: 'Too many requests. Please wait a moment.' }, 429);
          }

          let body: Record<string, unknown> = {};
          const contentType = request.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          }

          if (typeof body.website_url === 'string' && body.website_url.trim()) {
            return jsonResponse({ error: 'Spam protection triggered.' }, 400);
          }

          const email = stripHeaderNewlines(
            String(
              body.email || url.searchParams.get('email') || ''
            )
          ).toLowerCase();
          const token = String(body.token || url.searchParams.get('token') || '').trim();

          if (!isValidEmail(email)) {
            return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
          }

          if (token) {
            const validToken = await verifyUnsubscribeToken(email, token, secret);
            if (!validToken) {
              return jsonResponse(
                { error: 'Invalid or expired one-click unsubscribe token.' },
                400
              );
            }
          }

          try {
            const checkRes = await supabaseSubmissionsRequest(
              env,
              `?type=eq.newsletter&email=eq.${encodeURIComponent(email)}&select=id&limit=1`
            );
            if (checkRes.ok) {
              const matched = (await checkRes.json()) as Array<{ id?: string }>;
              if (matched.length > 0) {
                const patchRes = await supabaseSubmissionsRequest(
                  env,
                  `?type=eq.newsletter&email=eq.${encodeURIComponent(email)}`,
                  {
                    method: 'PATCH',
                    headers: { Prefer: 'return=minimal' },
                    body: JSON.stringify({
                      organization_type: 'unsubscribed',
                      organization: nowIso,
                    }),
                  }
                );
                if (!patchRes.ok) {
                  return jsonResponse(
                    { error: 'Could not update your unsubscribe preference.' },
                    502
                  );
                }
              }
            }

            return jsonResponse({
              ok: true,
              email,
              unsubscribed: true,
              method: token ? 'one-click' : 'manual',
            });
          } catch {
            return jsonResponse({ error: 'Unable to unsubscribe right now.' }, 500);
          }
        }
      }

      // Admin: bulk import or add newsletter subscribers (up to 500 per request)
      if (
        url.pathname === '/api/admin/newsletter/subscribers' &&
        request.method === 'POST'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser) {
          return jsonResponse(
            { error: 'Authentication required.' },
            401
          );
        }

        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
        }

        const rawEntries = Array.isArray(body.subscribers) ? body.subscribers : [];
        if (rawEntries.length === 0) {
          return jsonResponse(
            { error: 'Please enter at least one valid email address.' },
            400
          );
        }
        if (rawEntries.length > 500) {
          return jsonResponse(
            { error: 'Maximum 500 subscribers per import batch.' },
            400
          );
        }

        const candidateMap = new Map<string, string>();
        let invalidCount = 0;

        for (const item of rawEntries) {
          const emailRaw =
            typeof item === 'string'
              ? item
              : item && typeof item === 'object' && typeof (item as Record<string, unknown>).email === 'string'
              ? String((item as Record<string, unknown>).email)
              : '';
          const nameRaw =
            item && typeof item === 'object' && typeof (item as Record<string, unknown>).name === 'string'
              ? String((item as Record<string, unknown>).name).trim().slice(0, 120)
              : '';
          const normalized = stripHeaderNewlines(emailRaw).toLowerCase();
          if (!isValidEmail(normalized)) {
            invalidCount++;
            continue;
          }
          if (!candidateMap.has(normalized)) {
            candidateMap.set(normalized, nameRaw || 'Newsletter Subscriber');
          }
        }

        if (candidateMap.size === 0) {
          return jsonResponse(
            { error: 'No valid email addresses found in your input.' },
            400
          );
        }

        try {
          const existingEmails = new Set<string>();
          const unsubscribedEmails = new Set<string>();
          const pageSize = 1000;
          let offset = 0;

          while (offset < 10000) {
            const existingRes = await supabaseSubmissionsRequest(
              env,
              `?type=eq.newsletter&select=email,organization_type,email_channel&limit=${pageSize}&offset=${offset}`
            );
            if (!existingRes.ok) {
              return jsonResponse(
                { error: 'Could not verify existing subscribers.' },
                502
              );
            }
            const existingRows = (await existingRes.json()) as Array<Record<string, unknown>>;
            for (const row of existingRows) {
              if (typeof row.email === 'string') {
                const cleaned = stripHeaderNewlines(row.email).toLowerCase();
                existingEmails.add(cleaned);
                if (
                  row.organization_type === 'unsubscribed' ||
                  row.email_channel === 'unsubscribed'
                ) {
                  unsubscribedEmails.add(cleaned);
                }
              }
            }
            if (existingRows.length < pageSize) break;
            offset += pageSize;
          }

          const toInsert: Array<Record<string, unknown>> = [];
          let skippedDuplicates = 0;
          let skippedUnsubscribed = 0;

          for (const [email, name] of candidateMap.entries()) {
            if (unsubscribedEmails.has(email)) {
              skippedUnsubscribed++;
              continue;
            }
            if (existingEmails.has(email)) {
              skippedDuplicates++;
              continue;
            }
            toInsert.push({
              type: 'newsletter',
              name,
              email,
              organization: null,
              organization_type: 'active',
              subject: 'Newsletter Subscription',
              message: `Subscriber (${email}) added to receive GRSEI programme updates and stories.`,
              reviewed: true,
              email_delivered: true,
              email_channel: 'admin-import',
            });
          }

          for (let i = 0; i < toInsert.length; i += 100) {
            const chunk = toInsert.slice(i, i + 100);
            const insertRes = await supabaseSubmissionsRequest(env, '', {
              method: 'POST',
              headers: {
                Prefer: 'return=minimal',
              },
              body: JSON.stringify(chunk),
            });
            if (!insertRes.ok) {
              return jsonResponse(
                { error: 'Database failed while saving imported subscribers.' },
                502
              );
            }
          }

          return jsonResponse({
            ok: true,
            addedCount: toInsert.length,
            skippedDuplicates,
            skippedUnsubscribed,
            invalidCount,
            totalSubscribers: existingEmails.size + toInsert.length,
          });
        } catch {
          return jsonResponse(
            { error: 'Unable to import subscribers right now.' },
            500
          );
        }
      }

      // Admin: bulk delete selected newsletter subscribers
      if (
        url.pathname === '/api/admin/newsletter/subscribers/bulk-delete' &&
        request.method === 'POST'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const rawIds = Array.isArray(body.ids) ? body.ids : [];
        const validIds = Array.from(
          new Set(
            rawIds
              .filter((id): id is string => typeof id === 'string' && isValidUuid(id))
          )
        );

        if (validIds.length === 0 || validIds.length > 500) {
          return jsonResponse(
            { error: 'Select between 1 and 500 valid subscriber records to delete.' },
            400
          );
        }

        try {
          let deletedCount = 0;
          for (let i = 0; i < validIds.length; i += 100) {
            const chunk = validIds.slice(i, i + 100);
            const inFilter = chunk.map((id) => encodeURIComponent(id)).join(',');
            const delRes = await supabaseSubmissionsRequest(
              env,
              `?type=eq.newsletter&id=in.(${inFilter})`,
              {
                method: 'DELETE',
                headers: { Prefer: 'return=representation' },
              }
            );
            if (!delRes.ok) {
              return jsonResponse(
                { error: 'Failed while deleting selected subscribers.' },
                502
              );
            }
            const deletedRows = (await delRes.json().catch(() => [])) as unknown[];
            deletedCount += deletedRows.length;
          }

          return jsonResponse({ ok: true, deletedCount });
        } catch {
          return jsonResponse({ error: 'Database delete failed.' }, 500);
        }
      }

      // Admin: delete ALL newsletter subscribers (requires explicit DELETE ALL confirmation)
      if (
        url.pathname === '/api/admin/newsletter/subscribers/delete-all' &&
        request.method === 'POST'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        if (body.confirmText !== 'DELETE ALL') {
          return jsonResponse(
            { error: 'Confirmation phrase DELETE ALL is required.' },
            400
          );
        }

        try {
          const delRes = await supabaseSubmissionsRequest(
            env,
            '?type=eq.newsletter',
            {
              method: 'DELETE',
              headers: { Prefer: 'return=representation' },
            }
          );
          if (!delRes.ok) {
            return jsonResponse(
              { error: 'Could not delete newsletter subscribers.' },
              502
            );
          }
          const deletedRows = (await delRes.json().catch(() => [])) as unknown[];
          return jsonResponse({ ok: true, deletedCount: deletedRows.length });
        } catch {
          return jsonResponse({ error: 'Database delete-all failed.' }, 500);
        }
      }

      // Admin: broadcast newsletter email (supports testSend to admin OR confirmed send to active subscribers)
      if (
        url.pathname === '/api/admin/newsletter/send' &&
        request.method === 'POST'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser) {
          return jsonResponse(
            { error: 'Authentication required.' },
            401
          );
        }

        if (authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
        }

        const isTestSend = body.testSend === true;
        if (!isTestSend && body.confirmed !== true) {
          return jsonResponse(
            { error: 'Explicit send confirmation is required before emailing subscribers.' },
            400
          );
        }

        const { campaign, error: validationErr } = sanitizeCampaignPayload(body);
        if (validationErr || !campaign) {
          return jsonResponse(
            { error: validationErr || 'Invalid newsletter content.' },
            400
          );
        }

        const apiKey = env.RESEND_API_KEY?.trim();
        if (!apiKey) {
          return jsonResponse(
            {
              error:
                'Email relay is not configured. Add RESEND_API_KEY in Cloudflare Workers secrets.',
            },
            400
          );
        }

        const requestedSender =
          typeof (body as Record<string, unknown>)?.senderEmail === 'string'
            ? String((body as Record<string, unknown>).senderEmail).trim().toLowerCase()
            : NO_REPLY_EMAIL;
        const activeSenderAddr = ALLOWED_SENDER_EMAILS.has(requestedSender)
          ? requestedSender
          : NO_REPLY_EMAIL;
        const fromAddress = `GRSEI Refugee Sports Entertainment Initiative <${activeSenderAddr}>`;
        const replyToAddress = activeSenderAddr;
        const secret = getUnsubscribeSecret(env);

        if (isTestSend) {
          const token = await signUnsubscribeToken(FOUNDER_EMAIL, secret);
          const unsubUrl = token
            ? `${GRSEI_WEBSITE_BASE}/unsubscribe?email=${encodeURIComponent(
                FOUNDER_EMAIL
              )}&token=${encodeURIComponent(token)}`
            : `${GRSEI_WEBSITE_BASE}/unsubscribe?email=${encodeURIComponent(FOUNDER_EMAIL)}`;

          const rendered = renderGrseiNewsletterEmail(campaign, {
            unsubscribeUrl: unsubUrl,
          });
          const testSubject = `[TEST] ${rendered.subject}`;

          try {
            const res = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: fromAddress,
                to: [FOUNDER_EMAIL],
                reply_to: replyToAddress,
                subject: testSubject,
                text: rendered.text,
                html: rendered.html,
              }),
            });
            if (!res.ok) {
              const errBody = (await res.json().catch(() => ({}))) as { message?: string };
              return jsonResponse(
                { error: errBody?.message || `Email provider returned ${res.status}` },
                502
              );
            }
            return jsonResponse({
              ok: true,
              testSent: true,
              recipient: FOUNDER_EMAIL,
              subject: testSubject,
            });
          } catch {
            return jsonResponse({ error: 'Failed to reach email delivery provider.' }, 502);
          }
        }

        let activeEmails: string[] = [];
        let skippedUnsubscribed = 0;

        try {
          const allSubscribers = new Map<string, boolean>();
          const pageSize = 1000;
          let offset = 0;

          while (offset < 10000) {
            const subRes = await supabaseSubmissionsRequest(
              env,
              `?type=eq.newsletter&select=email,organization_type,email_channel&order=created_at.desc&limit=${pageSize}&offset=${offset}`
            );
            if (!subRes.ok) {
              return jsonResponse(
                { error: 'Could not load newsletter subscribers from database.' },
                502
              );
            }
            const rows = (await subRes.json()) as Array<Record<string, unknown>>;
            for (const row of rows) {
              if (typeof row.email === 'string') {
                const cleaned = stripHeaderNewlines(row.email).toLowerCase();
                if (!isValidEmail(cleaned)) continue;
                const unsub =
                  row.organization_type === 'unsubscribed' ||
                  row.email_channel === 'unsubscribed';
                if (unsub || !allSubscribers.has(cleaned)) {
                  allSubscribers.set(cleaned, unsub || allSubscribers.get(cleaned) === true);
                }
              }
            }
            if (rows.length < pageSize) break;
            offset += pageSize;
          }

          for (const [email, isUnsub] of allSubscribers.entries()) {
            if (isUnsub) {
              skippedUnsubscribed++;
            } else {
              activeEmails.push(email);
            }
          }
        } catch {
          return jsonResponse(
            { error: 'Database connection failed while loading subscribers.' },
            500
          );
        }

        if (activeEmails.length === 0) {
          return jsonResponse(
            {
              error:
                skippedUnsubscribed > 0
                  ? 'All stored contacts have unsubscribed. No active subscribers to send to.'
                  : 'There are no active newsletter subscribers yet.',
            },
            400
          );
        }

        // Resend Batch API permits up to 100 individualized emails per request; use 45 for reliability.
        const BATCH_SIZE = 45;
        let sentCount = 0;
        let failedBatches = 0;
        let lastErrorMessage = '';
        let sendMethod: 'resend-batch' | 'resend-bcc' = 'resend-batch';

        const totalBatches = Math.ceil(activeEmails.length / BATCH_SIZE);

        for (let b = 0; b < totalBatches; b++) {
          const batch = activeEmails.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
          if (b > 0) {
            await new Promise((resolve) => setTimeout(resolve, 650));
          }

          const batchPayload = await Promise.all(
            batch.map(async (recipientEmail) => {
              const token = await signUnsubscribeToken(recipientEmail, secret);
              const pageUnsubUrl = token
                ? `${GRSEI_WEBSITE_BASE}/unsubscribe?email=${encodeURIComponent(
                    recipientEmail
                  )}&token=${encodeURIComponent(token)}`
                : `${GRSEI_WEBSITE_BASE}/unsubscribe?email=${encodeURIComponent(recipientEmail)}`;
              const apiUnsubUrl = token
                ? `${GRSEI_WEBSITE_BASE}/api/newsletter/unsubscribe?email=${encodeURIComponent(
                    recipientEmail
                  )}&token=${encodeURIComponent(token)}`
                : pageUnsubUrl;

              const rendered = renderGrseiNewsletterEmail(campaign, {
                unsubscribeUrl: pageUnsubUrl,
              });

              return {
                from: fromAddress,
                to: [recipientEmail],
                reply_to: replyToAddress,
                subject: rendered.subject,
                text: rendered.text,
                html: rendered.html,
                headers: {
                  'List-Unsubscribe': `<${apiUnsubUrl}>, <${pageUnsubUrl}>`,
                  'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
                },
              };
            })
          );

          const sendBatchCall = () =>
            fetch('https://api.resend.com/emails/batch', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(batchPayload),
            });

          try {
            let resendRes = await sendBatchCall();
            if (resendRes.status === 429) {
              await new Promise((resolve) => setTimeout(resolve, 1300));
              resendRes = await sendBatchCall();
            }

            if (resendRes.status === 404 || resendRes.status === 405) {
              // Fallback to BCC chunk if batch endpoint is unavailable
              sendMethod = 'resend-bcc';
              const fallbackRendered = renderGrseiNewsletterEmail(campaign, {
                unsubscribeUrl: `${GRSEI_WEBSITE_BASE}/unsubscribe`,
              });
              resendRes = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  from: fromAddress,
                  to: [activeSenderAddr],
                  bcc: batch,
                  reply_to: replyToAddress,
                  subject: fallbackRendered.subject,
                  text: fallbackRendered.text,
                  html: fallbackRendered.html,
                }),
              });
            }

            if (resendRes.ok) {
              sentCount += batch.length;
            } else {
              failedBatches++;
              const errBody = (await resendRes.json().catch(() => ({}))) as {
                message?: string;
              };
              lastErrorMessage =
                errBody?.message || `Email provider returned status ${resendRes.status}`;
            }
          } catch {
            failedBatches++;
            lastErrorMessage = 'Failed to reach Resend email API.';
          }
        }

        if (sentCount === 0) {
          return jsonResponse(
            {
              error:
                lastErrorMessage ||
                'Email provider rejected the newsletter broadcast.',
            },
            502
          );
        }

        return jsonResponse({
          ok: true,
          sentCount,
          skippedUnsubscribed,
          totalActiveSubscribers: activeEmails.length,
          batches: totalBatches,
          failedBatches,
          sendMethod,
        });
      }

      // Talent Unbound public feed
      if (
        url.pathname === '/api/talent/feed' &&
        request.method === 'GET'
      ) {
        try {
          const viewer = await verifySupabaseJwt(
            request.headers.get('Authorization')
          );
          const [creatorsRes, postsRes, socialRows, metaMap] = await Promise.all([
            fetch(
              `${SUPABASE_URL}/rest/v1/talent_creators?status=neq.rejected&select=id,full_name,stage_name,category,level,referral_count,social_link_1,social_link_2&order=submitted_at.desc`,
              {
                headers: {
                  apikey: SUPABASE_PUBLISHABLE_KEY,
                },
              }
            ),
            fetch(
              `${SUPABASE_URL}/rest/v1/talent_posts?published=eq.true&select=*&order=created_at.desc`,
              {
                headers: {
                  apikey: SUPABASE_PUBLISHABLE_KEY,
                },
              }
            ),
            env.SUPABASE_SECRET_KEY?.trim()
              ? listWorkerSocialRows(env)
              : Promise.resolve([] as WorkerSocialRow[]),
            env.SUPABASE_SECRET_KEY?.trim()
              ? fetchWorkerCreatorProfileMetaMap(env)
              : Promise.resolve(new Map()),
          ]);

          if (creatorsRes.ok && postsRes.ok) {
            const creators = (await creatorsRes.json()) as Array<
              Record<string, unknown>
            >;
            const rawPosts = (await postsRes.json()) as Array<
              Record<string, unknown>
            >;
            const social = buildWorkerSocialSummary(socialRows, viewer?.id);

            const approvedCreatorIds = new Set(
              creators.map((creator) => String(creator.id || ''))
            );
            const posts = rawPosts
              .filter((post) => approvedCreatorIds.has(String(post.creator_id || '')))
              .map((p) => {
                const pid = String(p.id || '');
                const cid = String(p.creator_id || '');
                const meta = metaMap.get(cid);
                const stats = social.postStats[pid];
                return {
                  id: p.id,
                  creatorId: p.creator_id,
                  creatorName: meta?.stageName || p.creator_name,
                  creatorAvatarUrl: meta?.avatarUrl || undefined,
                  creatorCategory: meta?.category || p.creator_category,
                  creatorLevel: p.creator_level,
                  title: p.title,
                  caption: p.caption || '',
                  mediaType: p.media_type,
                  mediaUrl: p.media_url,
                  youtubeUrl: p.youtube_url || undefined,
                  published: Boolean(p.published),
                  createdAt: p.created_at,
                  viewsCount: stats?.viewsCount || 0,
                  likesCount: stats?.likesCount || 0,
                  commentsCount: stats?.commentsCount || 0,
                  likedByMe: Boolean(stats?.likedByMe),
                  savedByMe: Boolean(stats?.savedByMe),
                };
              });

            const featuredCreators = creators.map((c) => {
              const cid = String(c.id || '');
              const meta = metaMap.get(cid);
              return {
                id: c.id,
                displayName:
                  meta?.stageName ||
                  String(c.stage_name || '').trim() ||
                  c.full_name,
                category: meta?.category || c.category,
                level: c.level || 'Starter',
                referralCount: Number(c.referral_count) || 0,
                socialLink1: c.social_link_1,
                socialLink2: c.social_link_2,
                avatarUrl: meta?.avatarUrl || undefined,
              };
            });

            return jsonResponse({
              posts,
              featuredCreators,
              stats: {
                verifiedCreators: featuredCreators.length,
                publishedWorks: posts.length,
              },
            });
          }
        } catch {
          // Return an empty feed if the query fails.
        }

        return jsonResponse({
          posts: [],
          featuredCreators: [],
          stats: {
            verifiedCreators: 0,
            publishedWorks: 0,
          },
        });
      }

      // Talent Unbound instant creator signup (creates auto-confirmed Auth user + saves profile)
      if (
        url.pathname === '/api/talent/signup' &&
        request.method === 'POST'
      ) {
        const ip =
          request.headers.get('cf-connecting-ip') ||
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
          'unknown';

        if (isWorkerRateLimited(ip, 'inquiry')) {
          return jsonResponse(
            { error: 'Too many requests. Please wait a few minutes and try again.' },
            429
          );
        }

        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            {
              error: 'Server-assisted signup requires SUPABASE_SECRET_KEY.',
              code: 'SIGNUP_ADMIN_NOT_CONFIGURED',
            },
            503
          );
        }

        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
        }

        const fullName =
          typeof body.fullName === 'string' ? stripHeaderNewlines(body.fullName) : '';
        const phone = sanitizePhone(body.phone);
        const stageName =
          typeof body.stageName === 'string' ? stripHeaderNewlines(body.stageName) : '';
        const email =
          typeof body.email === 'string'
            ? stripHeaderNewlines(body.email).toLowerCase()
            : '';
        const password = typeof body.password === 'string' ? body.password : '';
        const category =
          typeof body.category === 'string' && body.category.trim()
            ? stripHeaderNewlines(body.category).slice(0, 80)
            : 'Creator';
        const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 600) : '';
        const socialLink1 = normalizeWorkerSocialUrl(body.socialLink1);
        const socialLink2 = normalizeWorkerSocialUrl(body.socialLink2);
        const rawReferral =
          typeof body.referredByCode === 'string'
            ? stripHeaderNewlines(body.referredByCode).toUpperCase()
            : '';

        if (fullName.length < 2 || fullName.length > 120) {
          return jsonResponse(
            { error: 'Please enter your full name (2–120 characters).' },
            400
          );
        }
        if (!isValidEmail(email)) {
          return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
        }
        if (phone.replace(/\D/g, '').length < 6) {
          return jsonResponse(
            { error: 'Please enter a valid phone number.' },
            400
          );
        }
        if (password.length < 8 || password.length > 128) {
          return jsonResponse(
            { error: 'Password must be between 8 and 128 characters.' },
            400
          );
        }

        let userId = '';
        try {
          const createUserRes = await supabaseServiceRequest(
            env,
            '/auth/v1/admin/users',
            {
              method: 'POST',
              body: JSON.stringify({
                email,
                password,
                email_confirm: true,
                user_metadata: {
                  full_name: fullName,
                  phone,
                  stage_name: stageName || null,
                },
              }),
            }
          );

          if (createUserRes.ok) {
            const created = (await createUserRes.json()) as { id?: string };
            userId = created.id || '';
          } else {
            const errJson = (await createUserRes.json().catch(() => ({}))) as {
              msg?: string;
              message?: string;
              error_code?: string;
            };
            const errText = `${errJson.error_code || ''} ${errJson.msg || ''} ${
              errJson.message || ''
            }`.toLowerCase();

            if (
              createUserRes.status === 422 ||
              errText.includes('already') ||
              errText.includes('exists')
            ) {
              // Check if user was previously stuck with unconfirmed email & no creator profile
              const searchRes = await supabaseServiceRequest(
                env,
                `/auth/v1/admin/users?filter=${encodeURIComponent(email)}&per_page=20`
              );
              if (searchRes.ok) {
                const searchData = (await searchRes.json()) as {
                  users?: Array<{
                    id?: string;
                    email?: string;
                    email_confirmed_at?: string | null;
                  }>;
                };
                const exactUser = (searchData.users || []).find(
                  (u) => (u.email || '').toLowerCase() === email
                );
                if (exactUser?.id && !exactUser.email_confirmed_at) {
                  const profRes = await supabaseServiceRequest(
                    env,
                    `/rest/v1/talent_creators?id=eq.${encodeURIComponent(
                      exactUser.id
                    )}&select=id&limit=1`
                  );
                  const profRows = profRes.ok
                    ? ((await profRes.json()) as Array<{ id?: string }>)
                    : [];
                  if (profRows.length === 0) {
                    const confirmRes = await supabaseServiceRequest(
                      env,
                      `/auth/v1/admin/users/${encodeURIComponent(exactUser.id)}`,
                      {
                        method: 'PUT',
                        body: JSON.stringify({
                          email_confirm: true,
                          password,
                          user_metadata: {
                            full_name: fullName,
                            stage_name: stageName || null,
                          },
                        }),
                      }
                    );
                    if (confirmRes.ok) {
                      userId = exactUser.id;
                    }
                  }
                }
              }

              if (!userId) {
                return jsonResponse(
                  {
                    error:
                      'This email is already registered. Please switch to "Creator Login" to sign in, or use "Reset Password".',
                    code: 'ALREADY_REGISTERED',
                  },
                  409
                );
              }
            } else {
              return jsonResponse(
                {
                  error:
                    errJson.msg ||
                    errJson.message ||
                    'Unable to create your creator account.',
                },
                400
              );
            }
          }
        } catch {
          return jsonResponse(
            { error: 'Unable to reach authentication service. Please try again.' },
            502
          );
        }

        if (!userId) {
          return jsonResponse(
            { error: 'Account creation did not return a user ID.' },
            500
          );
        }

        // Validate optional referral code
        let matchedReferredByCode: string | null = null;
        if (rawReferral) {
          try {
            const refRes = await supabaseServiceRequest(
              env,
              `/rest/v1/talent_creators?referral_code=ilike.${encodeURIComponent(
                rawReferral
              )}&select=id,referral_code&limit=1`
            );
            if (refRes.ok) {
              const refRows = (await refRes.json()) as Array<{
                id?: string;
                referral_code?: string;
              }>;
              if (
                refRows.length > 0 &&
                refRows[0].id !== userId &&
                refRows[0].referral_code
              ) {
                matchedReferredByCode = refRows[0].referral_code;
              }
            }
          } catch {
            // Optional referral check
          }
        }

        const referralCode = generateWorkerReferralCode(fullName);
        const submittedAt = new Date().toISOString();
        const dbRow: Record<string, unknown> = {
          id: userId,
          email,
          full_name: fullName,
          phone: phone || null,
          stage_name: stageName || null,
          category,
          bio: bio || null,
          auth_provider: 'email',
          social_link_1: socialLink1 || '',
          social_link_2: socialLink2 || '',
          status: 'pending',
          submitted_at: submittedAt,
          referral_code: referralCode,
          referred_by_code: matchedReferredByCode,
          referral_count: 0,
          level: 'Starter',
        };

        const insertRes = await upsertTalentCreatorRowSafe(env, dbRow);
        const savedRows = insertRes.ok
          ? ((await insertRes.json().catch(() => [dbRow])) as Array<
              Record<string, unknown>
            >)
          : [dbRow];
        const creator = {
          ...mapWorkerCreatorRow(savedRows[0] || dbRow),
          phone: phone || undefined,
          status: 'pending' as const,
        };

        // Save backup profile copy inside auth user_metadata (always stores phone & active status)
        await supabaseServiceRequest(
          env,
          `/auth/v1/admin/users/${encodeURIComponent(userId)}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              user_metadata: {
                full_name: fullName,
                phone,
                stage_name: stageName || null,
                talent_profile: creator,
              },
            }),
          }
        ).catch(() => undefined);

        if (matchedReferredByCode) {
          await syncReferrerStats(env, matchedReferredByCode);
        }

        // Notify GRSEI Admin + send Welcome Email from no-reply GRSEI
        let adminEmailOk = false;
        let welcomeEmailOk = false;
        if (env.RESEND_API_KEY?.trim()) {
          const adminSend = await sendViaResend(env, {
            type: 'contact',
            name: fullName,
            email,
            subject: `New Talent Unbound Member: ${fullName}`,
            message: [
              'New Talent Unbound Creator Registration on www.grseirefugeesports.org',
              `Full Name: ${fullName}`,
              ...(stageName ? [`Stage Name: ${stageName}`] : []),
              `Email: ${email}`,
              `Phone Number: ${phone || 'Not provided'}`,
              `Category: ${category}`,
              ...(socialLink1 ? [`Social Link 1: ${socialLink1}`] : []),
              ...(socialLink2 ? [`Social Link 2: ${socialLink2}`] : []),
              `Registered At: ${submittedAt}`,
              `Invite Code: ${referralCode}`,
              ...(matchedReferredByCode
                ? [`Invited By Code: ${matchedReferredByCode}`]
                : []),
              'View creators and live team chats inside /admin.',
            ].join('\n'),
          });
          adminEmailOk = adminSend.ok;
          welcomeEmailOk = await sendTalentCreatorWelcomeEmail(
            env,
            email,
            fullName,
            referralCode
          );
        }

        return jsonResponse(
          {
            ok: true,
            creator,
            autoConfirmed: true,
            emailDelivered: adminEmailOk,
            welcomeEmailDelivered: welcomeEmailOk,
          },
          201
        );
      }

      // Signed-in creator profile, posts & invited friends
      if (url.pathname === '/api/talent/me' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }

        try {
          const creatorRes = await supabaseServiceRequest(
            env,
            `/rest/v1/talent_creators?id=eq.${encodeURIComponent(
              authUser.id
            )}&select=*&limit=1`
          );
          if (!creatorRes.ok) {
            return jsonResponse({ creator: null, posts: [], invitedFriends: [] });
          }
          const creatorRows = (await creatorRes.json()) as Array<
            Record<string, unknown>
          >;
          if (!creatorRows.length) {
            return jsonResponse({ creator: null, posts: [], invitedFriends: [] });
          }
          const creator = mapWorkerCreatorRow(creatorRows[0]);

          const [postsRes, friendsRes] = await Promise.all([
            supabaseServiceRequest(
              env,
              `/rest/v1/talent_posts?creator_id=eq.${encodeURIComponent(
                authUser.id
              )}&select=*&order=created_at.desc`
            ),
            creator.referralCode
              ? supabaseServiceRequest(
                  env,
                  `/rest/v1/talent_creators?referred_by_code=ilike.${encodeURIComponent(
                    creator.referralCode
                  )}&select=id,full_name,stage_name,category,status,submitted_at&order=submitted_at.desc`
                )
              : Promise.resolve(null),
          ]);

          const rawPosts =
            postsRes.ok
              ? ((await postsRes.json()) as Array<Record<string, unknown>>)
              : [];
          const posts = rawPosts.map(mapWorkerPostRow);

          const rawFriends =
            friendsRes && friendsRes.ok
              ? ((await friendsRes.json()) as Array<Record<string, unknown>>)
              : [];
          const invitedFriends = rawFriends
            .filter((f) => String(f.id || '') !== creator.id)
            .map((f) => ({
              id: String(f.id || ''),
              name:
                String(f.stage_name || '').trim() || String(f.full_name || ''),
              category: String(f.category || ''),
              status:
                (f.status as 'pending' | 'approved' | 'rejected') || 'pending',
              submittedAt: String(f.submitted_at || ''),
            }));

          const activeInvitedCount = invitedFriends.filter(
            (f) => f.status !== 'rejected'
          ).length;
          const finalCount = Math.max(activeInvitedCount, creator.referralCount);
          const finalCreator = {
            ...creator,
            referralCount: finalCount,
            level: computeWorkerTalentLevel(finalCount),
          };

          return jsonResponse({
            creator: finalCreator,
            posts,
            invitedFriends,
          });
        } catch {
          return jsonResponse({ creator: null, posts: [], invitedFriends: [] });
        }
      }

      // Register or update creator profile (for OAuth or updating social links)
      if (
        url.pathname === '/api/talent/register' &&
        request.method === 'POST'
      ) {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }

        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }

        const fullName =
          typeof body.fullName === 'string' ? stripHeaderNewlines(body.fullName) : '';
        const phone = sanitizePhone(body.phone);
        const stageName =
          typeof body.stageName === 'string' ? stripHeaderNewlines(body.stageName) : '';
        const category =
          typeof body.category === 'string' && body.category.trim()
            ? stripHeaderNewlines(body.category).slice(0, 80)
            : 'Creator';
        const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 600) : '';
        const socialLink1 = normalizeWorkerSocialUrl(body.socialLink1);
        const socialLink2 = normalizeWorkerSocialUrl(body.socialLink2);
        const rawReferral =
          typeof body.referredByCode === 'string'
            ? stripHeaderNewlines(body.referredByCode).toUpperCase()
            : '';

        if (!fullName || fullName.length > 120) {
          return jsonResponse(
            { error: 'Please provide your full name (max 120 characters).' },
            400
          );
        }

        const existingRes = await supabaseServiceRequest(
          env,
          `/rest/v1/talent_creators?id=eq.${encodeURIComponent(
            authUser.id
          )}&select=*&limit=1`
        );
        const existingRows = existingRes.ok
          ? ((await existingRes.json()) as Array<Record<string, unknown>>)
          : [];
        const existing = existingRows[0]
          ? mapWorkerCreatorRow(existingRows[0])
          : null;
        const isNew = !existing;

        let matchedReferredByCode: string | null =
          existing?.referredByCode || null;
        if (isNew && rawReferral) {
          const refRes = await supabaseServiceRequest(
            env,
            `/rest/v1/talent_creators?referral_code=ilike.${encodeURIComponent(
              rawReferral
            )}&select=id,referral_code&limit=1`
          );
          if (refRes.ok) {
            const refRows = (await refRes.json()) as Array<{
              id?: string;
              referral_code?: string;
            }>;
            if (
              refRows.length > 0 &&
              refRows[0].id !== authUser.id &&
              refRows[0].referral_code
            ) {
              matchedReferredByCode = refRows[0].referral_code;
            }
          }
        }

        const referralCode =
          existing?.referralCode || generateWorkerReferralCode(fullName);
        const dbRow: Record<string, unknown> = {
          id: authUser.id,
          email: authUser.email,
          full_name: fullName,
          phone: phone || existing?.phone || null,
          stage_name: stageName || null,
          category,
          bio: bio || null,
          auth_provider: existing?.authProvider || authUser.provider,
          social_link_1: socialLink1 || existing?.socialLink1 || '',
          social_link_2: socialLink2 || existing?.socialLink2 || '',
          status: existing?.status || 'pending',
          submitted_at: existing?.submittedAt || new Date().toISOString(),
          referral_code: referralCode,
          referred_by_code: matchedReferredByCode,
          referral_count: existing?.referralCount || 0,
          level: existing?.level || 'Starter',
        };

        const upsertRes = await upsertTalentCreatorRowSafe(env, dbRow);
        const savedRows = upsertRes.ok
          ? ((await upsertRes.json().catch(() => [dbRow])) as Array<
              Record<string, unknown>
            >)
          : [dbRow];
        const creator = {
          ...mapWorkerCreatorRow(savedRows[0] || dbRow),
          phone: phone || existing?.phone || undefined,
        };

        await supabaseServiceRequest(
          env,
          `/auth/v1/admin/users/${encodeURIComponent(authUser.id)}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              user_metadata: {
                full_name: fullName,
                phone: creator.phone || null,
                stage_name: stageName || null,
                talent_profile: creator,
                talent_profile_draft: null,
              },
            }),
          }
        ).catch(() => undefined);

        if (isNew && matchedReferredByCode) {
          await syncReferrerStats(env, matchedReferredByCode);
        }

        let emailDelivered = false;
        if (isNew && env.RESEND_API_KEY?.trim()) {
          const sendRes = await sendViaResend(env, {
            type: 'contact',
            name: fullName,
            email: authUser.email,
            subject: `New Talent Unbound Member: ${fullName}`,
            message: [
              'New Talent Unbound Creator Registration on www.grseirefugeesports.org',
              `Full Name: ${fullName}`,
              `Email: ${authUser.email}`,
              `Phone Number: ${creator.phone || 'Not provided'}`,
              `Sign-In Method: ${authUser.provider.toUpperCase()}`,
              `Category: ${category}`,
              `Invite Code: ${referralCode}`,
              'View creators and live team chats inside /admin.',
            ].join('\n'),
          });
          emailDelivered = sendRes.ok;
          await sendTalentCreatorWelcomeEmail(
            env,
            authUser.email,
            fullName,
            referralCode
          );
        }

        return jsonResponse(
          {
            ok: true,
            creator,
            emailDelivered,
          },
          isNew ? 201 : 200
        );
      }

      // Upload photo or short video file for verified Talent Unbound creators (bypasses Storage bucket RLS safely via service role)
      if (url.pathname === '/api/talent/upload' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }

        const creatorRes = await supabaseServiceRequest(
          env,
          `/rest/v1/talent_creators?id=eq.${encodeURIComponent(
            authUser.id
          )}&select=id,status&limit=1`
        );
        const creatorRows = creatorRes.ok
          ? ((await creatorRes.json()) as Array<{ id?: string; status?: string }>)
          : [];
        const creatorRow = creatorRows[0];
        if (!creatorRow || creatorRow.status === 'rejected') {
          return jsonResponse(
            {
              error:
                creatorRow?.status === 'rejected'
                  ? 'Your creator account is currently suspended. Contact GRSEI via Live Team Chat.'
                  : 'Your creator account must be active to upload media.',
              code: 'CREATOR_NOT_APPROVED',
            },
            403
          );
        }

        const maxUploadBytes = 50 * 1024 * 1024;
        const contentLength = Number(request.headers.get('Content-Length') || 0);
        if (contentLength > maxUploadBytes) {
          return jsonResponse(
            { error: 'File is too large. Maximum allowed size is 50MB.' },
            413
          );
        }

        const rawContentType = String(request.headers.get('Content-Type') || '')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const rawFileName = decodeURIComponent(
          request.headers.get('X-File-Name') || ''
        ).toLowerCase();

        const mimeMap: Record<
          string,
          { ext: string; mime: string; mediaType: 'photo' | 'video' }
        > = {
          'image/jpeg': { ext: 'jpg', mime: 'image/jpeg', mediaType: 'photo' },
          'image/jpg': { ext: 'jpg', mime: 'image/jpeg', mediaType: 'photo' },
          'image/png': { ext: 'png', mime: 'image/png', mediaType: 'photo' },
          'image/webp': { ext: 'webp', mime: 'image/webp', mediaType: 'photo' },
          'image/gif': { ext: 'gif', mime: 'image/gif', mediaType: 'photo' },
          'video/mp4': { ext: 'mp4', mime: 'video/mp4', mediaType: 'video' },
          'video/webm': { ext: 'webm', mime: 'video/webm', mediaType: 'video' },
          'video/quicktime': {
            ext: 'mov',
            mime: 'video/quicktime',
            mediaType: 'video',
          },
          'video/x-m4v': { ext: 'm4v', mime: 'video/mp4', mediaType: 'video' },
        };

        let spec = mimeMap[rawContentType];
        if (!spec && rawFileName) {
          if (rawFileName.endsWith('.jpg') || rawFileName.endsWith('.jpeg')) {
            spec = mimeMap['image/jpeg'];
          } else if (rawFileName.endsWith('.png')) {
            spec = mimeMap['image/png'];
          } else if (rawFileName.endsWith('.webp')) {
            spec = mimeMap['image/webp'];
          } else if (rawFileName.endsWith('.gif')) {
            spec = mimeMap['image/gif'];
          } else if (rawFileName.endsWith('.mp4') || rawFileName.endsWith('.m4v')) {
            spec = mimeMap['video/mp4'];
          } else if (rawFileName.endsWith('.webm')) {
            spec = mimeMap['video/webm'];
          } else if (rawFileName.endsWith('.mov')) {
            spec = mimeMap['video/quicktime'];
          }
        }

        if (!spec) {
          return jsonResponse(
            {
              error:
                'Unsupported file format. Please upload JPG, PNG, WEBP, MP4, WEBM, or MOV.',
            },
            400
          );
        }

        const fileBytes = await request.arrayBuffer();
        if (fileBytes.byteLength === 0 || fileBytes.byteLength > maxUploadBytes) {
          return jsonResponse(
            { error: 'Please select a valid file (up to 50MB).' },
            400
          );
        }

        const objectPath = `talent-unbound/${authUser.id}/${Date.now()}-${crypto.randomUUID()}.${spec.ext}`;
        const secretKey = env.SUPABASE_SECRET_KEY.trim();
        const storageRes = await fetch(
          `${SUPABASE_URL}/storage/v1/object/grsei-media/${objectPath}`,
          {
            method: 'POST',
            headers: {
              apikey: secretKey,
              Authorization: `Bearer ${secretKey}`,
              'Content-Type': spec.mime,
              'x-upsert': 'false',
            },
            body: fileBytes,
          }
        );

        if (!storageRes.ok) {
          const storageErr = await storageRes.text().catch(() => '');
          return jsonResponse(
            {
              error: `Upload failed${
                storageErr ? `: ${storageErr.slice(0, 120)}` : '.'
              }`,
            },
            502
          );
        }

        return jsonResponse(
          {
            ok: true,
            url: `${SUPABASE_URL}/storage/v1/object/public/grsei-media/${objectPath}`,
            mediaType: spec.mediaType,
          },
          201
        );
      }

      // Create Talent Unbound post (verified creators only)
      if (url.pathname === '/api/talent/posts' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }

        const creatorRes = await supabaseServiceRequest(
          env,
          `/rest/v1/talent_creators?id=eq.${encodeURIComponent(
            authUser.id
          )}&select=*&limit=1`
        );
        const creatorRows = creatorRes.ok
          ? ((await creatorRes.json()) as Array<Record<string, unknown>>)
          : [];
        const creator = creatorRows[0]
          ? mapWorkerCreatorRow(creatorRows[0])
          : null;

        if (!creator || creator.status === 'rejected') {
          return jsonResponse(
            {
              error:
                creator?.status === 'rejected'
                  ? 'Your creator account is currently suspended. Please contact GRSEI through Live Team Chat.'
                  : 'Your creator account must be active to publish posts.',
              code: 'CREATOR_NOT_APPROVED',
            },
            403
          );
        }

        const effectiveCreator = creator;

        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }

        const title =
          typeof body.title === 'string' ? stripHeaderNewlines(body.title) : '';
        const caption =
          typeof body.caption === 'string' ? body.caption.trim().slice(0, 1200) : '';
        const mediaType =
          body.mediaType === 'photo' ||
          body.mediaType === 'video' ||
          body.mediaType === 'youtube'
            ? body.mediaType
            : 'photo';
        const mediaUrl =
          typeof body.mediaUrl === 'string' ? body.mediaUrl.trim() : '';
        const youtubeUrl =
          typeof body.youtubeUrl === 'string' ? body.youtubeUrl.trim() : '';
        const rawDuration =
          body.durationSeconds !== undefined && body.durationSeconds !== null
            ? Number(body.durationSeconds)
            : undefined;

        if (!title || title.length > 160) {
          return jsonResponse(
            { error: 'Please provide a post title (max 160 characters).' },
            400
          );
        }

        if (mediaType === 'video' && rawDuration !== undefined) {
          if (!Number.isFinite(rawDuration) || rawDuration < 15 || rawDuration > 60) {
            return jsonResponse(
              {
                error:
                  'Shorts videos must be at least 15 seconds and at most 60 seconds (1 minute).',
              },
              400
            );
          }
        }

        const safeMediaUrl = mediaUrl.startsWith('/talent-uploads/')
          ? mediaUrl
          : normalizeWorkerSocialUrl(mediaUrl);
        if (!safeMediaUrl) {
          return jsonResponse({ error: 'Please provide valid media.' }, 400);
        }

        const row: Record<string, unknown> = {
          creator_id: effectiveCreator.id,
          creator_name: effectiveCreator.stageName?.trim() || effectiveCreator.fullName,
          creator_category: effectiveCreator.category,
          creator_level: effectiveCreator.level,
          title,
          caption: caption || null,
          media_type: mediaType,
          media_url: safeMediaUrl,
          youtube_url: youtubeUrl ? normalizeWorkerSocialUrl(youtubeUrl) || null : null,
          ...(mediaType === 'video' && rawDuration !== undefined
            ? { duration_seconds: Math.round(rawDuration) }
            : {}),
          published: true,
        };

        const insertRes = await insertTalentPostRowSafe(env, row);

        if (!insertRes.ok) {
          return jsonResponse({ error: 'Could not publish post.' }, 500);
        }

        const inserted = (await insertRes.json()) as Array<Record<string, unknown>>;
        return jsonResponse(
          { ok: true, post: mapWorkerPostRow(inserted[0] || row) },
          201
        );
      }

      // Delete own Talent Unbound post
      if (
        url.pathname.startsWith('/api/talent/posts/') &&
        request.method === 'DELETE'
      ) {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        const postId = decodeURIComponent(
          url.pathname.slice('/api/talent/posts/'.length)
        );
        if (!postId) {
          return jsonResponse({ error: 'Invalid post ID.' }, 400);
        }
        const delRes = await supabaseServiceRequest(
          env,
          `/rest/v1/talent_posts?id=eq.${encodeURIComponent(
            postId
          )}&creator_id=eq.${encodeURIComponent(authUser.id)}`,
          { method: 'DELETE' }
        );
        if (!delRes.ok) {
          return jsonResponse({ error: 'Could not delete post.' }, 500);
        }
        return jsonResponse({ ok: true });
      }

      // Admin: List all Talent Unbound creators and posts
      if (url.pathname === '/api/admin/talent' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        const [creatorsRes, postsRes] = await Promise.all([
          supabaseServiceRequest(
            env,
            '/rest/v1/talent_creators?select=*&order=submitted_at.desc'
          ),
          supabaseServiceRequest(
            env,
            '/rest/v1/talent_posts?select=*&order=created_at.desc'
          ),
        ]);
        const creators = creatorsRes.ok
          ? ((await creatorsRes.json()) as Array<Record<string, unknown>>).map(
              mapWorkerCreatorRow
            )
          : [];
        const posts = postsRes.ok
          ? ((await postsRes.json()) as Array<Record<string, unknown>>).map(
              mapWorkerPostRow
            )
          : [];
        return jsonResponse({ creators, posts });
      }

      // Admin: Approve or Reject a creator
      if (
        url.pathname.startsWith('/api/admin/talent/creators/') &&
        request.method === 'PATCH'
      ) {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        const creatorId = decodeURIComponent(
          url.pathname.slice('/api/admin/talent/creators/'.length)
        );
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const nextStatus = body.status;
        if (
          nextStatus !== 'approved' &&
          nextStatus !== 'rejected' &&
          nextStatus !== 'pending'
        ) {
          return jsonResponse({ error: 'Invalid status value.' }, 400);
        }

        const existingRes = await supabaseServiceRequest(
          env,
          `/rest/v1/talent_creators?id=eq.${encodeURIComponent(
            creatorId
          )}&select=*&limit=1`
        );
        const existingRows = existingRes.ok
          ? ((await existingRes.json()) as Array<Record<string, unknown>>)
          : [];
        if (!existingRows.length) {
          return jsonResponse({ error: 'Creator not found.' }, 404);
        }
        const prevCreator = mapWorkerCreatorRow(existingRows[0]);

        const patchRes = await supabaseServiceRequest(
          env,
          `/rest/v1/talent_creators?id=eq.${encodeURIComponent(creatorId)}`,
          {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({
              status: nextStatus,
              reviewed_at: new Date().toISOString(),
            }),
          }
        );

        if (!patchRes.ok) {
          return jsonResponse({ error: 'Failed to update creator status.' }, 500);
        }
        const updatedRows = (await patchRes.json()) as Array<
          Record<string, unknown>
        >;
        const updatedCreator = mapWorkerCreatorRow(updatedRows[0] || existingRows[0]);

        // Keep auth user_metadata in sync too
        await supabaseServiceRequest(
          env,
          `/auth/v1/admin/users/${encodeURIComponent(creatorId)}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              user_metadata: {
                full_name: updatedCreator.fullName,
                stage_name: updatedCreator.stageName || null,
                talent_profile: updatedCreator,
              },
            }),
          }
        ).catch(() => undefined);

        if (
          nextStatus === 'approved' &&
          prevCreator.status !== 'approved' &&
          env.RESEND_API_KEY?.trim() &&
          isValidEmail(updatedCreator.email)
        ) {
          const { primary: noReplyFrom } = buildNoReplyFromAddress(env);
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: noReplyFrom,
              to: [updatedCreator.email],
              reply_to: NO_REPLY_EMAIL,
              subject:
                'Congratulations! Your GRSEI Talent Unbound Account Is Verified',
              text: [
                `Hello ${updatedCreator.fullName},`,
                '',
                'Great news! Your GRSEI Talent Unbound creator profile has been verified and approved.',
                'Sign in at https://www.grseirefugeesports.org/talent-unbound to upload photos and videos.',
                ...(updatedCreator.referralCode
                  ? [`Your friend invite code: ${updatedCreator.referralCode}`]
                  : []),
                '',
                'GRSEI – Giharo Refugee Sports & Entertainment Initiative',
              ].join('\n'),
            }),
          }).catch(() => undefined);
        }

        return jsonResponse({ ok: true, creator: updatedCreator });
      }

      // Admin: Toggle or delete any Talent Unbound post
      if (url.pathname.startsWith('/api/admin/talent/posts/')) {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Service configuration missing.', code: 'NODE_BACKEND_REQUIRED' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        const postId = decodeURIComponent(
          url.pathname.slice('/api/admin/talent/posts/'.length)
        );
        if (request.method === 'PATCH') {
          let body: Record<string, unknown> = {};
          try {
            body = (await request.json()) as Record<string, unknown>;
          } catch {
            return jsonResponse({ error: 'Invalid JSON body.' }, 400);
          }
          const published = Boolean(body.published);
          const patchRes = await supabaseServiceRequest(
            env,
            `/rest/v1/talent_posts?id=eq.${encodeURIComponent(postId)}`,
            {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ published }),
            }
          );
          if (!patchRes.ok) {
            return jsonResponse({ error: 'Failed to update post.' }, 500);
          }
          return jsonResponse({ ok: true });
        }
        if (request.method === 'DELETE') {
          const delRes = await supabaseServiceRequest(
            env,
            `/rest/v1/talent_posts?id=eq.${encodeURIComponent(postId)}`,
            { method: 'DELETE' }
          );
          if (!delRes.ok) {
            return jsonResponse({ error: 'Failed to delete post.' }, 500);
          }
          return jsonResponse({ ok: true });
        }
      }

      // Talent registration notification
      if (
        url.pathname === '/api/talent/notify' &&
        request.method === 'POST'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser) {
          return jsonResponse(
            { error: 'Authentication required.' },
            401
          );
        }

        let body: Record<string, unknown> = {};

        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse(
            { error: 'Invalid JSON body.' },
            400
          );
        }

        const fullName =
          typeof body.fullName === 'string'
            ? stripHeaderNewlines(body.fullName)
            : authUser.email;
        const phone = sanitizePhone(body.phone);
        const category =
          typeof body.category === 'string' && body.category.trim()
            ? stripHeaderNewlines(body.category)
            : 'Creator';
        const socialLink1 =
          typeof body.socialLink1 === 'string'
            ? body.socialLink1.trim()
            : '';
        const socialLink2 =
          typeof body.socialLink2 === 'string'
            ? body.socialLink2.trim()
            : '';
        const referralCode =
          typeof body.referralCode === 'string'
            ? stripHeaderNewlines(body.referralCode)
            : generateWorkerReferralCode(fullName);

        if (!env.RESEND_API_KEY?.trim()) {
          return jsonResponse({
            ok: true,
            emailDelivered: false,
            welcomeEmailDelivered: false,
            emailChannel: 'none',
          });
        }

        const sendRes = await sendViaResend(env, {
          type: 'contact',
          name: fullName,
          email: authUser.email,
          subject: `New Talent Unbound Member: ${fullName}`,
          message: [
            'New Talent Unbound Creator Registration on www.grseirefugeesports.org',
            `Full Name: ${fullName}`,
            `Email: ${authUser.email}`,
            `Phone Number: ${phone || 'Not provided'}`,
            `Category: ${category}`,
            ...(socialLink1 ? [`Social Link 1: ${socialLink1}`] : []),
            ...(socialLink2 ? [`Social Link 2: ${socialLink2}`] : []),
            ...(referralCode ? [`Invite Code: ${referralCode}`] : []),
            'View creators and live team chats inside /admin.',
          ].join('\n'),
        });

        const welcomeOk = await sendTalentCreatorWelcomeEmail(
          env,
          authUser.email,
          fullName,
          referralCode
        );

        return jsonResponse({
          ok: true,
          emailDelivered: sendRes.ok,
          welcomeEmailDelivered: welcomeOk,
          emailChannel: sendRes.ok ? 'resend' : 'error',
        });
      }

      // Talent Unbound Creator Live Team Chat (GET/POST)
      if (url.pathname === '/api/talent/chat' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ messages: [] });
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        const messages = await listWorkerChatMessages(env, authUser.id);
        return jsonResponse({ messages });
      }

      if (url.pathname === '/api/talent/chat' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Live chat storage is not configured.' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const text =
          typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
        if (!text) {
          return jsonResponse({ error: 'Please enter a message.' }, 400);
        }
        const creatorName =
          typeof body.creatorName === 'string' && body.creatorName.trim()
            ? stripHeaderNewlines(body.creatorName).slice(0, 120)
            : authUser.email.split('@')[0] || 'Creator';

        const saved = await saveWorkerChatMessage(env, {
          creatorId: authUser.id,
          creatorName,
          creatorEmail: authUser.email,
          senderRole: 'creator',
          senderName: creatorName,
          message: text,
          readByAdmin: false,
          readByCreator: true,
        });
        if (!saved) {
          return jsonResponse({ error: 'Unable to send message right now.' }, 500);
        }
        return jsonResponse({ ok: true, message: saved }, 201);
      }

      // Admin Live Team Chat Threads + Silent Peer-to-Peer Anti-Spam Monitor
      if (url.pathname === '/api/admin/chat' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ threads: [], peerThreads: [] });
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        const [allMessages, allPeerMessages] = await Promise.all([
          listWorkerChatMessages(env),
          listWorkerPeerMessages(env),
        ]);
        const byCreator = new Map<
          string,
          {
            creatorId: string;
            creatorName: string;
            creatorEmail: string;
            lastMessage: string;
            lastSenderRole: 'creator' | 'admin';
            lastAt: string;
            unreadCount: number;
            messages: WorkerChatMessage[];
          }
        >();
        for (const m of allMessages) {
          const existing = byCreator.get(m.creatorId);
          if (!existing) {
            byCreator.set(m.creatorId, {
              creatorId: m.creatorId,
              creatorName: m.creatorName,
              creatorEmail: m.creatorEmail,
              lastMessage: m.message,
              lastSenderRole: m.senderRole,
              lastAt: m.createdAt,
              unreadCount: m.senderRole === 'creator' && !m.readByAdmin ? 1 : 0,
              messages: [m],
            });
          } else {
            existing.messages.push(m);
            existing.lastMessage = m.message;
            existing.lastSenderRole = m.senderRole;
            existing.lastAt = m.createdAt;
            if (m.senderRole === 'creator' && !m.readByAdmin) {
              existing.unreadCount += 1;
            }
          }
        }
        const threads = Array.from(byCreator.values()).sort((a, b) =>
          b.lastAt.localeCompare(a.lastAt)
        );

        const byPeer = new Map<
          string,
          {
            threadKey: string;
            userAId: string;
            userAName: string;
            userBId: string;
            userBName: string;
            lastMessage: string;
            lastAt: string;
            flaggedCount: number;
            messages: WorkerPeerMessage[];
          }
        >();
        for (const pm of allPeerMessages) {
          const [idA, idB] = [pm.senderId, pm.recipientId].sort();
          const nameForId = (id: string) =>
            pm.senderId === id ? pm.senderName : pm.recipientName;
          const existing = byPeer.get(pm.threadKey);
          if (!existing) {
            byPeer.set(pm.threadKey, {
              threadKey: pm.threadKey,
              userAId: idA,
              userAName: nameForId(idA),
              userBId: idB,
              userBName: nameForId(idB),
              lastMessage: pm.message,
              lastAt: pm.createdAt,
              flaggedCount: pm.flagged ? 1 : 0,
              messages: [pm],
            });
          } else {
            existing.messages.push(pm);
            existing.lastMessage = pm.message;
            existing.lastAt = pm.createdAt;
            if (pm.flagged) existing.flaggedCount += 1;
          }
        }
        const peerThreads = Array.from(byPeer.values()).sort((a, b) =>
          b.lastAt.localeCompare(a.lastAt)
        );

        return jsonResponse({ threads, peerThreads });
      }

      if (url.pathname === '/api/admin/chat' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse(
            { error: 'Live chat storage is not configured.' },
            503
          );
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const creatorId =
          typeof body.creatorId === 'string' ? body.creatorId.trim() : '';
        const creatorName =
          typeof body.creatorName === 'string' && body.creatorName.trim()
            ? stripHeaderNewlines(body.creatorName).slice(0, 120)
            : 'Creator';
        const creatorEmail =
          typeof body.creatorEmail === 'string'
            ? stripHeaderNewlines(body.creatorEmail).toLowerCase()
            : '';
        const text =
          typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
        if (!creatorId || !text) {
          return jsonResponse(
            { error: 'Creator ID and message are required.' },
            400
          );
        }
        const saved = await saveWorkerChatMessage(env, {
          creatorId,
          creatorName,
          creatorEmail,
          senderRole: 'admin',
          senderName: 'GRSEI Team',
          message: text,
          readByAdmin: true,
          readByCreator: false,
        });
        if (!saved) {
          return jsonResponse({ error: 'Unable to send reply.' }, 500);
        }
        return jsonResponse({ ok: true, message: saved }, 201);
      }

      // Talent Unbound Public Creators Directory (strictly omits email & phone)
      if (url.pathname === '/api/talent/creators' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ creators: [] });
        }
        const viewer = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        try {
          const [creatorsRes, postsRes, socialRows, metaMap] = await Promise.all([
            supabaseServiceRequest(
              env,
              '/rest/v1/talent_creators?select=id,full_name,stage_name,category,bio,level,status,submitted_at&order=submitted_at.desc'
            ),
            supabaseServiceRequest(
              env,
              '/rest/v1/talent_posts?published=eq.true&select=id,creator_id'
            ),
            listWorkerSocialRows(env),
            fetchWorkerCreatorProfileMetaMap(env),
          ]);
          const social = buildWorkerSocialSummary(socialRows, viewer?.id);
          const rawCreators = creatorsRes.ok
            ? ((await creatorsRes.json()) as Array<Record<string, unknown>>)
            : [];
          const rawPosts = postsRes.ok
            ? ((await postsRes.json()) as Array<Record<string, unknown>>)
            : [];
          const approvedCreators = rawCreators.filter(
            (creator) => String(creator.status || 'pending') !== 'rejected'
          );
          const approvedCreatorIds = new Set(
            approvedCreators.map((creator) => String(creator.id || ''))
          );
          const approvedPosts = rawPosts.filter((post) =>
            approvedCreatorIds.has(String(post.creator_id || ''))
          );
          const postCounts = new Map<string, number>();
          for (const p of approvedPosts) {
            const cid = String(p.creator_id || '');
            if (cid) postCounts.set(cid, (postCounts.get(cid) || 0) + 1);
          }

          const creators = approvedCreators
            .map((c) => {
              const id = String(c.id || '');
              const meta = metaMap.get(id);
              const followerIds = social.followersMap[id] || [];
              const followingIds = social.followingMap[id] || [];
              return {
                id,
                fullName: meta?.fullName || String(c.full_name || 'Creator'),
                stageName:
                  meta?.stageName ||
                  (typeof c.stage_name === 'string' && c.stage_name.trim()
                    ? c.stage_name.trim()
                    : undefined),
                category: meta?.category || String(c.category || 'Creator'),
                bio:
                  meta?.bio !== undefined
                    ? meta.bio
                    : typeof c.bio === 'string'
                    ? c.bio
                    : undefined,
                avatarUrl: meta?.avatarUrl || undefined,
                coverUrl: meta?.coverUrl || undefined,
                level: String(c.level || 'Starter'),
                followersCount: followerIds.length,
                followingCount: followingIds.length,
                postsCount: postCounts.get(id) || 0,
                isFollowing: Boolean(viewer && followerIds.includes(viewer.id)),
                joinedAt: String(c.submitted_at || ''),
              };
            });
          return jsonResponse({ creators });
        } catch {
          return jsonResponse({ creators: [] });
        }
      }

      // Talent Unbound Update Own Profile (Avatar, Cover, Bio, Stage Name, Category)
      if (url.pathname === '/api/talent/profile' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ error: 'Profile service unavailable.' }, 503);
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }

        const existingMetaRes = await supabaseServiceRequest(
          env,
          `/auth/v1/admin/users/${encodeURIComponent(authUser.id)}`
        );
        const existingUser = existingMetaRes.ok
          ? ((await existingMetaRes.json()) as {
              user_metadata?: Record<string, unknown>;
            })
          : {};
        const prevMeta = (existingUser.user_metadata || {}) as Record<
          string,
          unknown
        >;
        const prevProfile = (prevMeta.talent_profile || {}) as Record<
          string,
          unknown
        >;

        const fullName =
          typeof body.fullName === 'string' && body.fullName.trim()
            ? stripHeaderNewlines(body.fullName).slice(0, 120)
            : typeof prevProfile.fullName === 'string'
            ? prevProfile.fullName
            : authUser.email.split('@')[0] || 'Creator';
        const stageName =
          body.stageName !== undefined
            ? typeof body.stageName === 'string'
              ? stripHeaderNewlines(body.stageName).slice(0, 120)
              : ''
            : String(prevProfile.stageName || '');
        const category =
          typeof body.category === 'string' && body.category.trim()
            ? stripHeaderNewlines(body.category).slice(0, 80)
            : String(prevProfile.category || 'Creator');
        const bio =
          body.bio !== undefined
            ? typeof body.bio === 'string'
              ? body.bio.trim().slice(0, 400)
              : ''
            : String(prevProfile.bio || '');
        const avatarUrl =
          body.avatarUrl !== undefined
            ? sanitizeProfileImageUrl(body.avatarUrl)
            : sanitizeProfileImageUrl(prevProfile.avatarUrl);
        const coverUrl =
          body.coverUrl !== undefined
            ? sanitizeProfileImageUrl(body.coverUrl)
            : sanitizeProfileImageUrl(prevProfile.coverUrl);

        const nextProfile = {
          fullName,
          stageName,
          category,
          bio,
          avatarUrl,
          coverUrl,
        };

        await supabaseServiceRequest(
          env,
          `/auth/v1/admin/users/${encodeURIComponent(authUser.id)}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              user_metadata: {
                ...prevMeta,
                full_name: fullName,
                talent_profile: nextProfile,
              },
            }),
          }
        );

        // Best-effort sync to talent_creators table
        await supabaseServiceRequest(
          env,
          `/rest/v1/talent_creators?id=eq.${encodeURIComponent(authUser.id)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              full_name: fullName,
              stage_name: stageName || null,
              category,
              bio: bio || null,
            }),
          }
        ).catch(() => null);

        return jsonResponse({ ok: true, profile: nextProfile });
      }

      // Talent Unbound Social Summary (likes, saves, views, comments counts, follows)
      if (url.pathname === '/api/talent/social' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({
            postStats: {},
            followersMap: {},
            followingMap: {},
            savedPostIds: [],
          });
        }
        const viewer = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        const rows = await listWorkerSocialRows(env);
        return jsonResponse(buildWorkerSocialSummary(rows, viewer?.id));
      }

      // Toggle Follow / Unfollow a creator
      if (url.pathname === '/api/talent/follow' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ error: 'Social service unavailable.' }, 503);
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const targetCreatorId =
          typeof body.targetCreatorId === 'string'
            ? body.targetCreatorId.trim().slice(0, 120)
            : '';
        if (!targetCreatorId || targetCreatorId === authUser.id) {
          return jsonResponse({ error: 'Invalid target creator.' }, 400);
        }
        const subject = `__TU_FOLLOW__:${authUser.id}`;
        const existingRes = await supabaseSubmissionsRequest(
          env,
          `?organization_type=eq.tu_follow&subject=eq.${encodeURIComponent(subject)}&organization=eq.${encodeURIComponent(targetCreatorId)}`
        );
        const existingRows = existingRes.ok
          ? ((await existingRes.json()) as Array<{ id: string }>)
          : [];
        let following = false;
        if (existingRows.length > 0) {
          for (const row of existingRows) {
            await supabaseSubmissionsRequest(
              env,
              `?id=eq.${encodeURIComponent(row.id)}`,
              { method: 'DELETE' }
            );
          }
          following = false;
        } else {
          await supabaseSubmissionsRequest(env, '', {
            method: 'POST',
            body: JSON.stringify({
              type: 'contact',
              name: 'follow',
              email: authUser.email,
              organization: targetCreatorId,
              organization_type: 'tu_follow',
              subject,
              message: '1',
              reviewed: true,
              email_delivered: false,
              email_channel: 'none',
              created_at: new Date().toISOString(),
            }),
          });
          following = true;
        }
        const targetFollowersRes = await supabaseSubmissionsRequest(
          env,
          `?organization_type=eq.tu_follow&organization=eq.${encodeURIComponent(targetCreatorId)}&select=id`
        );
        const followersCount = targetFollowersRes.ok
          ? ((await targetFollowersRes.json()) as unknown[]).length
          : 0;
        return jsonResponse({ ok: true, following, followersCount });
      }

      // Post Like / Save / View / Comments routes
      const postActionMatch = url.pathname.match(
        /^\/api\/talent\/posts\/([^/]+)\/(like|save|view|comments)$/
      );
      if (postActionMatch) {
        const postId = decodeURIComponent(postActionMatch[1]).slice(0, 120);
        const action = postActionMatch[2];
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          if (action === 'comments' && request.method === 'GET') {
            return jsonResponse({ comments: [] });
          }
          return jsonResponse({ error: 'Social service unavailable.' }, 503);
        }

        if (action === 'view' && request.method === 'POST') {
          const subject = `__TU_VIEW__:${postId}`;
          const existingRes = await supabaseSubmissionsRequest(
            env,
            `?organization_type=eq.tu_view&subject=eq.${encodeURIComponent(subject)}`
          );
          const existingRows = existingRes.ok
            ? ((await existingRes.json()) as Array<{ id: string; message?: string }>)
            : [];
          if (existingRows[0]) {
            const nextCount = (Number(existingRows[0].message || 0) || 0) + 1;
            await supabaseSubmissionsRequest(
              env,
              `?id=eq.${encodeURIComponent(existingRows[0].id)}`,
              {
                method: 'PATCH',
                body: JSON.stringify({ message: String(nextCount) }),
              }
            );
            return jsonResponse({ ok: true, viewsCount: nextCount });
          }
          await supabaseSubmissionsRequest(env, '', {
            method: 'POST',
            body: JSON.stringify({
              type: 'contact',
              name: 'view',
              email: 'views@grseirefugeesports.org',
              organization: postId,
              organization_type: 'tu_view',
              subject,
              message: '1',
              reviewed: true,
              email_delivered: false,
              email_channel: 'none',
              created_at: new Date().toISOString(),
            }),
          });
          return jsonResponse({ ok: true, viewsCount: 1 });
        }

        if ((action === 'like' || action === 'save') && request.method === 'POST') {
          const authUser = await verifySupabaseJwt(
            request.headers.get('Authorization')
          );
          if (!authUser) {
            return jsonResponse({ error: 'Authentication required.' }, 401);
          }
          const orgType = action === 'like' ? 'tu_like' : 'tu_save';
          const subject =
            action === 'like' ? `__TU_LIKE__:${postId}` : `__TU_SAVE__:${postId}`;
          const existingRes = await supabaseSubmissionsRequest(
            env,
            `?organization_type=eq.${orgType}&subject=eq.${encodeURIComponent(subject)}&organization=eq.${encodeURIComponent(authUser.id)}`
          );
          const existingRows = existingRes.ok
            ? ((await existingRes.json()) as Array<{ id: string }>)
            : [];
          let active = false;
          if (existingRows.length > 0) {
            for (const row of existingRows) {
              await supabaseSubmissionsRequest(
                env,
                `?id=eq.${encodeURIComponent(row.id)}`,
                { method: 'DELETE' }
              );
            }
            active = false;
          } else {
            await supabaseSubmissionsRequest(env, '', {
              method: 'POST',
              body: JSON.stringify({
                type: 'contact',
                name: action,
                email: authUser.email,
                organization: authUser.id,
                organization_type: orgType,
                subject,
                message: '1',
                reviewed: true,
                email_delivered: false,
                email_channel: 'none',
                created_at: new Date().toISOString(),
              }),
            });
            active = true;
          }
          const countRes = await supabaseSubmissionsRequest(
            env,
            `?organization_type=eq.${orgType}&subject=eq.${encodeURIComponent(subject)}&select=id`
          );
          const count = countRes.ok
            ? ((await countRes.json()) as unknown[]).length
            : 0;
          return jsonResponse(
            action === 'like'
              ? { ok: true, liked: active, likesCount: count }
              : { ok: true, saved: active, savesCount: count }
          );
        }

        if (action === 'comments' && request.method === 'GET') {
          const subject = `__TU_COMMENT__:${postId}`;
          const [res, metaMap] = await Promise.all([
            supabaseSubmissionsRequest(
              env,
              `?organization_type=eq.tu_comment&subject=eq.${encodeURIComponent(subject)}&order=created_at.asc&limit=300`
            ),
            fetchWorkerCreatorProfileMetaMap(env),
          ]);
          const rows = res.ok
            ? ((await res.json()) as WorkerSocialRow[])
            : [];
          const comments = rows.map((r) => {
            const cid = String(r.organization || '');
            const meta = metaMap.get(cid);
            return {
              id: String(r.id || ''),
              postId,
              creatorId: cid,
              creatorName: meta?.stageName || String(r.name || 'Creator'),
              creatorAvatarUrl: meta?.avatarUrl || undefined,
              text: String(r.message || ''),
              createdAt: String(r.created_at || new Date().toISOString()),
            };
          });
          return jsonResponse({ comments });
        }

        if (action === 'comments' && request.method === 'POST') {
          const authUser = await verifySupabaseJwt(
            request.headers.get('Authorization')
          );
          if (!authUser) {
            return jsonResponse({ error: 'Authentication required.' }, 401);
          }
          let body: Record<string, unknown> = {};
          try {
            body = (await request.json()) as Record<string, unknown>;
          } catch {
            return jsonResponse({ error: 'Invalid JSON body.' }, 400);
          }
          const text =
            typeof body.text === 'string' ? body.text.trim().slice(0, 600) : '';
          if (!text) {
            return jsonResponse({ error: 'Please write a comment.' }, 400);
          }
          const creatorName =
            typeof body.creatorName === 'string' && body.creatorName.trim()
              ? stripHeaderNewlines(body.creatorName).slice(0, 120)
              : authUser.email.split('@')[0] || 'Creator';
          const createdAt = new Date().toISOString();
          const saveRes = await supabaseSubmissionsRequest(env, '', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({
              type: 'contact',
              name: creatorName,
              email: authUser.email,
              organization: authUser.id,
              organization_type: 'tu_comment',
              subject: `__TU_COMMENT__:${postId}`,
              message: text,
              reviewed: !isPotentialSpamMessage(text),
              email_delivered: false,
              email_channel: 'none',
              created_at: createdAt,
            }),
          });
          if (!saveRes.ok) {
            return jsonResponse({ error: 'Could not post comment.' }, 500);
          }
          const inserted = (await saveRes.json()) as WorkerSocialRow[];
          const metaMap = await fetchWorkerCreatorProfileMetaMap(env);
          const meta = metaMap.get(authUser.id);
          return jsonResponse(
            {
              ok: true,
              comment: {
                id: String(inserted[0]?.id || crypto.randomUUID()),
                postId,
                creatorId: authUser.id,
                creatorName: meta?.stageName || creatorName,
                creatorAvatarUrl: meta?.avatarUrl || undefined,
                text,
                createdAt,
              },
            },
            201
          );
        }
      }

      // Delete own comment (or admin)
      const deleteCommentMatch = url.pathname.match(
        /^\/api\/talent\/comments\/([^/]+)$/
      );
      if (deleteCommentMatch && request.method === 'DELETE') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ error: 'Social service unavailable.' }, 503);
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        const commentId = decodeURIComponent(deleteCommentMatch[1]);
        const getRes = await supabaseSubmissionsRequest(
          env,
          `?id=eq.${encodeURIComponent(commentId)}&organization_type=eq.tu_comment`
        );
        const rows = getRes.ok ? ((await getRes.json()) as WorkerSocialRow[]) : [];
        if (!rows[0]) {
          return jsonResponse({ error: 'Comment not found.' }, 404);
        }
        if (
          rows[0].organization !== authUser.id &&
          authUser.email !== FOUNDER_EMAIL
        ) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        await supabaseSubmissionsRequest(
          env,
          `?id=eq.${encodeURIComponent(commentId)}`,
          { method: 'DELETE' }
        );
        return jsonResponse({ ok: true });
      }

      // Creator-to-Creator Peer Direct Messages (silently flagged on spam for admin review)
      if (url.pathname === '/api/talent/dm' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ threads: [] });
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        const [allPeer, metaMap] = await Promise.all([
          listWorkerPeerMessages(env),
          fetchWorkerCreatorProfileMetaMap(env),
        ]);
        const mine = allPeer.filter(
          (m) => m.senderId === authUser.id || m.recipientId === authUser.id
        );
        const byThread = new Map<
          string,
          {
            threadKey: string;
            otherId: string;
            otherName: string;
            otherAvatarUrl?: string;
            lastMessage: string;
            lastSenderId: string;
            lastAt: string;
            messages: Array<Omit<WorkerPeerMessage, 'flagged'>>;
          }
        >();
        for (const pm of mine) {
          const otherId =
            pm.senderId === authUser.id ? pm.recipientId : pm.senderId;
          const otherFallbackName =
            pm.senderId === authUser.id ? pm.recipientName : pm.senderName;
          const otherMeta = metaMap.get(otherId);
          const cleanMsg = {
            id: pm.id,
            threadKey: pm.threadKey,
            senderId: pm.senderId,
            senderName: pm.senderName,
            recipientId: pm.recipientId,
            recipientName: pm.recipientName,
            message: pm.message,
            createdAt: pm.createdAt,
          };
          const existing = byThread.get(pm.threadKey);
          if (!existing) {
            byThread.set(pm.threadKey, {
              threadKey: pm.threadKey,
              otherId,
              otherName: otherMeta?.stageName || otherMeta?.fullName || otherFallbackName,
              otherAvatarUrl: otherMeta?.avatarUrl || undefined,
              lastMessage: pm.message,
              lastSenderId: pm.senderId,
              lastAt: pm.createdAt,
              messages: [cleanMsg],
            });
          } else {
            existing.messages.push(cleanMsg);
            existing.lastMessage = pm.message;
            existing.lastSenderId = pm.senderId;
            existing.lastAt = pm.createdAt;
          }
        }
        const threads = Array.from(byThread.values()).sort((a, b) =>
          b.lastAt.localeCompare(a.lastAt)
        );
        return jsonResponse({ threads });
      }

      if (url.pathname === '/api/talent/dm' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ error: 'Messaging service unavailable.' }, 503);
        }
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const recipientId =
          typeof body.recipientId === 'string'
            ? body.recipientId.trim().slice(0, 120)
            : '';
        const recipientName =
          typeof body.recipientName === 'string' && body.recipientName.trim()
            ? stripHeaderNewlines(body.recipientName).slice(0, 120)
            : 'Creator';
        const senderName =
          typeof body.senderName === 'string' && body.senderName.trim()
            ? stripHeaderNewlines(body.senderName).slice(0, 120)
            : authUser.email.split('@')[0] || 'Creator';
        const text =
          typeof body.message === 'string'
            ? body.message.trim().slice(0, 1200)
            : '';
        if (!recipientId || recipientId === authUser.id || !text) {
          return jsonResponse(
            { error: 'Please select a member and write a message.' },
            400
          );
        }
        const threadKey = makePeerThreadKey(authUser.id, recipientId);
        const flagged = isPotentialSpamMessage(text);
        const createdAt = new Date().toISOString();
        const saveRes = await supabaseSubmissionsRequest(env, '', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            type: 'contact',
            name: senderName,
            email: authUser.email,
            organization: JSON.stringify({
              senderId: authUser.id,
              senderName,
              recipientId,
              recipientName,
            }),
            organization_type: 'tu_dm',
            subject: `__TU_DM__:${threadKey}`,
            message: text,
            reviewed: flagged,
            email_delivered: false,
            email_channel: 'none',
            created_at: createdAt,
          }),
        });
        if (!saveRes.ok) {
          return jsonResponse({ error: 'Could not send message.' }, 500);
        }
        const inserted = (await saveRes.json()) as WorkerSocialRow[];
        return jsonResponse(
          {
            ok: true,
            message: {
              id: String(inserted[0]?.id || crypto.randomUUID()),
              threadKey,
              senderId: authUser.id,
              senderName,
              recipientId,
              recipientName,
              message: text,
              createdAt,
            },
          },
          201
        );
      }


      // -----------------------------------------------------------------------
      // TALENT UNBOUND ECOSYSTEM: Monetization, Verification, Sounds, LIVE, Coins
      // -----------------------------------------------------------------------
      const ECO_THRESHOLDS = { followers: 1000, views: 50000, likes: 1000 };
      const ECO_GIFTS: Record<string, { name: string; coins: number }> = {
        rose: { name: 'Rose', coins: 5 },
        heart: { name: 'Gold Heart', coins: 10 },
        star: { name: 'Rising Star', coins: 20 },
        mic: { name: 'Studio Mic', coins: 50 },
        trophy: { name: 'Champion Cup', coins: 150 },
        crown: { name: 'Royal Crown', coins: 500 },
      };
      const ECO_COIN_PACKAGES: Record<string, { coins: number; priceUsd: number }> = {
        'starter-100': { coins: 100, priceUsd: 1 },
        'creator-500': { coins: 550, priceUsd: 5 },
        'fan-1200': { coins: 1350, priceUsd: 10 },
        'patron-3000': { coins: 3500, priceUsd: 25 },
      };
      const DEFAULT_WORKER_SOUNDS = [
        {
          id: 'tu-sound-giharo-pulse',
          title: 'Giharo Sunrise Beat (Instrumental)',
          artistName: 'Talent Unbound Studio',
          creatorId: 'grsei-studio',
          genre: 'Afrobeat',
          durationSeconds: 45,
          workWithArtists: true,
          usesCount: 1,
          createdAt: '2025-12-01T08:00:00.000Z',
        },
        {
          id: 'tu-sound-peace-drums',
          title: 'Ingoma Peace Rhythm',
          artistName: 'Giharo Youth Drummers',
          creatorId: 'grsei-studio',
          genre: 'Traditional Percussion',
          durationSeconds: 60,
          workWithArtists: true,
          usesCount: 1,
          createdAt: '2025-12-02T08:00:00.000Z',
        },
      ];

      if (url.pathname === '/api/talent/studio' && request.method === 'GET') {
        const viewer = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({
            followersCount: 0,
            totalViews: 0,
            totalLikes: 0,
            postsCount: 0,
            thresholds: ECO_THRESHOLDS,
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
        }
        const [ecoRes, socialRows, postsRes] = await Promise.all([
          supabaseSubmissionsRequest(
            env,
            '?organization_type=in.(tu_eco_ver,tu_eco_mon,tu_eco_coins,tu_eco_ledger)&order=created_at.desc&limit=2000'
          ),
          listWorkerSocialRows(env),
          supabaseServiceRequest(
            env,
            viewer
              ? `/rest/v1/talent_posts?published=eq.true&creator_id=eq.${encodeURIComponent(viewer.id)}&select=id`
              : '/rest/v1/talent_posts?published=eq.true&select=id&limit=1'
          ),
        ]);
        const ecoRows = ecoRes.ok ? ((await ecoRes.json()) as WorkerSocialRow[]) : [];
        const verifiedIds = new Set<string>();
        const monetizedIds = new Set<string>();
        let coinBalance = 0;
        let earnedDiamonds = 0;
        let verificationStatus: 'none' | 'pending' | 'approved' | 'rejected' = 'none';
        let monetizationStatus: 'none' | 'pending' | 'approved' | 'rejected' = 'none';
        const recentRequests: Array<{
          id: string;
          kind: 'verification' | 'monetization' | 'coins';
          status: 'pending' | 'approved' | 'rejected';
          detail: string;
          createdAt: string;
        }> = [];

        for (const r of ecoRows) {
          const t = String(r.organization_type || '');
          const uid = String(r.organization || '');
          let payload: Record<string, unknown> = {};
          try {
            payload = JSON.parse(String(r.message || '{}'));
          } catch {
            payload = {};
          }
          const st = String(payload.status || 'pending') as
            | 'pending'
            | 'approved'
            | 'rejected';
          if (t === 'tu_eco_ver') {
            if (st === 'approved' && uid) verifiedIds.add(uid);
            if (viewer && uid === viewer.id) {
              if (verificationStatus === 'none') verificationStatus = st;
              recentRequests.push({
                id: String(r.id),
                kind: 'verification',
                status: st,
                detail: 'Blue Tick Verification',
                createdAt: String(r.created_at || ''),
              });
            }
          } else if (t === 'tu_eco_mon') {
            if (st === 'approved' && uid) monetizedIds.add(uid);
            if (viewer && uid === viewer.id) {
              if (monetizationStatus === 'none') monetizationStatus = st;
              recentRequests.push({
                id: String(r.id),
                kind: 'monetization',
                status: st,
                detail: `Partner Program (${String(payload.payoutMethod || '')})`,
                createdAt: String(r.created_at || ''),
              });
            }
          } else if (t === 'tu_eco_coins' && viewer && uid === viewer.id) {
            if (st === 'approved') coinBalance += Number(payload.coins || 0);
            recentRequests.push({
              id: String(r.id),
              kind: 'coins',
              status: st,
              detail: `${Number(payload.coins || 0)} Coins ($${Number(payload.priceUsd || 0)})`,
              createdAt: String(r.created_at || ''),
            });
          } else if (t === 'tu_eco_ledger' && viewer && uid === viewer.id) {
            coinBalance += Number(payload.coinDelta || 0);
            earnedDiamonds += Number(payload.diamondDelta || 0);
          }
        }

        const social = buildWorkerSocialSummary(socialRows, viewer?.id);
        const myPosts =
          viewer && postsRes.ok
            ? ((await postsRes.json()) as Array<{ id: string }>)
            : [];
        let totalViews = 0;
        let totalLikes = 0;
        for (const p of myPosts) {
          totalViews += social.postStats[p.id]?.viewsCount || 0;
          totalLikes += social.postStats[p.id]?.likesCount || 0;
        }
        const followersCount = viewer ? (social.followersMap[viewer.id] || []).length : 0;
        const eligibleForMonetization =
          followersCount >= ECO_THRESHOLDS.followers &&
          totalViews >= ECO_THRESHOLDS.views &&
          totalLikes >= ECO_THRESHOLDS.likes;

        return jsonResponse({
          followersCount,
          totalViews,
          totalLikes,
          postsCount: myPosts.length,
          thresholds: ECO_THRESHOLDS,
          eligibleForMonetization,
          verifiedBadge: Boolean(viewer && verifiedIds.has(viewer.id)),
          verificationStatus:
            viewer && verifiedIds.has(viewer.id) ? 'approved' : verificationStatus,
          monetizationStatus:
            viewer && monetizedIds.has(viewer.id) ? 'approved' : monetizationStatus,
          coinBalance: Math.max(0, coinBalance),
          earnedDiamonds: Math.max(0, earnedDiamonds),
          verifiedCreatorIds: Array.from(verifiedIds),
          monetizedCreatorIds: Array.from(monetizedIds),
          recentRequests: recentRequests.slice(0, 15),
        });
      }

      if (
        (url.pathname === '/api/talent/verification/apply' ||
          url.pathname === '/api/talent/monetization/apply' ||
          url.pathname === '/api/talent/coins/request') &&
        request.method === 'POST'
      ) {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ error: 'Service unavailable.' }, 503);
        }
        const authUser = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const creatorName =
          typeof body.creatorName === 'string' && body.creatorName.trim()
            ? stripHeaderNewlines(body.creatorName).slice(0, 120)
            : authUser.email.split('@')[0] || 'Creator';

        if (url.pathname === '/api/talent/verification/apply') {
          const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
          const socialProofUrl =
            typeof body.socialProofUrl === 'string' ? body.socialProofUrl.trim().slice(0, 400) : '';
          if (!reason) {
            return jsonResponse({ error: 'Please describe your verification request.' }, 400);
          }
          await supabaseSubmissionsRequest(env, '', {
            method: 'POST',
            body: JSON.stringify({
              type: 'contact',
              name: creatorName,
              email: authUser.email,
              organization: authUser.id,
              organization_type: 'tu_eco_ver',
              subject: `__TU_ECO_VER__:${authUser.id}`,
              message: JSON.stringify({
                reason,
                socialProofUrl,
                status: 'pending',
              }),
              reviewed: false,
              email_delivered: false,
              email_channel: 'none',
              created_at: new Date().toISOString(),
            }),
          });
          return jsonResponse({ ok: true, status: 'pending' }, 201);
        }

        if (url.pathname === '/api/talent/monetization/apply') {
          const [socialRows, postsRes] = await Promise.all([
            listWorkerSocialRows(env),
            supabaseServiceRequest(
              env,
              `/rest/v1/talent_posts?published=eq.true&creator_id=eq.${encodeURIComponent(authUser.id)}&select=id`
            ),
          ]);
          const social = buildWorkerSocialSummary(socialRows, authUser.id);
          const myPosts = postsRes.ok ? ((await postsRes.json()) as Array<{ id: string }>) : [];
          let totalViews = 0;
          let totalLikes = 0;
          for (const p of myPosts) {
            totalViews += social.postStats[p.id]?.viewsCount || 0;
            totalLikes += social.postStats[p.id]?.likesCount || 0;
          }
          const followersCount = (social.followersMap[authUser.id] || []).length;
          if (
            followersCount < ECO_THRESHOLDS.followers ||
            totalViews < ECO_THRESHOLDS.views ||
            totalLikes < ECO_THRESHOLDS.likes
          ) {
            return jsonResponse(
              {
                error:
                  'You need 1,000 followers, 50,000 total views, and 1,000 total likes to apply for Partner Program monetization.',
              },
              400
            );
          }
          const payoutMethod =
            typeof body.payoutMethod === 'string' ? body.payoutMethod.trim().slice(0, 80) : '';
          const payoutDetails =
            typeof body.payoutDetails === 'string' ? body.payoutDetails.trim().slice(0, 240) : '';
          if (!payoutMethod || !payoutDetails) {
            return jsonResponse({ error: 'Provide your payout method and details.' }, 400);
          }
          await supabaseSubmissionsRequest(env, '', {
            method: 'POST',
            body: JSON.stringify({
              type: 'contact',
              name: creatorName,
              email: authUser.email,
              organization: authUser.id,
              organization_type: 'tu_eco_mon',
              subject: `__TU_ECO_MON__:${authUser.id}`,
              message: JSON.stringify({
                payoutMethod,
                payoutDetails,
                followersCount,
                totalViews,
                totalLikes,
                status: 'pending',
              }),
              reviewed: false,
              email_delivered: false,
              email_channel: 'none',
              created_at: new Date().toISOString(),
            }),
          });
          return jsonResponse({ ok: true, status: 'pending' }, 201);
        }

        const packageId = typeof body.packageId === 'string' ? body.packageId.trim() : '';
        const reference = typeof body.reference === 'string' ? body.reference.trim().slice(0, 160) : '';
        const pkg = ECO_COIN_PACKAGES[packageId];
        if (!pkg || !reference) {
          return jsonResponse({ error: 'Choose a valid coin package and enter payment reference.' }, 400);
        }
        await supabaseSubmissionsRequest(env, '', {
          method: 'POST',
          body: JSON.stringify({
            type: 'contact',
            name: creatorName,
            email: authUser.email,
            organization: authUser.id,
            organization_type: 'tu_eco_coins',
            subject: `__TU_ECO_COINS__:${authUser.id}`,
            message: JSON.stringify({
              packageId,
              coins: pkg.coins,
              priceUsd: pkg.priceUsd,
              reference,
              status: 'pending',
            }),
            reviewed: false,
            email_delivered: false,
            email_channel: 'none',
            created_at: new Date().toISOString(),
          }),
        });
        return jsonResponse({ ok: true, status: 'pending' }, 201);
      }

      if (url.pathname === '/api/talent/sounds' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ sounds: DEFAULT_WORKER_SOUNDS });
        }
        const res = await supabaseSubmissionsRequest(
          env,
          '?organization_type=eq.tu_eco_sound&order=created_at.desc&limit=200'
        );
        const rows = res.ok ? ((await res.json()) as WorkerSocialRow[]) : [];
        const custom = rows.map((r) => {
          let p: Record<string, unknown> = {};
          try {
            p = JSON.parse(String(r.message || '{}'));
          } catch {
            p = {};
          }
          return {
            id: String(r.id),
            title: String(p.title || 'Sound'),
            artistName: String(p.artistName || r.name || 'Artist'),
            creatorId: String(r.organization || ''),
            genre: String(p.genre || 'Afrobeat'),
            audioUrl: typeof p.audioUrl === 'string' ? p.audioUrl : undefined,
            durationSeconds: Number(p.durationSeconds || 30),
            workWithArtists: Boolean(p.workWithArtists ?? true),
            usesCount: Number(p.usesCount || 0),
            createdAt: String(r.created_at || ''),
          };
        });
        return jsonResponse({ sounds: [...custom, ...DEFAULT_WORKER_SOUNDS] });
      }

      if (url.pathname === '/api/talent/sounds' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ error: 'Unavailable.' }, 503);
        }
        const authUser = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON.' }, 400);
        }
        const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
        const artistName =
          typeof body.artistName === 'string' ? body.artistName.trim().slice(0, 100) : '';
        if (!title || !artistName) {
          return jsonResponse({ error: 'Sound title and artist name are required.' }, 400);
        }
        const soundPayload = {
          title,
          artistName,
          genre: typeof body.genre === 'string' ? body.genre.trim().slice(0, 60) : 'Afrobeat',
          durationSeconds: Math.max(5, Math.min(180, Math.round(Number(body.durationSeconds || 30)))),
          workWithArtists: Boolean(body.workWithArtists ?? true),
          usesCount: 0,
        };
        const createdAt = new Date().toISOString();
        const saveRes = await supabaseSubmissionsRequest(env, '', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            type: 'contact',
            name: artistName,
            email: authUser.email,
            organization: authUser.id,
            organization_type: 'tu_eco_sound',
            subject: `__TU_ECO_SOUND__:${authUser.id}`,
            message: JSON.stringify(soundPayload),
            reviewed: true,
            email_delivered: false,
            email_channel: 'none',
            created_at: createdAt,
          }),
        });
        const inserted = saveRes.ok ? ((await saveRes.json()) as WorkerSocialRow[]) : [];
        return jsonResponse(
          {
            ok: true,
            sound: {
              id: String(inserted[0]?.id || crypto.randomUUID()),
              creatorId: authUser.id,
              ...soundPayload,
              createdAt,
            },
          },
          201
        );
      }

      if (
        url.pathname.startsWith('/api/talent/sounds/') &&
        url.pathname.endsWith('/use') &&
        request.method === 'POST'
      ) {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ ok: false, error: 'Unavailable.' }, 503);
        }
        const soundId = decodeURIComponent(
          url.pathname.slice('/api/talent/sounds/'.length, -'/use'.length)
        );
        if (!soundId) {
          return jsonResponse({ ok: false, error: 'Sound ID required.' }, 400);
        }
        const getRes = await supabaseSubmissionsRequest(
          env,
          `?id=eq.${encodeURIComponent(soundId)}&organization_type=eq.tu_eco_sound&limit=1`
        );
        const rows = getRes.ok ? ((await getRes.json()) as WorkerSocialRow[]) : [];
        if (rows.length === 0) {
          // Built-in curated sounds return ok gracefully without persisting
          return jsonResponse({ ok: true, usesCount: 1 });
        }
        let payload: Record<string, unknown> = {};
        try {
          payload = JSON.parse(String(rows[0].message || '{}'));
        } catch {
          payload = {};
        }
        const nextCount = Math.max(0, Number(payload.usesCount || 0)) + 1;
        payload.usesCount = nextCount;
        await supabaseSubmissionsRequest(
          env,
          `?id=eq.${encodeURIComponent(soundId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ message: JSON.stringify(payload) }),
          }
        );
        return jsonResponse({ ok: true, usesCount: nextCount });
      }

      if (url.pathname === '/api/talent/live' && request.method === 'GET') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ rooms: [] });
        }
        const res = await supabaseSubmissionsRequest(
          env,
          '?organization_type=eq.tu_eco_live&order=created_at.desc&limit=50'
        );
        const rows = res.ok ? ((await res.json()) as WorkerSocialRow[]) : [];
        const rooms = rows
          .map((r) => {
            let p: Record<string, unknown> = {};
            try {
              p = JSON.parse(String(r.message || '{}'));
            } catch {
              p = {};
            }
            return {
              id: String(r.id),
              hostId: String(r.organization || ''),
              hostName: String(r.name || 'Creator'),
              title: String(p.title || 'Live Session'),
              category: String(p.category || 'Live Talent'),
              goalLabel: typeof p.goalLabel === 'string' ? p.goalLabel : undefined,
              status: String(p.status || 'live'),
              viewersCount: Number(p.viewersCount || 1),
              giftsReceivedCoins: Number(p.giftsReceivedCoins || 0),
              startedAt: String(r.created_at || ''),
            };
          })
          .filter((r) => r.status === 'live');
        return jsonResponse({ rooms });
      }

      if (url.pathname === '/api/talent/live' && request.method === 'POST') {
        if (!env.SUPABASE_SECRET_KEY?.trim()) {
          return jsonResponse({ error: 'Unavailable.' }, 503);
        }
        const authUser = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!authUser) {
          return jsonResponse({ error: 'Authentication required.' }, 401);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON.' }, 400);
        }
        const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
        if (!title) {
          return jsonResponse({ error: 'Enter a title for your LIVE session.' }, 400);
        }
        const hostName =
          typeof body.hostName === 'string' && body.hostName.trim()
            ? stripHeaderNewlines(body.hostName).slice(0, 120)
            : authUser.email.split('@')[0] || 'Creator';
        const roomData = {
          title,
          category:
            typeof body.category === 'string' ? body.category.trim().slice(0, 60) : 'Live Talent',
          goalLabel:
            typeof body.goalLabel === 'string' ? body.goalLabel.trim().slice(0, 100) : '',
          status: 'live',
          viewersCount: 1,
          giftsReceivedCoins: 0,
        };
        const createdAt = new Date().toISOString();
        const saveRes = await supabaseSubmissionsRequest(env, '', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            type: 'contact',
            name: hostName,
            email: authUser.email,
            organization: authUser.id,
            organization_type: 'tu_eco_live',
            subject: `__TU_ECO_LIVE__:${authUser.id}`,
            message: JSON.stringify(roomData),
            reviewed: true,
            email_delivered: false,
            email_channel: 'none',
            created_at: createdAt,
          }),
        });
        const inserted = saveRes.ok ? ((await saveRes.json()) as WorkerSocialRow[]) : [];
        return jsonResponse(
          {
            ok: true,
            room: {
              id: String(inserted[0]?.id || crypto.randomUUID()),
              hostId: authUser.id,
              hostName,
              ...roomData,
              startedAt: createdAt,
            },
          },
          201
        );
      }

      const liveMatch = url.pathname.match(
        /^\/api\/talent\/live\/([^/]+)\/(end|events|chat|gift)$/
      );
      if (liveMatch && env.SUPABASE_SECRET_KEY?.trim()) {
        const roomId = decodeURIComponent(liveMatch[1]);
        const act = liveMatch[2];
        if (act === 'events' && request.method === 'GET') {
          const res = await supabaseSubmissionsRequest(
            env,
            `?organization_type=eq.tu_eco_live_evt&subject=eq.${encodeURIComponent(`__TU_LIVE_EVT__:${roomId}`)}&order=created_at.asc&limit=100`
          );
          const rows = res.ok ? ((await res.json()) as WorkerSocialRow[]) : [];
          const events = rows.map((r) => {
            let p: Record<string, unknown> = {};
            try {
              p = JSON.parse(String(r.message || '{}'));
            } catch {
              p = {};
            }
            return {
              id: String(r.id),
              roomId,
              type: p.type === 'gift' ? 'gift' : 'chat',
              senderId: String(r.organization || ''),
              senderName: String(r.name || 'Viewer'),
              message: String(p.message || ''),
              giftId: typeof p.giftId === 'string' ? p.giftId : undefined,
              giftName: typeof p.giftName === 'string' ? p.giftName : undefined,
              giftCoins: typeof p.giftCoins === 'number' ? p.giftCoins : undefined,
              createdAt: String(r.created_at || ''),
            };
          });
          return jsonResponse({ events });
        }
        const authUser = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!authUser) return jsonResponse({ error: 'Authentication required.' }, 401);

        if (act === 'end' && request.method === 'POST') {
          const rRes = await supabaseSubmissionsRequest(
            env,
            `?id=eq.${encodeURIComponent(roomId)}&organization_type=eq.tu_eco_live`
          );
          const rows = rRes.ok ? ((await rRes.json()) as WorkerSocialRow[]) : [];
          if (!rows[0]) return jsonResponse({ error: 'Not found.' }, 404);
          if (rows[0].organization !== authUser.id && authUser.email !== FOUNDER_EMAIL) {
            return jsonResponse({ error: 'Forbidden.' }, 403);
          }
          let p: Record<string, unknown> = {};
          try {
            p = JSON.parse(String(rows[0].message || '{}'));
          } catch {
            p = {};
          }
          p.status = 'ended';
          await supabaseSubmissionsRequest(env, `?id=eq.${encodeURIComponent(roomId)}`, {
            method: 'PATCH',
            body: JSON.stringify({ message: JSON.stringify(p) }),
          });
          return jsonResponse({ ok: true });
        }

        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON.' }, 400);
        }
        const senderName =
          typeof body.senderName === 'string' && body.senderName.trim()
            ? stripHeaderNewlines(body.senderName).slice(0, 100)
            : authUser.email.split('@')[0] || 'Viewer';

        if (act === 'chat' && request.method === 'POST') {
          const text = typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';
          if (!text) return jsonResponse({ error: 'Enter a message.' }, 400);
          const createdAt = new Date().toISOString();
          await supabaseSubmissionsRequest(env, '', {
            method: 'POST',
            body: JSON.stringify({
              type: 'contact',
              name: senderName,
              email: authUser.email,
              organization: authUser.id,
              organization_type: 'tu_eco_live_evt',
              subject: `__TU_LIVE_EVT__:${roomId}`,
              message: JSON.stringify({ type: 'chat', message: text }),
              reviewed: true,
              email_delivered: false,
              email_channel: 'none',
              created_at: createdAt,
            }),
          });
          return jsonResponse(
            {
              ok: true,
              event: {
                id: crypto.randomUUID(),
                roomId,
                type: 'chat',
                senderId: authUser.id,
                senderName,
                message: text,
                createdAt,
              },
            },
            201
          );
        }

        if (act === 'gift' && request.method === 'POST') {
          const giftId = typeof body.giftId === 'string' ? body.giftId.trim() : '';
          const gift = ECO_GIFTS[giftId];
          if (!gift) return jsonResponse({ error: 'Invalid gift.' }, 400);
          const balRes = await supabaseSubmissionsRequest(
            env,
            `?organization_type=in.(tu_eco_coins,tu_eco_ledger)&organization=eq.${encodeURIComponent(authUser.id)}`
          );
          const balRows = balRes.ok ? ((await balRes.json()) as WorkerSocialRow[]) : [];
          let balance = 0;
          for (const br of balRows) {
            let bp: Record<string, unknown> = {};
            try {
              bp = JSON.parse(String(br.message || '{}'));
            } catch {
              bp = {};
            }
            if (br.organization_type === 'tu_eco_coins' && bp.status === 'approved') {
              balance += Number(bp.coins || 0);
            } else if (br.organization_type === 'tu_eco_ledger') {
              balance += Number(bp.coinDelta || 0);
            }
          }
          if (balance < gift.coins) {
            return jsonResponse(
              { error: `Not enough coins. ${gift.name} requires ${gift.coins} coins.` },
              400
            );
          }
          const rRes = await supabaseSubmissionsRequest(
            env,
            `?id=eq.${encodeURIComponent(roomId)}&organization_type=eq.tu_eco_live`
          );
          const roomRows = rRes.ok ? ((await rRes.json()) as WorkerSocialRow[]) : [];
          if (!roomRows[0]) return jsonResponse({ error: 'Live room ended.' }, 404);
          const hostId = String(roomRows[0].organization || '');
          const createdAt = new Date().toISOString();
          await Promise.all([
            supabaseSubmissionsRequest(env, '', {
              method: 'POST',
              body: JSON.stringify({
                type: 'contact',
                name: senderName,
                email: authUser.email,
                organization: authUser.id,
                organization_type: 'tu_eco_ledger',
                subject: `__TU_ECO_LEDGER__:${authUser.id}`,
                message: JSON.stringify({ coinDelta: -gift.coins, diamondDelta: 0 }),
                reviewed: true,
                email_delivered: false,
                email_channel: 'none',
                created_at: createdAt,
              }),
            }),
            supabaseSubmissionsRequest(env, '', {
              method: 'POST',
              body: JSON.stringify({
                type: 'contact',
                name: 'gift-credit',
                email: 'wallet@grseirefugeesports.org',
                organization: hostId,
                organization_type: 'tu_eco_ledger',
                subject: `__TU_ECO_LEDGER__:${hostId}`,
                message: JSON.stringify({ coinDelta: 0, diamondDelta: gift.coins }),
                reviewed: true,
                email_delivered: false,
                email_channel: 'none',
                created_at: createdAt,
              }),
            }),
            supabaseSubmissionsRequest(env, '', {
              method: 'POST',
              body: JSON.stringify({
                type: 'contact',
                name: senderName,
                email: authUser.email,
                organization: authUser.id,
                organization_type: 'tu_eco_live_evt',
                subject: `__TU_LIVE_EVT__:${roomId}`,
                message: JSON.stringify({
                  type: 'gift',
                  message: `sent ${gift.name}`,
                  giftId,
                  giftName: gift.name,
                  giftCoins: gift.coins,
                }),
                reviewed: true,
                email_delivered: false,
                email_channel: 'none',
                created_at: createdAt,
              }),
            }),
          ]);
          return jsonResponse(
            {
              ok: true,
              coinBalance: balance - gift.coins,
              event: {
                id: crypto.randomUUID(),
                roomId,
                type: 'gift',
                senderId: authUser.id,
                senderName,
                message: `sent ${gift.name}`,
                giftId,
                giftName: gift.name,
                giftCoins: gift.coins,
                createdAt,
              },
            },
            201
          );
        }
      }

      if (url.pathname === '/api/admin/ecosystem' && request.method === 'GET') {
        const authUser = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        const res = await supabaseSubmissionsRequest(
          env,
          '?organization_type=in.(tu_eco_ver,tu_eco_mon,tu_eco_coins,tu_eco_sound,tu_eco_live)&order=created_at.desc&limit=500'
        );
        const rows = res.ok ? ((await res.json()) as WorkerSocialRow[]) : [];
        const verificationRequests: unknown[] = [];
        const monetizationRequests: unknown[] = [];
        const coinRequests: unknown[] = [];
        let soundsCount = DEFAULT_WORKER_SOUNDS.length;
        let liveRoomsCount = 0;
        for (const r of rows) {
          let p: Record<string, unknown> = {};
          try {
            p = JSON.parse(String(r.message || '{}'));
          } catch {
            p = {};
          }
          if (r.organization_type === 'tu_eco_ver') {
            verificationRequests.push({
              id: r.id,
              creatorId: r.organization,
              creatorName: r.name,
              creatorEmail: r.email,
              reason: p.reason || '',
              socialProofUrl: p.socialProofUrl || undefined,
              status: p.status || 'pending',
              createdAt: r.created_at,
            });
          } else if (r.organization_type === 'tu_eco_mon') {
            monetizationRequests.push({
              id: r.id,
              creatorId: r.organization,
              creatorName: r.name,
              creatorEmail: r.email,
              payoutMethod: p.payoutMethod || '',
              payoutDetails: p.payoutDetails || '',
              followersCount: Number(p.followersCount || 0),
              totalViews: Number(p.totalViews || 0),
              totalLikes: Number(p.totalLikes || 0),
              status: p.status || 'pending',
              createdAt: r.created_at,
            });
          } else if (r.organization_type === 'tu_eco_coins') {
            coinRequests.push({
              id: r.id,
              creatorId: r.organization,
              creatorName: r.name,
              creatorEmail: r.email,
              packageId: p.packageId || '',
              coins: Number(p.coins || 0),
              priceUsd: Number(p.priceUsd || 0),
              reference: p.reference || '',
              status: p.status || 'pending',
              createdAt: r.created_at,
            });
          } else if (r.organization_type === 'tu_eco_sound') {
            soundsCount += 1;
          } else if (r.organization_type === 'tu_eco_live' && p.status === 'live') {
            liveRoomsCount += 1;
          }
        }
        return jsonResponse({
          verificationRequests,
          monetizationRequests,
          coinRequests,
          soundsCount,
          liveRoomsCount,
        });
      }

      if (url.pathname === '/api/admin/ecosystem/review' && request.method === 'POST') {
        const authUser = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON.' }, 400);
        }
        const id = typeof body.id === 'string' ? body.id.trim() : '';
        const kind = body.kind;
        const decision = body.decision;
        const expectedType =
          kind === 'verification'
            ? 'tu_eco_ver'
            : kind === 'monetization'
              ? 'tu_eco_mon'
              : kind === 'coins'
                ? 'tu_eco_coins'
                : '';
        if (!id || !expectedType || (decision !== 'approved' && decision !== 'rejected')) {
          return jsonResponse({ error: 'Invalid request type, ID, or decision.' }, 400);
        }
        const getRes = await supabaseSubmissionsRequest(
          env,
          `?id=eq.${encodeURIComponent(id)}&organization_type=eq.${expectedType}`
        );
        if (!getRes.ok) {
          return jsonResponse({ error: 'Could not load the selected request.' }, 502);
        }
        const rows = (await getRes.json()) as WorkerSocialRow[];
        if (!rows[0]) return jsonResponse({ error: 'Request not found for this queue.' }, 404);
        let p: Record<string, unknown> = {};
        try {
          p = JSON.parse(String(rows[0].message || '{}'));
        } catch {
          return jsonResponse({ error: 'Request data is invalid; no changes were made.' }, 422);
        }
        const currentStatus = String(p.status || 'pending');
        if (currentStatus !== 'pending') {
          return jsonResponse(
            { error: `This request has already been ${currentStatus}; refresh the dashboard before taking another action.` },
            409
          );
        }
        p.status = decision;
        const updateRes = await supabaseSubmissionsRequest(
          env,
          `?id=eq.${encodeURIComponent(id)}&organization_type=eq.${expectedType}`,
          {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              message: JSON.stringify(p),
              reviewed: true,
            }),
          }
        );
        if (!updateRes.ok) {
          return jsonResponse({ error: 'The request could not be updated. No success was recorded.' }, 502);
        }
        return jsonResponse({ ok: true, status: decision });
      }

      // Talent approval notification
      if (
        url.pathname === '/api/talent/notify-approval' &&
        request.method === 'POST'
      ) {
        const authUser = await verifySupabaseJwt(
          request.headers.get('Authorization')
        );

        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }

        let body: Record<string, unknown> = {};

        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse(
            { error: 'Invalid JSON body.' },
            400
          );
        }

        const creatorEmail =
          typeof body.email === 'string'
            ? body.email.trim()
            : '';

        const fullName =
          typeof body.fullName === 'string'
            ? body.fullName.trim()
            : 'Creator';

        const referralCode =
          typeof body.referralCode === 'string'
            ? body.referralCode.trim()
            : '';

        if (
          !isValidEmail(creatorEmail) ||
          !env.RESEND_API_KEY?.trim()
        ) {
          return jsonResponse({
            ok: true,
            emailDelivered: false,
          });
        }

        const fromAddress = stripHeaderNewlines(
          env.RESEND_FROM ||
            env.SMTP_FROM ||
            `GRSEI Website <${GENERAL_EMAIL}>`
        );

        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [creatorEmail],
            reply_to: GENERAL_EMAIL,
            subject:
              'Congratulations! Your GRSEI Talent Unbound Account Is Verified',
            text: [
              `Hello ${fullName},`,
              '',
              'Great news! Your GRSEI Talent Unbound creator profile has been verified and approved.',
              'Sign in at https://www.grseirefugeesports.org/talent-unbound to upload photos and videos.',
              ...(referralCode
                ? [`Your friend invite code: ${referralCode}`]
                : []),
              '',
              'GRSEI – Giharo Refugee Sports & Entertainment Initiative',
            ].join('\n'),
          }),
        });

        return jsonResponse({
          ok: true,
          emailDelivered: res.ok,
        });
      }

      // Public Contact, Partnership and Newsletter forms
      if (
        (
          url.pathname === '/api/newsletter' ||
          url.pathname === '/api/contact' ||
          url.pathname === '/api/partnership'
        ) &&
        request.method === 'POST'
      ) {
        const contentLength = Number(
          request.headers.get('content-length') || 0
        );

        if (contentLength > 32_768) {
          return jsonResponse(
            { error: 'Request payload is too large.' },
            413
          );
        }

        let body: Record<string, unknown> = {};

        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse(
            { error: 'Invalid JSON request body.' },
            400
          );
        }

        const spamErr = validateSpamChecks(
          body,
          getClientIp(request),
          url.pathname === '/api/newsletter' ? 'newsletter' : 'inquiry'
        );

        if (spamErr) {
          return jsonResponse(
            { error: spamErr.error },
            spamErr.status
          );
        }

        let record: {
          type: 'contact' | 'partnership' | 'newsletter';
          name: string;
          email: string;
          organization?: string;
          organizationType?: string;
          subject: string;
          message: string;
        };

        if (url.pathname === '/api/newsletter') {
          const rawName =
            typeof body.name === 'string'
              ? body.name.trim()
              : '';

          const email =
            typeof body.email === 'string'
              ? body.email.trim().toLowerCase()
              : '';

          if (rawName.length > 120) {
            return jsonResponse(
              { error: 'Name must be 120 characters or fewer.' },
              400
            );
          }

          if (!isValidEmail(email)) {
            return jsonResponse(
              { error: 'Please provide a valid email address.' },
              400
            );
          }

          try {
            const dupRes = await supabaseSubmissionsRequest(
              env,
              `?type=eq.newsletter&email=eq.${encodeURIComponent(email)}&select=id,organization_type,email_channel&limit=1`
            );
            if (dupRes.ok) {
              const dupRows = (await dupRes.json()) as Array<Record<string, unknown>>;
              if (dupRows.length > 0) {
                const row = dupRows[0];
                if (
                  row.organization_type === 'unsubscribed' ||
                  row.email_channel === 'unsubscribed'
                ) {
                  return jsonResponse(
                    {
                      ok: false,
                      unsubscribed: true,
                      error:
                        'This email address previously unsubscribed from GRSEI updates. Please contact contact@grseirefugeesports.org if you wish to re-subscribe.',
                    },
                    409
                  );
                }
                return jsonResponse({
                  ok: true,
                  alreadySubscribed: true,
                  emailDelivered: true,
                });
              }
            }
          } catch {
            // Proceed with save attempt if duplicate pre-check fails
          }

          record = {
            type: 'newsletter',
            name: rawName || 'Newsletter Subscriber',
            email,
            organizationType: 'active',
            subject: 'Newsletter Subscription',
            message: `New subscriber (${email}) opted in to receive GRSEI programme updates and stories.`,
          };
        } else if (url.pathname === '/api/contact') {
          const name =
            typeof body.name === 'string'
              ? stripHeaderNewlines(body.name)
              : '';

          const email =
            typeof body.email === 'string'
              ? stripHeaderNewlines(body.email).toLowerCase()
              : '';

          const subject =
            typeof body.subject === 'string'
              ? stripHeaderNewlines(body.subject)
              : '';

          const message =
            typeof body.message === 'string'
              ? body.message.trim()
              : '';

          if (name.length < 2 || name.length > 120) {
            return jsonResponse(
              { error: 'Please provide your full name (2–120 characters).' },
              400
            );
          }

          if (!isValidEmail(email)) {
            return jsonResponse(
              { error: 'Please provide a valid email address.' },
              400
            );
          }

          if (subject.length < 2 || subject.length > 200) {
            return jsonResponse(
              { error: 'Please provide a valid subject (2–200 characters).' },
              400
            );
          }

          if (message.length < 10 || message.length > 5000) {
            return jsonResponse(
              { error: 'Message must be between 10 and 5000 characters.' },
              400
            );
          }

          record = {
            type: 'contact',
            name,
            email,
            subject,
            message,
          };
        } else {
          const organization =
            typeof body.organization === 'string'
              ? stripHeaderNewlines(body.organization)
              : '';

          const organizationType =
            typeof body.organizationType === 'string'
              ? stripHeaderNewlines(body.organizationType)
              : 'Partner';

          const name =
            typeof body.name === 'string'
              ? stripHeaderNewlines(body.name)
              : '';

          const email =
            typeof body.email === 'string'
              ? stripHeaderNewlines(body.email).toLowerCase()
              : '';

          const subject =
            typeof body.subject === 'string'
              ? stripHeaderNewlines(body.subject)
              : 'Partnership Inquiry';

          const message =
            typeof body.message === 'string'
              ? body.message.trim()
              : '';

          if (!organization || organization.length > 160) {
            return jsonResponse(
              { error: 'Please provide your organization name.' },
              400
            );
          }

          if (!name || name.length > 120) {
            return jsonResponse(
              { error: 'Please provide a contact person name.' },
              400
            );
          }

          if (!isValidEmail(email)) {
            return jsonResponse(
              { error: 'Please provide a valid email address.' },
              400
            );
          }

          if (message.length < 15 || message.length > 6000) {
            return jsonResponse(
              {
                error: 'Partnership message must be between 15 and 6000 characters.',
              },
              400
            );
          }

          record = {
            type: 'partnership',
            name,
            email,
            organization,
            organizationType,
            subject,
            message,
          };
        }

        // Save to Supabase first, so inquiries are not lost if email fails.
        let saved: { id: string };

        try {
          saved = await saveSubmission(env, record);
        } catch {
          return jsonResponse(
            {
              ok: false,
              error: 'Your submission could not be saved. Please try again later.',
              code: 'DATABASE_SAVE_FAILED',
            },
            502
          );
        }

        // Send notification email after the database save.
        const sendRes = await sendViaResend(env, record);

        try {
          await updateSubmissionEmailStatus(
            env,
            saved.id,
            sendRes.ok
          );
        } catch {
          // The submission is already saved; keep it available in the inbox.
        }

        return jsonResponse(
          {
            ok: true,
            id: saved.id,
            emailDelivered: sendRes.ok,
            emailChannel: sendRes.ok ? 'resend' : 'error',
          },
          201
        );
      }

      return jsonResponse(
        {
          error: 'This server endpoint requires Node.js backend hosting (or BACKEND_URL configured in Cloudflare).',
          code: 'NODE_BACKEND_REQUIRED',
        },
        503
      );
    }

    return env.ASSETS.fetch(request);
  },
};
