import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import JSZip from 'jszip';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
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
import {
  TALENT_UNBOUND_PLATFORM_FEE_RATE,
  calculateWithdrawalBreakdown,
  canAccessPrivateStudio,
  normalizePaymentReference,
  reconcileCoinBalanceFromLedger,
  reconcileDiamondsFromLedger,
  sanitizeSafeHttpOrRelativeUrl,
  shouldCountDeduplicatedEvent,
  toNonNegativeInt,
  type FinancialLedgerEntry,
} from './server/securityCore';

dotenv.config();

const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.resolve(ROOT_DIR, '.data');
const CMS_FILE = path.resolve(DATA_DIR, 'cms.json');
const NEWSLETTERS_FILE = path.resolve(DATA_DIR, 'newsletters.json');
const UNSUB_SECRET_FILE = path.resolve(DATA_DIR, 'unsub-secret.key');
const SUBMISSIONS_FILE = path.resolve(DATA_DIR, 'submissions.json');
const TALENT_CREATORS_FILE = path.resolve(DATA_DIR, 'talent-creators.json');
const TALENT_POSTS_FILE = path.resolve(DATA_DIR, 'talent-posts.json');
const TALENT_CHAT_FILE = path.resolve(DATA_DIR, 'talent-chat.json');
const TALENT_SOCIAL_FILE = path.resolve(DATA_DIR, 'talent-social.json');
const TALENT_UPLOADS_DIR = path.resolve(DATA_DIR, 'talent-uploads');
const TALENT_LEDGER_FILE = path.resolve(DATA_DIR, 'talent-ledger.json');
const ADMIN_AUDIT_LOG_FILE = path.resolve(DATA_DIR, 'admin-audit-log.json');
const PORT = Number(process.env.PORT) || 3000;

interface AdminAuditEntry {
  id: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  decision?: string;
  details?: string;
  createdAt: string;
}

interface AuthenticatedAdminRequest extends Request {
  adminEmail?: string;
}

const viewDedupeMap = new Map<string, number>();
const adImpressionDedupeMap = new Map<string, number>();
const adClickDedupeMap = new Map<string, number>();
const soundUseDedupeMap = new Map<string, number>();

function hashViewerKey(req: Request, viewerId?: string): string {
  if (viewerId) return `u:${viewerId}`;
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || req.socket?.remoteAddress || 'unknown';
  return `ip:${crypto.createHash('sha256').update(ip).digest('hex').slice(0, 24)}`;
}

function appendLedgerEntry(entry: Omit<FinancialLedgerEntry, 'id' | 'createdAt'>): FinancialLedgerEntry {
  const existing = readJsonSafe<FinancialLedgerEntry[]>(TALENT_LEDGER_FILE, []);
  const dup = existing.find((e) => e.idempotencyKey === entry.idempotencyKey);
  if (dup) return dup;
  const full: FinancialLedgerEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  writeJsonSafe(TALENT_LEDGER_FILE, [full, ...existing]);
  return full;
}

function appendAdminAudit(entry: Omit<AdminAuditEntry, 'id' | 'createdAt'>): void {
  const existing = readJsonSafe<AdminAuditEntry[]>(ADMIN_AUDIT_LOG_FILE, []);
  const full: AdminAuditEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  writeJsonSafe(ADMIN_AUDIT_LOG_FILE, [full, ...existing.slice(0, 4999)]);
}

function isCreatorSuspendedById(creatorId: string): boolean {
  const rawCreators = readJsonSafe<Array<{ id?: string; status?: string }>>(TALENT_CREATORS_FILE, []);
  const found = rawCreators.find((c) => c.id === creatorId);
  return Boolean(found && found.status === 'rejected');
}

function isPublishedPost(postId: string): { exists: boolean; creatorId?: string } {
  const posts = readJsonSafe<Array<{ id?: string; published?: boolean; creatorId?: string }>>(
    TALENT_POSTS_FILE,
    []
  );
  const found = posts.find((p) => p.id === postId && p.published);
  return found ? { exists: true, creatorId: found.creatorId } : { exists: false };
}

const actionRateBuckets = new Map<string, number[]>();
function isActionRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (actionRateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= maxRequests) {
    actionRateBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  if (actionRateBuckets.size > 10000) {
    actionRateBuckets.clear();
  }
  actionRateBuckets.set(key, recent);
  return false;
}

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || 'https://sppegdlvstfbhovhparh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_CNny01IpoucG7K_U2tGKpg_iLV75s4h';
const AUTHORIZED_ADMIN_EMAIL = (
  process.env.VITE_ADMIN_EMAIL || 'sebastien@grseirefugeesports.org'
).toLowerCase();

const supabaseAuthClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

interface SubmissionRecord {
  id: string;
  type: 'contact' | 'partnership' | 'newsletter';
  name: string;
  email: string;
  organization?: string;
  organizationType?: string;
  subject: string;
  message: string;
  createdAt: string;
  reviewed: boolean;
  emailDelivered?: boolean;
  emailChannel?: 'smtp' | 'resend' | 'none' | 'error' | 'admin-import' | 'unsubscribed';
  subscriptionStatus?: 'active' | 'unsubscribed';
  unsubscribedAt?: string;
}

const DEFAULT_NOTIFY_RECIPIENTS = [
  'contact@grseirefugeesports.org',
  'sebastien@grseirefugeesports.org',
];

function getNotifyRecipients(): string[] {
  const raw = process.env.NOTIFY_EMAIL_TO || '';
  const parsed = raw
    .split(',')
    .map((addr) => addr.trim())
    .filter((addr) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr));
  return parsed.length > 0 ? parsed : DEFAULT_NOTIFY_RECIPIENTS;
}

function getEmailChannelStatus(): {
  configured: boolean;
  channel: 'smtp' | 'resend' | 'none';
  recipients: string[];
} {
  const recipients = getNotifyRecipients();
  const hasSmtp = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
  if (hasSmtp) {
    return { configured: true, channel: 'smtp', recipients };
  }
  if (process.env.RESEND_API_KEY?.trim()) {
    return { configured: true, channel: 'resend', recipients };
  }
  return { configured: false, channel: 'none', recipients };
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

function getNodeUnsubscribeSecret(): string {
  const envSecret =
    process.env.UNSUBSCRIBE_SECRET?.trim() || process.env.RESEND_API_KEY?.trim();
  if (envSecret) return envSecret;
  try {
    ensureDataDir();
    if (fs.existsSync(UNSUB_SECRET_FILE)) {
      const stored = fs.readFileSync(UNSUB_SECRET_FILE, 'utf-8').trim();
      if (stored) return stored;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(UNSUB_SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch {
    return '';
  }
}

function signNodeUnsubscribeToken(email: string, secret: string): string {
  if (!secret) return '';
  return crypto
    .createHmac('sha256', secret)
    .update(`grsei-unsub:${email.trim().toLowerCase()}`)
    .digest('hex');
}

function verifyNodeUnsubscribeToken(
  email: string,
  token: string,
  secret: string
): boolean {
  if (!secret || !token) return false;
  const expected = signNodeUnsubscribeToken(email, secret);
  if (expected.length !== token.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

function isRecordUnsubscribed(item: SubmissionRecord): boolean {
  return (
    item.type === 'newsletter' &&
    (item.subscriptionStatus === 'unsubscribed' ||
      item.organizationType === 'unsubscribed' ||
      item.emailChannel === 'unsubscribed')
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

function buildNodeUnsubscribeHtmlPage(
  email: string,
  unsubscribed: boolean,
  errorMsg?: string
): string {
  return `<!DOCTYPE html>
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
}

function buildEmailBodies(record: SubmissionRecord) {
  const isPartner = record.type === 'partnership';
  const isNewsletter = record.type === 'newsletter';
  const kindLabel = isPartner
    ? 'Partnership Inquiry'
    : isNewsletter
    ? 'Newsletter Subscriber'
    : 'Contact Message';
  const safeSubject = stripHeaderNewlines(record.subject);
  const emailSubject = isNewsletter
    ? `[GRSEI Newsletter Subscriber] ${stripHeaderNewlines(record.email)}`
    : `[GRSEI ${kindLabel}] ${safeSubject}${
        record.organization ? ` — ${stripHeaderNewlines(record.organization)}` : ''
      }`;

  const textLines = [
    `New ${kindLabel} submitted on www.grseirefugeesports.org`,
    `Reference ID: ${record.id}`,
    `Submitted At: ${record.createdAt}`,
    ``,
    `Name: ${record.name}`,
    `Reply Email: ${record.email}`,
    ...(record.organization ? [`Organization: ${record.organization}`] : []),
    ...(record.organizationType ? [`Category: ${record.organizationType}`] : []),
    `Topic / Subject: ${record.subject}`,
    ``,
    `Message:`,
    record.message,
  ];

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #0F172A; max-width: 640px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden;">
      <div style="background: #0B1F3A; color: #FFFFFF; padding: 20px 24px;">
        <p style="margin: 0 0 4px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #EAB308; font-weight: 700;">
          GRSEI – Giharo Refugee Sports &amp; Entertainment Initiative
        </p>
        <h2 style="margin: 0; font-size: 20px; font-weight: 600;">New ${escapeHtml(kindLabel)}</h2>
      </div>
      <div style="padding: 24px; background: #FFFFFF;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 18px;">
          <tr>
            <td style="padding: 6px 0; color: #64748B; width: 150px;"><strong>From:</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(record.name)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748B;"><strong>Email:</strong></td>
            <td style="padding: 6px 0;"><a href="mailto:${escapeHtml(record.email)}" style="color: #15803D;">${escapeHtml(record.email)}</a></td>
          </tr>
          ${
            record.organization
              ? `<tr><td style="padding: 6px 0; color: #64748B;"><strong>Organization:</strong></td><td style="padding: 6px 0;">${escapeHtml(record.organization)}</td></tr>`
              : ''
          }
          ${
            record.organizationType
              ? `<tr><td style="padding: 6px 0; color: #64748B;"><strong>Category:</strong></td><td style="padding: 6px 0;">${escapeHtml(record.organizationType)}</td></tr>`
              : ''
          }
          <tr>
            <td style="padding: 6px 0; color: #64748B;"><strong>Subject:</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(record.subject)}</td>
          </tr>
        </table>
        <div style="padding: 16px; background: #FAF9F6; border: 1px solid #E2E8F0; border-radius: 8px;">
          <p style="margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748B; font-weight: 700;">Message</p>
          <p style="margin: 0; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(record.message)}</p>
        </div>
        <p style="margin: 18px 0 0; font-size: 12px; color: #64748B;">
          Reply directly to this email to respond to ${escapeHtml(record.name)}. Ref: ${escapeHtml(record.id)}
        </p>
      </div>
    </div>
  `;

  return {
    subject: emailSubject,
    text: textLines.join('\n'),
    html,
  };
}

async function sendGrseiNotificationEmail(record: SubmissionRecord): Promise<{
  emailDelivered: boolean;
  emailChannel: 'smtp' | 'resend' | 'none' | 'error';
}> {
  const status = getEmailChannelStatus();
  if (!status.configured) {
    return { emailDelivered: false, emailChannel: 'none' };
  }

  const { subject, text, html } = buildEmailBodies(record);
  const replyToAddress = `${stripHeaderNewlines(record.name)} <${stripHeaderNewlines(record.email)}>`;

  if (status.channel === 'smtp') {
    try {
      const port = Number(process.env.SMTP_PORT) || 465;
      const secure =
        process.env.SMTP_SECURE !== undefined
          ? process.env.SMTP_SECURE === 'true'
          : port === 465;

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim(),
        port,
        secure,
        auth: {
          user: process.env.SMTP_USER?.trim(),
          pass: process.env.SMTP_PASS,
        },
      });

      const fromAddress =
        process.env.SMTP_FROM?.trim() ||
        `GRSEI Website <${process.env.SMTP_USER?.trim()}>`;
      const toRecipient = status.recipients[0];
      const ccRecipients = status.recipients.slice(1);

      await transporter.sendMail({
        from: fromAddress,
        to: toRecipient,
        ...(ccRecipients.length > 0 ? { cc: ccRecipients.join(', ') } : {}),
        replyTo: replyToAddress,
        subject,
        text,
        html,
      });

      return { emailDelivered: true, emailChannel: 'smtp' };
    } catch (err) {
      console.error('GRSEI SMTP notification failed:', (err as Error).message);
      return { emailDelivered: false, emailChannel: 'error' };
    }
  }

  if (status.channel === 'resend') {
    try {
      const apiKey = process.env.RESEND_API_KEY?.trim() || '';
      const fromAddress =
        process.env.RESEND_FROM?.trim() ||
        process.env.SMTP_FROM?.trim() ||
        'GRSEI Website <contact@grseirefugeesports.org>';
      const toRecipient = status.recipients[0];
      const ccRecipients = status.recipients.slice(1);

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [toRecipient],
          ...(ccRecipients.length > 0 ? { cc: ccRecipients } : {}),
          reply_to: stripHeaderNewlines(record.email),
          subject,
          text,
          html,
        }),
      });

      if (!response.ok) {
        console.error('GRSEI Resend notification failed with status:', response.status);
        return { emailDelivered: false, emailChannel: 'error' };
      }

      return { emailDelivered: true, emailChannel: 'resend' };
    } catch (err) {
      console.error('GRSEI Resend notification error:', (err as Error).message);
      return { emailDelivered: false, emailChannel: 'error' };
    }
  }

  return { emailDelivered: false, emailChannel: 'none' };
}

type TalentLevel =
  | 'Starter'
  | 'Level 1: Bronze'
  | 'Level 2: Silver'
  | 'Level 3: Gold';

interface TalentCreatorRecord {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  stageName?: string;
  category: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  authProvider: 'google' | 'facebook' | 'email';
  socialLink1?: string;
  socialLink2?: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  referralCode: string;
  referredByCode?: string;
  referralCount: number;
  level: TalentLevel;
}

interface TalentCommentRecord {
  id: string;
  postId: string;
  creatorId: string;
  creatorName: string;
  creatorAvatarUrl?: string;
  text: string;
  createdAt: string;
}

interface TalentPeerMessageRecord {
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

interface TalentSocialStore {
  follows: Record<string, string[]>; // followerId -> targetCreatorId[]
  likes: Record<string, string[]>; // postId -> userId[]
  saves: Record<string, string[]>; // postId -> userId[]
  views: Record<string, number>; // postId -> count
  comments: TalentCommentRecord[];
  peerMessages: TalentPeerMessageRecord[];
}

const SERVER_SPAM_REGEX =
  /https?:\/\/|bit\.ly|tinyurl\.com|t\.me\/|wa\.me\/|whatsapp|telegram|free money|crypto|bitcoin|usdt|forex|investment|click here|win prize|send money|western union|m-?pesa/i;

function isServerSpamMessage(text: string): boolean {
  return Boolean(text && SERVER_SPAM_REGEX.test(text));
}

function sanitizeServerProfileImg(raw: unknown): string {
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

function readSocialStore(): TalentSocialStore {
  const empty: TalentSocialStore = {
    follows: {},
    likes: {},
    saves: {},
    views: {},
    comments: [],
    peerMessages: [],
  };
  const data = readJsonSafe<Partial<TalentSocialStore>>(TALENT_SOCIAL_FILE, empty);
  return {
    follows: data.follows && typeof data.follows === 'object' ? data.follows : {},
    likes: data.likes && typeof data.likes === 'object' ? data.likes : {},
    saves: data.saves && typeof data.saves === 'object' ? data.saves : {},
    views: data.views && typeof data.views === 'object' ? data.views : {},
    comments: Array.isArray(data.comments) ? data.comments : [],
    peerMessages: Array.isArray(data.peerMessages) ? data.peerMessages : [],
  };
}

function buildServerSocialSummary(store: TalentSocialStore, viewerId?: string) {
  const followersMap: Record<string, string[]> = {};
  const followingMap: Record<string, string[]> = {};
  for (const [followerId, targets] of Object.entries(store.follows)) {
    const clean = Array.from(new Set((targets || []).filter((t) => t && t !== followerId)));
    if (clean.length > 0) followingMap[followerId] = clean;
    for (const tid of clean) {
      if (!followersMap[tid]) followersMap[tid] = [];
      if (!followersMap[tid].includes(followerId)) followersMap[tid].push(followerId);
    }
  }
  const commentCounts: Record<string, number> = {};
  for (const c of store.comments) {
    commentCounts[c.postId] = (commentCounts[c.postId] || 0) + 1;
  }
  const postIds = new Set<string>([
    ...Object.keys(store.likes),
    ...Object.keys(store.saves),
    ...Object.keys(store.views),
    ...Object.keys(commentCounts),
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
  const savedPostIds: string[] = [];
  for (const pid of postIds) {
    const likes = Array.from(new Set(store.likes[pid] || []));
    const saves = Array.from(new Set(store.saves[pid] || []));
    const savedByMe = Boolean(viewerId && saves.includes(viewerId));
    if (savedByMe) savedPostIds.push(pid);
    postStats[pid] = {
      viewsCount: Math.max(0, Number(store.views[pid] || 0)),
      likesCount: likes.length,
      commentsCount: commentCounts[pid] || 0,
      likedByMe: Boolean(viewerId && likes.includes(viewerId)),
      savedByMe,
    };
  }
  return { postStats, followersMap, followingMap, savedPostIds };
}

async function resolveOptionalCreatorId(req: Request): Promise<string | undefined> {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return undefined;
  const token = authHeader.slice(7).trim();
  if (!token) return undefined;
  try {
    const { data, error } = await supabaseAuthClient.auth.getUser(token);
    if (error || !data?.user?.id) return undefined;
    return data.user.id;
  } catch {
    return undefined;
  }
}

interface TalentPostRecord {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorCategory: string;
  creatorLevel: TalentLevel;
  title: string;
  caption: string;
  mediaType: 'photo' | 'video' | 'youtube';
  mediaUrl: string;
  youtubeUrl?: string;
  durationSeconds?: number;
  published: boolean;
  createdAt: string;
}

interface TalentChatRecord {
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

interface AuthenticatedCreatorRequest extends Request {
  authUser?: {
    id: string;
    email: string;
    provider: 'google' | 'facebook' | 'email';
  };
}

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeSocialHttpUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z0-9.-]+\.[a-z]{2,}(\/.*|\?.*)?$/i.test(trimmed)
    ? `https://${trimmed}`
    : '';
  return isValidHttpUrl(withProtocol) ? withProtocol : '';
}

function computeTalentLevel(referralCount: number): TalentLevel {
  if (referralCount >= 6) return 'Level 3: Gold';
  if (referralCount >= 3) return 'Level 2: Silver';
  if (referralCount >= 1) return 'Level 1: Bronze';
  return 'Starter';
}

function enrichCreatorsWithLevels(creators: TalentCreatorRecord[]): TalentCreatorRecord[] {
  return creators.map((creator) => {
    const referralCount = creators.filter(
      (other) =>
        other.id !== creator.id &&
        other.status !== 'rejected' &&
        other.referredByCode &&
        other.referredByCode.toUpperCase() === creator.referralCode.toUpperCase()
    ).length;
    return {
      ...creator,
      referralCount,
      level: computeTalentLevel(referralCount),
    };
  });
}

function generateReferralCode(fullName: string, existingCodes: Set<string>): string {
  const prefix =
    fullName
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'TU';
  for (let i = 0; i < 10; i++) {
    const candidate = `TU-${prefix}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    if (!existingCodes.has(candidate)) return candidate;
  }
  return `TU-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

async function sendDirectEmail(params: {
  to: string[];
  replyTo?: string;
  fromOverride?: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ emailDelivered: boolean; emailChannel: 'smtp' | 'resend' | 'none' | 'error' }> {
  const status = getEmailChannelStatus();
  if (!status.configured) {
    return { emailDelivered: false, emailChannel: 'none' };
  }

  const cleanSubject = stripHeaderNewlines(params.subject);

  if (status.channel === 'smtp') {
    try {
      const port = Number(process.env.SMTP_PORT) || 465;
      const secure =
        process.env.SMTP_SECURE !== undefined
          ? process.env.SMTP_SECURE === 'true'
          : port === 465;

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim(),
        port,
        secure,
        auth: {
          user: process.env.SMTP_USER?.trim(),
          pass: process.env.SMTP_PASS,
        },
      });

      const fromAddress =
        params.fromOverride ||
        process.env.SMTP_FROM?.trim() ||
        `GRSEI Website <${process.env.SMTP_USER?.trim()}>`;

      await transporter.sendMail({
        from: fromAddress,
        to: params.to.join(', '),
        ...(params.replyTo ? { replyTo: stripHeaderNewlines(params.replyTo) } : {}),
        subject: cleanSubject,
        text: params.text,
        html: params.html,
      });

      return { emailDelivered: true, emailChannel: 'smtp' };
    } catch (err) {
      console.error('GRSEI direct SMTP send failed:', (err as Error).message);
      return { emailDelivered: false, emailChannel: 'error' };
    }
  }

  if (status.channel === 'resend') {
    try {
      const apiKey = process.env.RESEND_API_KEY?.trim() || '';
      const fallbackFrom =
        process.env.RESEND_FROM?.trim() ||
        process.env.SMTP_FROM?.trim() ||
        'no-reply GRSEI <onboarding@resend.dev>';
      const fromAddress = params.fromOverride || fallbackFrom;

      const sendReq = (sender: string) =>
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: sender,
            to: params.to,
            ...(params.replyTo ? { reply_to: stripHeaderNewlines(params.replyTo) } : {}),
          subject: cleanSubject,
          text: params.text,
          html: params.html,
        }),
      });

      let response = await sendReq(fromAddress);
      if (!response.ok && params.fromOverride && fallbackFrom !== fromAddress) {
        const angleMatch = fallbackFrom.match(/<([^>]+)>/);
        const fallbackAddr = angleMatch ? angleMatch[1].trim() : fallbackFrom;
        const displayNameMatch = params.fromOverride.match(/^([^<]+)</);
        const displayName = displayNameMatch ? displayNameMatch[1].trim() : 'TALENT UNBOUND';
        response = await sendReq(`${displayName} <${fallbackAddr}>`);
      }

      if (!response.ok) {
        return { emailDelivered: false, emailChannel: 'error' };
      }
      return { emailDelivered: true, emailChannel: 'resend' };
    } catch (err) {
      console.error('GRSEI direct Resend send failed:', (err as Error).message);
      return { emailDelivered: false, emailChannel: 'error' };
    }
  }

  return { emailDelivered: false, emailChannel: 'none' };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath: string, data: unknown) {
  ensureDataDir();
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

// Per-IP sliding window rate limiter for public form submissions
const submissionBuckets = new Map<string, number[]>();
function isRateLimited(
  ip: string,
  bucketType: 'newsletter' | 'inquiry' = 'inquiry'
): boolean {
  const now = Date.now();
  const windowMs = bucketType === 'newsletter' ? 60_000 * 15 : 60_000 * 5;
  const maxRequests = bucketType === 'newsletter' ? 250 : 20;
  const key = `${bucketType}:${ip}`;
  const recent = (submissionBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= maxRequests) {
    submissionBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  if (submissionBuckets.size > 1000) {
    submissionBuckets.clear();
  }
  submissionBuckets.set(key, recent);
  return false;
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing administrator authorization token.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authorization token.' });
    return;
  }

  try {
    const { data, error } = await supabaseAuthClient.auth.getUser(token);
    if (error || !data?.user?.email) {
      res.status(401).json({ error: 'Session verification failed.' });
      return;
    }
    if (data.user.email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
      res.status(403).json({ error: 'Forbidden: unauthorized administrator account.' });
      return;
    }
    (req as AuthenticatedAdminRequest).adminEmail = data.user.email.toLowerCase();
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify administrator session.' });
  }
}

async function requireCreatorUser(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to access Talent Unbound.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid session token.' });
    return;
  }

  try {
    const { data, error } = await supabaseAuthClient.auth.getUser(token);
    if (error || !data?.user?.id || !data?.user?.email) {
      res.status(401).json({ error: 'Session verification failed. Please sign in again.' });
      return;
    }

    const rawProvider = String(data.user.app_metadata?.provider || 'email').toLowerCase();
    const provider: 'google' | 'facebook' | 'email' =
      rawProvider === 'google'
        ? 'google'
        : rawProvider === 'facebook'
        ? 'facebook'
        : 'email';

    (req as AuthenticatedCreatorRequest).authUser = {
      id: data.user.id,
      email: data.user.email.toLowerCase(),
      provider,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify your creator session.' });
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function validateSpamChecks(
  body: Record<string, unknown>,
  ip: string,
  bucketType: 'newsletter' | 'inquiry' = 'inquiry'
): string | null {
  if (typeof body.website_url === 'string' && body.website_url.trim().length > 0) {
    return 'Spam protection triggered.';
  }
  if (typeof body.formLoadedAt === 'number') {
    const elapsed = Date.now() - body.formLoadedAt;
    if (elapsed >= 0 && elapsed < 600) {
      return 'Submission sent too quickly. Please review your message and try again.';
    }
  }
  if (isRateLimited(ip, bucketType)) {
    return 'Too many submissions received. Please wait a few minutes before trying again.';
  }
  return null;
}

function addDirectoryToZip(zip: JSZip, dirName: string) {
  const targetDir = path.resolve(ROOT_DIR, dirName);
  if (!targetDir.startsWith(ROOT_DIR + path.sep) || !fs.existsSync(targetDir)) return;

  const walk = (currentDir: string) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.resolve(currentDir, entry.name);
      if (!fullPath.startsWith(ROOT_DIR + path.sep)) continue;
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) {
          continue;
        }
        walk(fullPath);
      } else if (entry.isFile()) {
        if (
          entry.name.startsWith('API_KEY_YA_RESEND') ||
          entry.name.startsWith('Screenshot_2026-12-02_') ||
          entry.name.startsWith('Screenshot_2026-12-03_130856')
        ) {
          continue;
        }
        const relPath = path.relative(ROOT_DIR, fullPath).replace(/\\/g, '/');
        zip.file(relPath, fs.readFileSync(fullPath));
      }
    }
  };
  walk(targetDir);
}

function addBuiltDistToZip(zip: JSZip, distDir: string) {
  if (!fs.existsSync(distDir)) return;

  const walk = (currentDir: string) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.resolve(currentDir, entry.name);
      if (!fullPath.startsWith(distDir + path.sep)) continue;
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) continue;
        const relPath = path.relative(distDir, fullPath).replace(/\\/g, '/');
        zip.file(relPath, fs.readFileSync(fullPath));
      }
    }
  };
  walk(distDir);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', organization: 'GRSEI' });
  });

  // Public CMS read
  app.get('/api/cms', (_req, res) => {
    const stored = readJsonSafe<Record<string, unknown> | null>(CMS_FILE, null);
    if (!stored) {
      res.status(204).end();
      return;
    }
    res.json(stored);
  });

  // Admin CMS update
  app.put('/api/admin/cms', requireAdmin, (req, res) => {
    const payload = req.body;
    if (!payload || typeof payload !== 'object' || !payload.homepage || !Array.isArray(payload.programmes)) {
      res.status(400).json({ error: 'Invalid CMS payload structure.' });
      return;
    }
    writeJsonSafe(CMS_FILE, payload);
    res.json({ ok: true });
  });

  // Public Contact Form
  app.post('/api/contact', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const ip = req.ip || 'unknown';
    const spamErr = validateSpamChecks(body, ip);
    if (spamErr) {
      res.status(400).json({ error: spamErr });
      return;
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!name || name.length > 120) {
      res.status(400).json({ error: 'Please provide a valid name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!subject || subject.length > 200) {
      res.status(400).json({ error: 'Please provide a valid subject.' });
      return;
    }
    if (message.length < 10 || message.length > 5000) {
      res.status(400).json({ error: 'Message must be between 10 and 5000 characters.' });
      return;
    }

    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const baseRecord: SubmissionRecord = {
      id: crypto.randomUUID(),
      type: 'contact',
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
      reviewed: false,
    };

    const emailResult = await sendGrseiNotificationEmail(baseRecord);
    const record: SubmissionRecord = {
      ...baseRecord,
      emailDelivered: emailResult.emailDelivered,
      emailChannel: emailResult.emailChannel,
    };

    writeJsonSafe(SUBMISSIONS_FILE, [record, ...existing]);
    res.status(201).json({
      ok: true,
      id: record.id,
      emailDelivered: emailResult.emailDelivered,
      emailChannel: emailResult.emailChannel,
    });
  });

  // Public Partnership Form
  app.post('/api/partnership', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const ip = req.ip || 'unknown';
    const spamErr = validateSpamChecks(body, ip);
    if (spamErr) {
      res.status(400).json({ error: spamErr });
      return;
    }

    const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
    const organizationType =
      typeof body.organizationType === 'string' ? body.organizationType.trim() : 'Partner';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : 'Partnership Inquiry';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!organization || organization.length > 160) {
      res.status(400).json({ error: 'Please provide your organization name.' });
      return;
    }
    if (!name || name.length > 120) {
      res.status(400).json({ error: 'Please provide a contact person name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (message.length < 15 || message.length > 6000) {
      res.status(400).json({ error: 'Partnership message must be between 15 and 6000 characters.' });
      return;
    }

    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const baseRecord: SubmissionRecord = {
      id: crypto.randomUUID(),
      type: 'partnership',
      name,
      email,
      organization,
      organizationType,
      subject,
      message,
      createdAt: new Date().toISOString(),
      reviewed: false,
    };

    const emailResult = await sendGrseiNotificationEmail(baseRecord);
    const record: SubmissionRecord = {
      ...baseRecord,
      emailDelivered: emailResult.emailDelivered,
      emailChannel: emailResult.emailChannel,
    };

    writeJsonSafe(SUBMISSIONS_FILE, [record, ...existing]);
    res.status(201).json({
      ok: true,
      id: record.id,
      emailDelivered: emailResult.emailDelivered,
      emailChannel: emailResult.emailChannel,
    });
  });

  // Public Newsletter Subscription
  app.post('/api/newsletter', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const ip = req.ip || 'unknown';
    const spamErr = validateSpamChecks(body, ip, 'newsletter');
    if (spamErr) {
      res.status(400).json({ error: spamErr });
      return;
    }

    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (rawName.length > 120) {
      res.status(400).json({ error: 'Name must be 120 characters or fewer.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const matchedRecord = existing.find(
      (item) => item.type === 'newsletter' && item.email.toLowerCase() === email
    );
    if (matchedRecord) {
      if (isRecordUnsubscribed(matchedRecord)) {
        res.status(409).json({
          ok: false,
          unsubscribed: true,
          error:
            'This email address previously unsubscribed from GRSEI updates. Please contact contact@grseirefugeesports.org if you wish to re-subscribe.',
        });
        return;
      }
      res.status(200).json({
        ok: true,
        alreadySubscribed: true,
        emailDelivered: true,
      });
      return;
    }

    const subscriberName = rawName || 'Newsletter Subscriber';
    const baseRecord: SubmissionRecord = {
      id: crypto.randomUUID(),
      type: 'newsletter',
      name: subscriberName,
      email,
      organizationType: 'active',
      subject: 'Newsletter Subscription',
      message: `New subscriber (${email}) opted in to receive GRSEI programme updates and stories.`,
      createdAt: new Date().toISOString(),
      reviewed: false,
      subscriptionStatus: 'active',
    };

    const emailResult = await sendGrseiNotificationEmail(baseRecord);
    const record: SubmissionRecord = {
      ...baseRecord,
      emailDelivered: emailResult.emailDelivered,
      emailChannel: emailResult.emailChannel,
    };

    writeJsonSafe(SUBMISSIONS_FILE, [record, ...existing]);
    res.status(201).json({
      ok: true,
      id: record.id,
      emailDelivered: emailResult.emailDelivered,
      emailChannel: emailResult.emailChannel,
    });
  });

  // Public one-click or manual newsletter unsubscribe
  app.get('/api/newsletter/unsubscribe', (req, res) => {
    const email = stripHeaderNewlines(String(req.query.email || '')).toLowerCase();
    const token = String(req.query.token || '').trim();
    const secret = getNodeUnsubscribeSecret();
    const wantsJson = (req.headers.accept || '').includes('application/json');

    if (!isValidEmail(email) || !verifyNodeUnsubscribeToken(email, token, secret)) {
      if (wantsJson) {
        res.status(400).json({ error: 'Invalid or expired unsubscribe link.' });
        return;
      }
      res
        .status(400)
        .type('html')
        .send(
          buildNodeUnsubscribeHtmlPage(
            email,
            false,
            'This unsubscribe link is invalid or incomplete. Please use the unsubscribe form on www.grseirefugeesports.org/unsubscribe.'
          )
        );
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    let changed = false;
    const updated = existing.map((item) => {
      if (item.type === 'newsletter' && item.email.toLowerCase() === email) {
        changed = true;
        return {
          ...item,
          organization: nowIso,
          organizationType: 'unsubscribed',
          subscriptionStatus: 'unsubscribed' as const,
          unsubscribedAt: nowIso,
        };
      }
      return item;
    });
    if (changed) {
      writeJsonSafe(SUBMISSIONS_FILE, updated);
    }

    if (wantsJson) {
      res.json({ ok: true, email, unsubscribed: true });
      return;
    }
    res.type('html').send(buildNodeUnsubscribeHtmlPage(email, true));
  });

  app.post('/api/newsletter/unsubscribe', (req, res) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(ip, 'newsletter')) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.website_url === 'string' && body.website_url.trim()) {
      res.status(400).json({ error: 'Spam protection triggered.' });
      return;
    }

    const email = stripHeaderNewlines(
      String(body.email || req.query.email || '')
    ).toLowerCase();
    const token = String(body.token || req.query.token || '').trim();
    const secret = getNodeUnsubscribeSecret();

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    if (token && !verifyNodeUnsubscribeToken(email, token, secret)) {
      res.status(400).json({ error: 'Invalid or expired one-click unsubscribe token.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    let changed = false;
    const updated = existing.map((item) => {
      if (item.type === 'newsletter' && item.email.toLowerCase() === email) {
        changed = true;
        return {
          ...item,
          organization: nowIso,
          organizationType: 'unsubscribed',
          subscriptionStatus: 'unsubscribed' as const,
          unsubscribedAt: nowIso,
        };
      }
      return item;
    });
    if (changed) {
      writeJsonSafe(SUBMISSIONS_FILE, updated);
    }

    res.json({
      ok: true,
      email,
      unsubscribed: true,
      method: token ? 'one-click' : 'manual',
    });
  });

  // Admin: read & save newsletter drafts / archive in local Node mode
  app.get('/api/admin/newsletter/campaigns', requireAdmin, (_req, res) => {
    const campaigns = readJsonSafe<NewsletterCampaign[]>(NEWSLETTERS_FILE, []);
    res.json({ campaigns });
  });

  app.put('/api/admin/newsletter/campaigns', requireAdmin, (req, res) => {
    const campaigns = (req.body as Record<string, unknown>)?.campaigns;
    if (!Array.isArray(campaigns)) {
      res.status(400).json({ error: 'Invalid campaigns payload.' });
      return;
    }
    writeJsonSafe(NEWSLETTERS_FILE, campaigns);
    res.json({ ok: true });
  });

  // Admin Bulk Import / Add Newsletter Subscribers (up to 500 per request)
  app.post('/api/admin/newsletter/subscribers', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawEntries = Array.isArray(body.subscribers) ? body.subscribers : [];
    if (rawEntries.length === 0) {
      res.status(400).json({ error: 'Please enter at least one valid email address.' });
      return;
    }
    if (rawEntries.length > 500) {
      res.status(400).json({ error: 'Maximum 500 subscribers per import batch.' });
      return;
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
      res.status(400).json({ error: 'No valid email addresses found in your input.' });
      return;
    }

    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const existingNewsletterEmails = new Set(
      existing
        .filter((item) => item.type === 'newsletter')
        .map((item) => item.email.toLowerCase())
    );
    const unsubscribedEmails = new Set(
      existing
        .filter((item) => isRecordUnsubscribed(item))
        .map((item) => item.email.toLowerCase())
    );

    const newRecords: SubmissionRecord[] = [];
    let skippedDuplicates = 0;
    let skippedUnsubscribed = 0;
    const nowIso = new Date().toISOString();

    for (const [email, name] of candidateMap.entries()) {
      if (unsubscribedEmails.has(email)) {
        skippedUnsubscribed++;
        continue;
      }
      if (existingNewsletterEmails.has(email)) {
        skippedDuplicates++;
        continue;
      }
      newRecords.push({
        id: crypto.randomUUID(),
        type: 'newsletter',
        name,
        email,
        organizationType: 'active',
        subject: 'Newsletter Subscription',
        message: `Subscriber (${email}) added to receive GRSEI programme updates and stories.`,
        createdAt: nowIso,
        reviewed: true,
        emailDelivered: true,
        emailChannel: 'admin-import',
        subscriptionStatus: 'active',
      });
    }

    if (newRecords.length > 0) {
      writeJsonSafe(SUBMISSIONS_FILE, [...newRecords, ...existing]);
    }

    res.json({
      ok: true,
      addedCount: newRecords.length,
      skippedDuplicates,
      skippedUnsubscribed,
      invalidCount,
      totalSubscribers: existingNewsletterEmails.size + newRecords.length,
    });
  });

  // Admin: bulk delete selected newsletter subscribers
  app.post('/api/admin/newsletter/subscribers/bulk-delete', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawIds = Array.isArray(body.ids) ? body.ids : [];
    const idSet = new Set(
      rawIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    );
    if (idSet.size === 0 || idSet.size > 500) {
      res.status(400).json({ error: 'Select between 1 and 500 subscriber records to delete.' });
      return;
    }

    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    let deletedCount = 0;
    const filtered = existing.filter((item) => {
      if (item.type === 'newsletter' && idSet.has(item.id)) {
        deletedCount++;
        return false;
      }
      return true;
    });
    writeJsonSafe(SUBMISSIONS_FILE, filtered);
    res.json({ ok: true, deletedCount });
  });

  // Admin: delete ALL newsletter subscribers (requires DELETE ALL confirmation)
  app.post('/api/admin/newsletter/subscribers/delete-all', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    if (body.confirmText !== 'DELETE ALL') {
      res.status(400).json({ error: 'Confirmation phrase DELETE ALL is required.' });
      return;
    }

    const existing = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    let deletedCount = 0;
    const filtered = existing.filter((item) => {
      if (item.type === 'newsletter') {
        deletedCount++;
        return false;
      }
      return true;
    });
    writeJsonSafe(SUBMISSIONS_FILE, filtered);
    res.json({ ok: true, deletedCount });
  });

  // Admin Newsletter Broadcast (testSend to admin OR confirmed send to active subscribers)
  app.post('/api/admin/newsletter/send', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const isTestSend = body.testSend === true;
    if (!isTestSend && body.confirmed !== true) {
      res.status(400).json({
        error: 'Explicit send confirmation is required before emailing subscribers.',
      });
      return;
    }

    const { campaign, error: validationErr } = sanitizeCampaignPayload(body);
    if (validationErr || !campaign) {
      res.status(400).json({ error: validationErr || 'Invalid newsletter content.' });
      return;
    }

    const status = getEmailChannelStatus();
    if (!status.configured) {
      res.status(400).json({
        error: 'Email relay is not configured. Configure SMTP or Resend secrets first.',
      });
      return;
    }

    const secret = getNodeUnsubscribeSecret();

    if (isTestSend) {
      const token = signNodeUnsubscribeToken(AUTHORIZED_ADMIN_EMAIL, secret);
      const unsubUrl = token
        ? `${GRSEI_WEBSITE_BASE}/unsubscribe?email=${encodeURIComponent(
            AUTHORIZED_ADMIN_EMAIL
          )}&token=${encodeURIComponent(token)}`
        : `${GRSEI_WEBSITE_BASE}/unsubscribe?email=${encodeURIComponent(AUTHORIZED_ADMIN_EMAIL)}`;
      const rendered = renderGrseiNewsletterEmail(campaign, { unsubscribeUrl: unsubUrl });
      const testSubject = `[TEST] ${rendered.subject}`;
      const testRes = await sendDirectEmail({
        to: [AUTHORIZED_ADMIN_EMAIL],
        replyTo: 'contact@grseirefugeesports.org',
        subject: testSubject,
        text: rendered.text,
        html: rendered.html,
      });
      if (!testRes.emailDelivered) {
        res.status(502).json({ error: 'Email provider could not deliver the test email.' });
        return;
      }
      res.json({
        ok: true,
        testSent: true,
        recipient: AUTHORIZED_ADMIN_EMAIL,
        subject: testSubject,
      });
      return;
    }

    const list = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const subscriberMap = new Map<string, boolean>();
    for (const item of list) {
      if (item.type !== 'newsletter' || !isValidEmail(item.email)) continue;
      const cleaned = stripHeaderNewlines(item.email.toLowerCase());
      const unsub = isRecordUnsubscribed(item);
      if (unsub || !subscriberMap.has(cleaned)) {
        subscriberMap.set(cleaned, unsub || subscriberMap.get(cleaned) === true);
      }
    }

    const activeEmails: string[] = [];
    let skippedUnsubscribed = 0;
    for (const [email, isUnsub] of subscriberMap.entries()) {
      if (isUnsub) {
        skippedUnsubscribed++;
      } else {
        activeEmails.push(email);
      }
    }

    if (activeEmails.length === 0) {
      res.status(400).json({
        error:
          skippedUnsubscribed > 0
            ? 'All stored contacts have unsubscribed. No active subscribers to send to.'
            : 'There are no active newsletter subscribers yet.',
      });
      return;
    }

    try {
      if (status.channel === 'smtp') {
        const port = Number(process.env.SMTP_PORT) || 465;
        const secure =
          process.env.SMTP_SECURE !== undefined
            ? process.env.SMTP_SECURE === 'true'
            : port === 465;
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST?.trim(),
          port,
          secure,
          auth: {
            user: process.env.SMTP_USER?.trim(),
            pass: process.env.SMTP_PASS,
          },
        });
        const requestedSender =
          typeof (req.body as Record<string, unknown>)?.senderEmail === 'string'
            ? String((req.body as Record<string, unknown>).senderEmail).trim().toLowerCase()
            : 'noreply@grseirefugeesports.org';
        const allowedSenders = new Set([
          'noreply@grseirefugeesports.org',
          'contact@grseirefugeesports.org',
          'info@grseirefugeesports.org',
        ]);
        const activeSenderAddr = allowedSenders.has(requestedSender)
          ? requestedSender
          : 'noreply@grseirefugeesports.org';
        const fromAddress = `GRSEI Refugee Sports Entertainment Initiative <${activeSenderAddr}>`;

        let sentCount = 0;
        let failedBatches = 0;
        for (const recipientEmail of activeEmails) {
          const token = signNodeUnsubscribeToken(recipientEmail, secret);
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
          try {
            await transporter.sendMail({
              from: fromAddress,
              to: recipientEmail,
              replyTo: activeSenderAddr,
              subject: rendered.subject,
              text: rendered.text,
              html: rendered.html,
              headers: {
                'List-Unsubscribe': `<${apiUnsubUrl}>, <${pageUnsubUrl}>`,
                'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
              },
            });
            sentCount++;
          } catch {
            failedBatches++;
          }
        }
        res.json({
          ok: true,
          sentCount,
          skippedUnsubscribed,
          totalActiveSubscribers: activeEmails.length,
          batches: activeEmails.length,
          failedBatches,
          sendMethod: 'smtp-individual',
        });
      } else if (status.channel === 'resend') {
        const apiKey = process.env.RESEND_API_KEY?.trim() || '';
        const requestedSender =
          typeof (req.body as Record<string, unknown>)?.senderEmail === 'string'
            ? String((req.body as Record<string, unknown>).senderEmail).trim().toLowerCase()
            : 'noreply@grseirefugeesports.org';
        const allowedSenders = new Set([
          'noreply@grseirefugeesports.org',
          'contact@grseirefugeesports.org',
          'info@grseirefugeesports.org',
        ]);
        const activeSenderAddr = allowedSenders.has(requestedSender)
          ? requestedSender
          : 'noreply@grseirefugeesports.org';
        const fromAddress = `GRSEI Refugee Sports Entertainment Initiative <${activeSenderAddr}>`;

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

          const batchPayload = batch.map((recipientEmail) => {
            const token = signNodeUnsubscribeToken(recipientEmail, secret);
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
              reply_to: activeSenderAddr,
              subject: rendered.subject,
              text: rendered.text,
              html: rendered.html,
              headers: {
                'List-Unsubscribe': `<${apiUnsubUrl}>, <${pageUnsubUrl}>`,
                'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
              },
            };
          });

          let response = await fetch('https://api.resend.com/emails/batch', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(batchPayload),
          });

          if (response.status === 404 || response.status === 405) {
            sendMethod = 'resend-bcc';
            const fallbackRendered = renderGrseiNewsletterEmail(campaign, {
              unsubscribeUrl: `${GRSEI_WEBSITE_BASE}/unsubscribe`,
            });
            response = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: fromAddress,
                to: [activeSenderAddr],
                bcc: batch,
                reply_to: activeSenderAddr,
                subject: fallbackRendered.subject,
                text: fallbackRendered.text,
                html: fallbackRendered.html,
              }),
            });
          }

          if (response.ok) {
            sentCount += batch.length;
          } else {
            failedBatches++;
            const errData = (await response.json().catch(() => ({}))) as { message?: string };
            lastErrorMessage =
              errData?.message || `Email provider returned status ${response.status}`;
          }
        }

        if (sentCount === 0) {
          res.status(502).json({
            error: lastErrorMessage || 'Email provider rejected the newsletter broadcast.',
          });
          return;
        }

        res.json({
          ok: true,
          sentCount,
          skippedUnsubscribed,
          totalActiveSubscribers: activeEmails.length,
          batches: totalBatches,
          failedBatches,
          sendMethod,
        });
      }
    } catch (err) {
      console.error('GRSEI newsletter broadcast failed:', (err as Error).message);
      res.status(500).json({ error: 'Unable to send newsletter update right now.' });
    }
  });

  // Admin Email Relay Status (non-secret status check)
  app.get('/api/admin/email-status', requireAdmin, (_req, res) => {
    res.json(getEmailChannelStatus());
  });

  // Admin Submissions Endpoints
  app.get('/api/admin/submissions', requireAdmin, (_req, res) => {
    const rawList = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const list = rawList.map((item) => {
      if (item.type !== 'newsletter') return item;
      const unsubscribed = isRecordUnsubscribed(item);
      return {
        ...item,
        subscriptionStatus: unsubscribed ? ('unsubscribed' as const) : ('active' as const),
        unsubscribedAt:
          item.unsubscribedAt ||
          (unsubscribed && item.organization ? item.organization : undefined),
      };
    });
    res.json({ submissions: list });
  });

  app.patch('/api/admin/submissions/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const reviewed = Boolean(req.body?.reviewed);
    const list = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const updated = list.map((item) => (item.id === id ? { ...item, reviewed } : item));
    writeJsonSafe(SUBMISSIONS_FILE, updated);
    res.json({ ok: true });
  });

  app.delete('/api/admin/submissions/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const list = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const updated = list.filter((item) => item.id !== id);
    writeJsonSafe(SUBMISSIONS_FILE, updated);
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // TALENT UNBOUND CREATOR PORTAL, VERIFICATION, MEDIA POSTING & LEVELS
  // ---------------------------------------------------------------------------

  // Public Talent Unbound Showcase Feed
  app.get('/api/talent/feed', async (req, res) => {
    const viewerId = await resolveOptionalCreatorId(req);
    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const creators = enrichCreatorsWithLevels(rawCreators);
    const approvedIds = new Set(creators.filter((c) => c.status !== 'rejected').map((c) => c.id));
    const creatorMap = new Map(creators.map((c) => [c.id, c]));
    const social = buildServerSocialSummary(readSocialStore(), viewerId);

    const rawPosts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []);
    const posts = rawPosts
      .filter((p) => p.published && (approvedIds.has(p.creatorId) || !creatorMap.has(p.creatorId)))
      .map((p) => {
        const owner = creatorMap.get(p.creatorId);
        const stats = social.postStats[p.id];
        return {
          ...p,
          creatorName: owner?.stageName?.trim() || owner?.fullName || p.creatorName,
          creatorAvatarUrl: owner?.avatarUrl || undefined,
          creatorLevel: owner?.level || p.creatorLevel,
          creatorCategory: owner?.category || p.creatorCategory,
          viewsCount: stats?.viewsCount || 0,
          likesCount: stats?.likesCount || 0,
          commentsCount: stats?.commentsCount || 0,
          likedByMe: Boolean(stats?.likedByMe),
          savedByMe: Boolean(stats?.savedByMe),
        };
      });

    const featuredCreators = creators
      .filter((c) => c.status !== 'rejected')
      .map((c) => ({
        id: c.id,
        displayName: c.stageName?.trim() || c.fullName,
        category: c.category,
        level: c.level,
        referralCount: c.referralCount,
        socialLink1: c.socialLink1,
        socialLink2: c.socialLink2,
        avatarUrl: c.avatarUrl || undefined,
      }));

    res.json({
      posts,
      featuredCreators,
      stats: {
        verifiedCreators: featuredCreators.length,
        publishedWorks: posts.length,
      },
    });
  });

  // Safe static serving for verified creator uploads
  app.get('/talent-uploads/:filename', (req, res) => {
    const fileName = path.basename(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|jpeg|png|webp|gif|mp4|webm|mov)$/i.test(fileName)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(TALENT_UPLOADS_DIR, fileName);
    if (!resolved.startsWith(TALENT_UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Signed-in creator profile & invited friends
  app.get('/api/talent/me', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const creators = enrichCreatorsWithLevels(rawCreators);
    const creator = creators.find((c) => c.id === authUser.id) || null;

    if (!creator) {
      res.json({ creator: null, posts: [], invitedFriends: [] });
      return;
    }

    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []).filter(
      (p) => p.creatorId === creator.id
    );
    const invitedFriends = creators
      .filter(
        (other) =>
          other.id !== creator.id &&
          other.referredByCode &&
          other.referredByCode.toUpperCase() === creator.referralCode.toUpperCase()
      )
      .map((f) => ({
        id: f.id,
        name: f.stageName?.trim() || f.fullName,
        category: f.category,
        status: f.status,
        submittedAt: f.submittedAt,
      }));

    res.json({ creator, posts, invitedFriends });
  });

  // Instant creator signup (uses SUPABASE_SECRET_KEY when configured to auto-confirm without email rate-limit blockers)
  app.post('/api/talent/signup', async (req, res) => {
    const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
    if (!secretKey) {
      res.status(503).json({
        error: 'Server-assisted signup requires SUPABASE_SECRET_KEY.',
        code: 'SIGNUP_ADMIN_NOT_CONFIGURED',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const fullName =
      typeof body.fullName === 'string' ? stripHeaderNewlines(body.fullName) : '';
    const phone =
      typeof body.phone === 'string'
        ? stripHeaderNewlines(body.phone).replace(/[^0-9+\-()\s]/g, '').trim().slice(0, 40)
        : '';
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
    const socialLink1 = normalizeSocialHttpUrl(body.socialLink1);
    const socialLink2 = normalizeSocialHttpUrl(body.socialLink2);
    const rawReferral =
      typeof body.referredByCode === 'string'
        ? stripHeaderNewlines(body.referredByCode).toUpperCase()
        : '';

    if (fullName.length < 2 || fullName.length > 120) {
      res.status(400).json({ error: 'Please enter your full name (2–120 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 6) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const adminHeaders = {
      apikey: secretKey,
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    };

    let userId = '';
    try {
      const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
        method: 'POST',
        headers: adminHeaders,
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
      });

      if (createRes.ok) {
        const created = (await createRes.json()) as { id?: string };
        userId = created.id || '';
      } else {
        const errJson = (await createRes.json().catch(() => ({}))) as {
          msg?: string;
          message?: string;
          error_code?: string;
        };
        const errText = `${errJson.error_code || ''} ${errJson.msg || ''} ${
          errJson.message || ''
        }`.toLowerCase();
        if (
          createRes.status === 422 ||
          errText.includes('already') ||
          errText.includes('exists')
        ) {
          res.status(409).json({
            error:
              'This email is already registered. Please switch to "Creator Login" to sign in, or use "Reset Password".',
            code: 'ALREADY_REGISTERED',
          });
          return;
        }
        res.status(400).json({
          error: errJson.msg || errJson.message || 'Unable to create creator account.',
        });
        return;
      }
    } catch {
      res.status(502).json({ error: 'Unable to connect to authentication service.' });
      return;
    }

    if (!userId) {
      res.status(500).json({ error: 'Account creation did not return a user ID.' });
      return;
    }

    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const existingCodes = new Set(rawCreators.map((c) => c.referralCode.toUpperCase()));
    const validReferrer = rawCreators.find(
      (c) =>
        c.id !== userId &&
        rawReferral &&
        c.referralCode.toUpperCase() === rawReferral
    );
    const referralCode = generateReferralCode(fullName, existingCodes);

    const savedCreator: TalentCreatorRecord = {
      id: userId,
      email,
      fullName,
      phone: phone || undefined,
      stageName: stageName || undefined,
      category,
      bio: bio || undefined,
      authProvider: 'email',
      socialLink1: socialLink1 || undefined,
      socialLink2: socialLink2 || undefined,
      status: 'approved',
      submittedAt: new Date().toISOString(),
      referralCode,
      referredByCode: validReferrer ? validReferrer.referralCode : undefined,
      referralCount: 0,
      level: 'Starter',
    };

    rawCreators.unshift(savedCreator);
    const enriched = enrichCreatorsWithLevels(rawCreators);
    writeJsonSafe(TALENT_CREATORS_FILE, enriched);

    await fetch(`${SUPABASE_URL}/rest/v1/talent_creators?on_conflict=id`, {
      method: 'POST',
      headers: {
        ...adminHeaders,
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        id: savedCreator.id,
        email: savedCreator.email,
        full_name: savedCreator.fullName,
        stage_name: savedCreator.stageName || null,
        category: savedCreator.category,
        bio: savedCreator.bio || null,
        auth_provider: 'email',
        social_link_1: savedCreator.socialLink1 || '',
        social_link_2: savedCreator.socialLink2 || '',
        status: 'approved',
        submitted_at: savedCreator.submittedAt,
        referral_code: savedCreator.referralCode,
        referred_by_code: savedCreator.referredByCode || null,
        referral_count: 0,
        level: 'Starter',
      }),
    }).catch(() => undefined);

    await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        user_metadata: {
          full_name: fullName,
          phone: phone || null,
          stage_name: stageName || null,
          talent_profile: savedCreator,
        },
      }),
    }).catch(() => undefined);

    const recipients = getNotifyRecipients();
    const emailRes = await sendDirectEmail({
      to: recipients,
      replyTo: email,
      subject: `[GRSEI Talent Unbound] New Member: ${fullName}`,
      text: [
        `New Talent Unbound Creator Registration on www.grseirefugeesports.org`,
        `Full Name: ${fullName}`,
        `Email: ${email}`,
        `Phone Number: ${phone || 'Not provided'}`,
        `Category: ${category}`,
        `Creator Invite Code: ${referralCode}`,
        `Open GRSEI Admin Dashboard to view creators & Live Team Chat.`,
      ].join('\n'),
      html: `<p>New Talent Unbound registration from <strong>${escapeHtml(fullName)}</strong> (${escapeHtml(email)}, Phone: ${escapeHtml(phone || 'Not provided')}). View in /admin.</p>`,
    });

    const verifyCode = String(crypto.randomInt(100000, 999999));
    const verifyHash = crypto.createHash('sha256').update(`${userId}:${verifyCode}`).digest('hex');
    const codeRecords = readJsonSafe<
      Array<{ userId: string; email: string; codeHash: string; expiresAt: number; attempts: number }>
    >(path.resolve(DATA_DIR, 'talent-email-codes.json'), []).filter((r) => r.userId !== userId);
    codeRecords.push({
      userId,
      email,
      codeHash: verifyHash,
      expiresAt: Date.now() + 15 * 60 * 1000,
      attempts: 0,
    });
    writeJsonSafe(path.resolve(DATA_DIR, 'talent-email-codes.json'), codeRecords);

    const welcomeRes = await sendDirectEmail({
      to: [email],
      fromOverride: 'TALENT UNBOUND <noreply@talentunbound.com>',
      replyTo: 'noreply@grseirefugeesports.org',
      subject: `TALENT UNBOUND Verification Code: ${verifyCode}`,
      text: [
        `Hello ${fullName},`,
        '',
        'Welcome to TALENT UNBOUND (powered by GRSEI)!',
        `Your 6-digit email verification code is: ${verifyCode}`,
        'This code expires in 15 minutes.',
        '',
        `Open App: ${GRSEI_WEBSITE_BASE}/talent-unbound`,
        '',
        'Sent by TALENT UNBOUND · noreply@talentunbound.com / noreply@grseirefugeesports.org',
      ].join('\n'),
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #2A163D;border-radius:14px;overflow:hidden;background:#0A0312;color:#FFFFFF;"><div style="background:linear-gradient(120deg,#7C3AED,#EC008C);padding:24px;text-align:center;"><p style="margin:0 0 4px;font-size:11px;color:#FDE68A;text-transform:uppercase;letter-spacing:0.16em;font-weight:bold;">TALENT UNBOUND · OFFICIAL</p><h2 style="margin:0;font-size:22px;color:#fff;">Verify Your Creator Account</h2></div><div style="padding:26px;color:#E9D5FF;font-size:14px;line-height:1.6;"><p>Hello <strong style="color:#fff;">${escapeHtml(fullName)}</strong>,</p><p>Use this 6-digit verification code inside the Talent Unbound app to verify your email address:</p><div style="margin:20px 0;padding:18px;border-radius:12px;background:#1A0D2E;border:1px solid #EC008C;text-align:center;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#FFFFFF;">${verifyCode}</div><p style="font-size:12px;color:#C4B5FD;">This code expires in 15 minutes. If you did not create this account, please ignore this email.</p><p style="font-size:11px;color:#9CA3AF;margin-top:20px;border-top:1px solid #2D1B45;padding-top:12px;">TALENT UNBOUND · noreply@talentunbound.com · noreply@grseirefugeesports.org</p></div></div>`,
    });

    const updatedCreator = enriched.find((c) => c.id === userId) || savedCreator;
    res.status(201).json({
      ok: true,
      creator: updatedCreator,
      autoConfirmed: true,
      emailDelivered: emailRes.emailDelivered,
      welcomeEmailDelivered: welcomeRes.emailDelivered,
    });
  });

  // Register or update creator profile (requires 2 valid social media links; triggers admin email)
  app.post('/api/talent/register', requireCreatorUser, async (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const body = (req.body || {}) as Record<string, unknown>;

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const stageName = typeof body.stageName === 'string' ? body.stageName.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const bio = typeof body.bio === 'string' ? body.bio.trim() : '';
    const socialLink1 = normalizeSocialHttpUrl(body.socialLink1);
    const socialLink2 = normalizeSocialHttpUrl(body.socialLink2);
    const rawReferral =
      typeof body.referredByCode === 'string' ? body.referredByCode.trim().toUpperCase() : '';

    if (!fullName || fullName.length > 120) {
      res.status(400).json({ error: 'Please provide your full name (max 120 characters).' });
      return;
    }
    if (!category || category.length > 80) {
      res.status(400).json({ error: 'Please select your talent category.' });
      return;
    }
    if (!socialLink1 || !socialLink2) {
      res.status(400).json({
        error:
          'Please enter two valid social media links (for example: facebook.com/yourname and tiktok.com/@yourname).',
      });
      return;
    }
    if (socialLink1.toLowerCase() === socialLink2.toLowerCase()) {
      res.status(400).json({
        error: 'Please provide two distinct social media profile links.',
      });
      return;
    }

    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const existingIndex = rawCreators.findIndex((c) => c.id === authUser.id);
    const existingCodes = new Set(rawCreators.map((c) => c.referralCode.toUpperCase()));

    let savedCreator: TalentCreatorRecord;
    let isNewRegistration = false;

    if (existingIndex >= 0) {
      const prev = rawCreators[existingIndex];
      savedCreator = {
        ...prev,
        email: authUser.email,
        fullName,
        stageName: stageName || undefined,
        category,
        bio: bio.slice(0, 600) || undefined,
        socialLink1,
        socialLink2,
      };
      rawCreators[existingIndex] = savedCreator;
    } else {
      isNewRegistration = true;
      const validReferrer = rawCreators.find(
        (c) =>
          c.id !== authUser.id &&
          rawReferral &&
          c.referralCode.toUpperCase() === rawReferral
      );

      savedCreator = {
        id: authUser.id,
        email: authUser.email,
        fullName,
        stageName: stageName || undefined,
        category,
        bio: bio.slice(0, 600) || undefined,
        authProvider: authUser.provider,
        socialLink1,
        socialLink2,
        status: 'pending',
        submittedAt: new Date().toISOString(),
        referralCode: generateReferralCode(fullName, existingCodes),
        referredByCode: validReferrer ? validReferrer.referralCode : undefined,
        referralCount: 0,
        level: 'Starter',
      };
      rawCreators.unshift(savedCreator);
    }

    const enriched = enrichCreatorsWithLevels(rawCreators);
    writeJsonSafe(TALENT_CREATORS_FILE, enriched);

    let emailDelivered = false;
    if (isNewRegistration) {
      const recipients = getNotifyRecipients();
      const emailRes = await sendDirectEmail({
        to: recipients,
        replyTo: authUser.email,
        subject: `[GRSEI Talent Unbound] New Creator Registration: ${fullName} (${category})`,
        text: [
          `New Talent Unbound Creator Registration on www.grseirefugeesports.org`,
          ``,
          `Full Name: ${fullName}`,
          ...(stageName ? [`Stage / Creator Name: ${stageName}`] : []),
          `Email: ${authUser.email}`,
          `Sign-In Method: ${authUser.provider.toUpperCase()}`,
          `Talent Category: ${category}`,
          `Social Media Link 1: ${socialLink1}`,
          `Social Media Link 2: ${socialLink2}`,
          ...(savedCreator.referredByCode
            ? [`Invited By Referral Code: ${savedCreator.referredByCode}`]
            : []),
          `Creator Invite Code: ${savedCreator.referralCode}`,
          `Status: Pending Review (15 minutes to 4 hours)`,
          ``,
          `Open GRSEI Admin Dashboard -> Talent Unbound to approve or reject this creator.`,
        ].join('\n'),
        html: `
          <div style="font-family: Arial, sans-serif; color: #0F172A; max-width: 640px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 10px; overflow: hidden;">
            <div style="background: #0A3161; color: #FFFFFF; padding: 20px 24px;">
              <p style="margin: 0 0 4px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F59E0B; font-weight: 700;">
                GRSEI Talent Unbound · Official Creator Verification
              </p>
              <h2 style="margin: 0; font-size: 20px; font-weight: 600;">New Creator Registration Pending Approval</h2>
            </div>
            <div style="padding: 24px; background: #FFFFFF;">
              <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 14px;">
                <tr><td style="padding: 6px 0; color: #64748B; width: 170px;"><strong>Creator Name:</strong></td><td style="padding: 6px 0;">${escapeHtml(fullName)}${stageName ? ` (${escapeHtml(stageName)})` : ''}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748B;"><strong>Email:</strong></td><td style="padding: 6px 0;">${escapeHtml(authUser.email)}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748B;"><strong>Sign-In Method:</strong></td><td style="padding: 6px 0;">${escapeHtml(authUser.provider.toUpperCase())}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748B;"><strong>Category:</strong></td><td style="padding: 6px 0;">${escapeHtml(category)}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748B;"><strong>Social Link 1:</strong></td><td style="padding: 6px 0;"><a href="${escapeHtml(socialLink1)}">${escapeHtml(socialLink1)}</a></td></tr>
                <tr><td style="padding: 6px 0; color: #64748B;"><strong>Social Link 2:</strong></td><td style="padding: 6px 0;"><a href="${escapeHtml(socialLink2)}">${escapeHtml(socialLink2)}</a></td></tr>
                ${savedCreator.referredByCode ? `<tr><td style="padding: 6px 0; color: #64748B;"><strong>Referred By:</strong></td><td style="padding: 6px 0;">${escapeHtml(savedCreator.referredByCode)}</td></tr>` : ''}
                <tr><td style="padding: 6px 0; color: #64748B;"><strong>Review SLA:</strong></td><td style="padding: 6px 0; color: #D97706; font-weight: 600;">15 minutes – 4 hours</td></tr>
              </table>
              <p style="margin: 0; font-size: 13px; color: #475569;">
                Log in to <strong>/admin</strong> → <strong>Talent Unbound</strong> to review both social media links and verify this creator.
              </p>
            </div>
          </div>
        `,
      });
      emailDelivered = emailRes.emailDelivered;
    }

    const updatedCreator = enriched.find((c) => c.id === authUser.id) || savedCreator;
    res.status(isNewRegistration ? 201 : 200).json({
      ok: true,
      creator: updatedCreator,
      emailDelivered,
    });
  });

  // Upload photo or video file for verified Talent Unbound creators
  app.post(
    '/api/talent/upload',
    requireCreatorUser,
    express.raw({
      type: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/gif',
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/x-m4v',
        'application/octet-stream',
      ],
      limit: '50mb',
    }),
    (req, res) => {
      const authUser = (req as AuthenticatedCreatorRequest).authUser!;
      const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
      const creator = rawCreators.find((c) => c.id === authUser.id);
      if (!creator || creator.status !== 'approved') {
        res.status(403).json({
          error: 'Only verified Talent Unbound creators can upload photos or videos.',
        });
        return;
      }

      const contentType = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const rawFileName = String(req.headers['x-file-name'] || '').toLowerCase();
      const extMap: Record<string, { ext: string; mediaType: 'photo' | 'video' }> = {
        'image/jpeg': { ext: 'jpg', mediaType: 'photo' },
        'image/jpg': { ext: 'jpg', mediaType: 'photo' },
        'image/png': { ext: 'png', mediaType: 'photo' },
        'image/webp': { ext: 'webp', mediaType: 'photo' },
        'image/gif': { ext: 'gif', mediaType: 'photo' },
        'video/mp4': { ext: 'mp4', mediaType: 'video' },
        'video/webm': { ext: 'webm', mediaType: 'video' },
        'video/quicktime': { ext: 'mov', mediaType: 'video' },
        'video/x-m4v': { ext: 'm4v', mediaType: 'video' },
      };

      let spec = extMap[contentType];
      if (!spec && rawFileName) {
        if (rawFileName.endsWith('.jpg') || rawFileName.endsWith('.jpeg')) {
          spec = extMap['image/jpeg'];
        } else if (rawFileName.endsWith('.png')) {
          spec = extMap['image/png'];
        } else if (rawFileName.endsWith('.webp')) {
          spec = extMap['image/webp'];
        } else if (rawFileName.endsWith('.gif')) {
          spec = extMap['image/gif'];
        } else if (rawFileName.endsWith('.mp4') || rawFileName.endsWith('.m4v')) {
          spec = extMap['video/mp4'];
        } else if (rawFileName.endsWith('.webm')) {
          spec = extMap['video/webm'];
        } else if (rawFileName.endsWith('.mov')) {
          spec = extMap['video/quicktime'];
        }
      }

      if (!spec || !Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({
          error: 'Please upload a valid image (JPG, PNG, WEBP) or video (MP4, WEBM, MOV).',
        });
        return;
      }

      if (!fs.existsSync(TALENT_UPLOADS_DIR)) {
        fs.mkdirSync(TALENT_UPLOADS_DIR, { recursive: true });
      }
      const fileName = `${crypto.randomUUID()}.${spec.ext}`;
      const targetPath = path.resolve(TALENT_UPLOADS_DIR, fileName);
      if (!targetPath.startsWith(TALENT_UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }

      fs.writeFileSync(targetPath, req.body);
      res.status(201).json({
        url: `/talent-uploads/${fileName}`,
        mediaType: spec.mediaType,
      });
    }
  );

  // Create a Talent Unbound photo/short-video/youtube post
  app.post('/api/talent/posts', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const creators = enrichCreatorsWithLevels(rawCreators);
    const creator = creators.find((c) => c.id === authUser.id);

    if (creator && creator.status === 'rejected') {
      res.status(403).json({
        error: 'Your creator account is currently suspended. Contact GRSEI via Live Team Chat.',
      });
      return;
    }

    const effectiveCreator = creator || {
      id: authUser.id,
      fullName: authUser.email.split('@')[0] || 'Creator',
      stageName: undefined,
      category: 'Creator',
      level: 'Starter' as TalentLevel,
    };

    const body = (req.body || {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const caption = typeof body.caption === 'string' ? body.caption.trim() : '';
    const mediaTypeRaw = typeof body.mediaType === 'string' ? body.mediaType.trim() : '';
    const mediaUrl = typeof body.mediaUrl === 'string' ? body.mediaUrl.trim() : '';
    const youtubeUrl = typeof body.youtubeUrl === 'string' ? body.youtubeUrl.trim() : '';
    const rawDuration =
      body.durationSeconds !== undefined && body.durationSeconds !== null
        ? Number(body.durationSeconds)
        : undefined;

    if (!title || title.length > 140) {
      res.status(400).json({ error: 'Please provide a post title (max 140 characters).' });
      return;
    }
    if (caption.length > 1000) {
      res.status(400).json({ error: 'Caption must be 1000 characters or fewer.' });
      return;
    }
    if (mediaTypeRaw !== 'photo' && mediaTypeRaw !== 'video' && mediaTypeRaw !== 'youtube') {
      res.status(400).json({ error: 'Invalid media type.' });
      return;
    }
    if (mediaTypeRaw === 'video' && rawDuration !== undefined) {
      if (!Number.isFinite(rawDuration) || rawDuration < 1) {
        res.status(400).json({
          error: 'Please upload a valid video file.',
        });
        return;
      }
    }

    const isLocalTalentUpload = mediaUrl.startsWith('/talent-uploads/');
    if (mediaTypeRaw === 'youtube') {
      if (!isValidHttpUrl(youtubeUrl)) {
        res.status(400).json({ error: 'Please provide a valid YouTube video URL.' });
        return;
      }
    } else if (!isLocalTalentUpload && !isValidHttpUrl(mediaUrl)) {
      res.status(400).json({ error: 'Please upload a photo/video or provide a valid media URL.' });
      return;
    }

    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []);
    const newPost: TalentPostRecord = {
      id: crypto.randomUUID(),
      creatorId: effectiveCreator.id,
      creatorName: effectiveCreator.stageName?.trim() || effectiveCreator.fullName,
      creatorCategory: effectiveCreator.category,
      creatorLevel: effectiveCreator.level,
      title,
      caption,
      mediaType: mediaTypeRaw,
      mediaUrl: mediaTypeRaw === 'youtube' ? youtubeUrl : mediaUrl,
      ...(mediaTypeRaw === 'youtube' ? { youtubeUrl } : {}),
      ...(mediaTypeRaw === 'video' && rawDuration !== undefined
        ? { durationSeconds: Math.round(rawDuration) }
        : {}),
      published: true,
      createdAt: new Date().toISOString(),
    };

    writeJsonSafe(TALENT_POSTS_FILE, [newPost, ...posts]);
    res.status(201).json({ ok: true, post: newPost });
  });

  // Delete own Talent Unbound post
  app.delete('/api/talent/posts/:id', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const id = req.params.id;
    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []);
    const target = posts.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (target.creatorId !== authUser.id) {
      res.status(403).json({ error: 'You can only delete your own posts.' });
      return;
    }
    writeJsonSafe(
      TALENT_POSTS_FILE,
      posts.filter((p) => p.id !== id)
    );
    res.json({ ok: true });
  });

  // Live Team Chat (Creator endpoints)
  app.get('/api/talent/chat', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const messages = readJsonSafe<TalentChatRecord[]>(TALENT_CHAT_FILE, []).filter(
      (m) => m.creatorId === authUser.id
    );
    res.json({ messages });
  });

  const supportEmailCooldown = new Map<string, number>();

  app.post('/api/talent/chat', requireCreatorUser, async (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const text = typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
    if (!text) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }
    const creatorName =
      typeof body.creatorName === 'string' && body.creatorName.trim()
        ? stripHeaderNewlines(body.creatorName).slice(0, 120)
        : authUser.email.split('@')[0] || 'Creator';

    const msg: TalentChatRecord = {
      id: crypto.randomUUID(),
      creatorId: authUser.id,
      creatorName,
      creatorEmail: authUser.email,
      senderRole: 'creator',
      senderName: creatorName,
      message: text,
      readByAdmin: false,
      readByCreator: true,
      createdAt: new Date().toISOString(),
    };
    const existing = readJsonSafe<TalentChatRecord[]>(TALENT_CHAT_FILE, []);
    writeJsonSafe(TALENT_CHAT_FILE, [...existing, msg]);

    // Email notification directly to GRSEI business inbox (cooldown 2 min per creator)
    const lastAlert = supportEmailCooldown.get(authUser.id) || 0;
    if (Date.now() - lastAlert > 2 * 60 * 1000) {
      supportEmailCooldown.set(authUser.id, Date.now());
      const recipients = Array.from(
        new Set([
          ...getNotifyRecipients(),
          'contact@grseirefugeesports.org',
          'info@grseirefugeesports.org',
        ])
      );
      void sendDirectEmail({
        to: recipients,
        fromOverride: 'TALENT UNBOUND <noreply@grseirefugeesports.org>',
        replyTo: authUser.email,
        subject: `[Talent Unbound Support Chat] Message from ${creatorName}`,
        text: [
          `New Live Support Chat message inside Talent Unbound app:`,
          `Creator: ${creatorName} (${authUser.email})`,
          `Message: ${text}`,
          '',
          `Reply directly inside GRSEI Admin Portal → Talent Unbound Chat.`,
        ].join('\n'),
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;"><div style="background:#36213E;color:#fff;padding:18px;"><h3 style="margin:0;">New Support Chat Message</h3></div><div style="padding:20px;font-size:14px;color:#1E293B;line-height:1.6;"><p><strong>From:</strong> ${escapeHtml(creatorName)} (${escapeHtml(authUser.email)})</p><p style="padding:12px;background:#F6F4F8;border-radius:8px;">${escapeHtml(text)}</p><p style="font-size:12px;color:#64748B;">Reply directly in <strong>/admin</strong> or respond to this email.</p></div></div>`,
      }).catch(() => undefined);
    }

    res.status(201).json({ ok: true, message: msg });
  });

  // Live Team Chat + Silent Peer-to-Peer Anti-Spam Monitor (Admin endpoint)
  app.get('/api/admin/chat', requireAdmin, (_req, res) => {
    const all = readJsonSafe<TalentChatRecord[]>(TALENT_CHAT_FILE, []);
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
        messages: TalentChatRecord[];
      }
    >();
    for (const m of all) {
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
        if (m.senderRole === 'creator' && !m.readByAdmin) existing.unreadCount += 1;
      }
    }
    const threads = Array.from(byCreator.values()).sort((a, b) =>
      b.lastAt.localeCompare(a.lastAt)
    );

    const store = readSocialStore();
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
        messages: TalentPeerMessageRecord[];
      }
    >();
    for (const pm of store.peerMessages) {
      const [idA, idB] = [pm.senderId, pm.recipientId].sort();
      const nameForId = (id: string) =>
        pm.senderId === id ? pm.senderName : pm.recipientName;
      const flagged = Boolean(pm.flagged) || isServerSpamMessage(pm.message);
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
          flaggedCount: flagged ? 1 : 0,
          messages: [{ ...pm, flagged }],
        });
      } else {
        existing.messages.push({ ...pm, flagged });
        existing.lastMessage = pm.message;
        existing.lastAt = pm.createdAt;
        if (flagged) existing.flaggedCount += 1;
      }
    }
    const peerThreads = Array.from(byPeer.values()).sort((a, b) =>
      b.lastAt.localeCompare(a.lastAt)
    );

    res.json({ threads, peerThreads });
  });

  app.post('/api/admin/chat', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const creatorId = typeof body.creatorId === 'string' ? body.creatorId.trim() : '';
    const creatorName =
      typeof body.creatorName === 'string' && body.creatorName.trim()
        ? stripHeaderNewlines(body.creatorName).slice(0, 120)
        : 'Creator';
    const creatorEmail =
      typeof body.creatorEmail === 'string'
        ? stripHeaderNewlines(body.creatorEmail).toLowerCase()
        : '';
    const text = typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
    if (!creatorId || !text) {
      res.status(400).json({ error: 'Creator ID and message are required.' });
      return;
    }
    const existing = readJsonSafe<TalentChatRecord[]>(TALENT_CHAT_FILE, []).map((m) =>
      m.creatorId === creatorId ? { ...m, readByAdmin: true } : m
    );
    const reply: TalentChatRecord = {
      id: crypto.randomUUID(),
      creatorId,
      creatorName,
      creatorEmail,
      senderRole: 'admin',
      senderName: 'GRSEI Team',
      message: text,
      readByAdmin: true,
      readByCreator: false,
      createdAt: new Date().toISOString(),
    };
    writeJsonSafe(TALENT_CHAT_FILE, [...existing, reply]);
    res.status(201).json({ ok: true, message: reply });
  });

  // Public Talent Unbound Creators Directory (strictly omits email & phone)
  app.get('/api/talent/creators', async (req, res) => {
    const viewerId = await resolveOptionalCreatorId(req);
    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const creators = enrichCreatorsWithLevels(rawCreators).filter(
      (c) => c.status !== 'rejected'
    );
    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []).filter(
      (p) => p.published
    );
    const social = buildServerSocialSummary(readSocialStore(), viewerId);
    const postCounts = new Map<string, number>();
    for (const p of posts) {
      postCounts.set(p.creatorId, (postCounts.get(p.creatorId) || 0) + 1);
    }
    res.json({
      creators: creators.map((c) => {
        const followerIds = social.followersMap[c.id] || [];
        const followingIds = social.followingMap[c.id] || [];
        return {
          id: c.id,
          fullName: c.fullName,
          stageName: c.stageName || undefined,
          category: c.category,
          bio: c.bio || undefined,
          avatarUrl: c.avatarUrl || undefined,
          coverUrl: c.coverUrl || undefined,
          level: c.level,
          followersCount: followerIds.length,
          followingCount: followingIds.length,
          postsCount: postCounts.get(c.id) || 0,
          isFollowing: Boolean(viewerId && followerIds.includes(viewerId)),
          joinedAt: c.submittedAt,
        };
      }),
    });
  });

  // Update Own Creator Profile (Avatar, Cover, Bio, Stage Name, Category)
  app.post('/api/talent/profile', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const body = (req.body || {}) as Record<string, unknown>;
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const idx = creators.findIndex((c) => c.id === authUser.id);
    const prev = idx >= 0 ? creators[idx] : undefined;

    const fullName =
      typeof body.fullName === 'string' && body.fullName.trim()
        ? stripHeaderNewlines(body.fullName).slice(0, 120)
        : prev?.fullName || authUser.email.split('@')[0] || 'Creator';
    const stageName =
      body.stageName !== undefined
        ? typeof body.stageName === 'string'
          ? stripHeaderNewlines(body.stageName).slice(0, 120)
          : ''
        : prev?.stageName || '';
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? stripHeaderNewlines(body.category).slice(0, 80)
        : prev?.category || 'Creator';
    const bio =
      body.bio !== undefined
        ? typeof body.bio === 'string'
          ? body.bio.trim().slice(0, 400)
          : ''
        : prev?.bio || '';
    const avatarUrl =
      body.avatarUrl !== undefined
        ? sanitizeServerProfileImg(body.avatarUrl)
        : prev?.avatarUrl || '';
    const coverUrl =
      body.coverUrl !== undefined
        ? sanitizeServerProfileImg(body.coverUrl)
        : prev?.coverUrl || '';

    if (idx >= 0) {
      creators[idx] = {
        ...creators[idx],
        fullName,
        stageName: stageName || undefined,
        category,
        bio: bio || undefined,
        avatarUrl: avatarUrl || undefined,
        coverUrl: coverUrl || undefined,
      };
      writeJsonSafe(TALENT_CREATORS_FILE, creators);
    } else {
      creators.unshift({
        id: authUser.id,
        email: authUser.email,
        fullName,
        stageName: stageName || undefined,
        category,
        bio: bio || undefined,
        avatarUrl: avatarUrl || undefined,
        coverUrl: coverUrl || undefined,
        authProvider: authUser.provider || 'email',
        status: 'approved',
        submittedAt: new Date().toISOString(),
        referralCode: crypto.randomBytes(3).toString('hex').toUpperCase(),
        referralCount: 0,
        level: 'Starter',
      });
      writeJsonSafe(TALENT_CREATORS_FILE, creators);
    }

    res.json({
      ok: true,
      profile: { fullName, stageName, category, bio, avatarUrl, coverUrl },
    });
  });

  // Social Summary
  app.get('/api/talent/social', async (req, res) => {
    const viewerId = await resolveOptionalCreatorId(req);
    res.json(buildServerSocialSummary(readSocialStore(), viewerId));
  });

  // Follow / Unfollow toggle (idempotent set, blocks suspended accounts)
  app.post('/api/talent/follow', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Your account is restricted from social actions.' });
      return;
    }
    const targetCreatorId =
      typeof req.body?.targetCreatorId === 'string'
        ? req.body.targetCreatorId.trim().slice(0, 120)
        : '';
    if (!targetCreatorId || targetCreatorId === authUser.id) {
      res.status(400).json({ error: 'Invalid target creator.' });
      return;
    }
    const store = readSocialStore();
    const list = new Set(store.follows[authUser.id] || []);
    let following = false;
    if (list.has(targetCreatorId)) {
      list.delete(targetCreatorId);
      following = false;
    } else {
      list.add(targetCreatorId);
      following = true;
    }
    store.follows[authUser.id] = Array.from(list);
    writeJsonSafe(TALENT_SOCIAL_FILE, store);
    const summary = buildServerSocialSummary(store, authUser.id);
    res.json({
      ok: true,
      following,
      followersCount: (summary.followersMap[targetCreatorId] || []).length,
    });
  });

  // Validated View counter (blocks non-existent posts, self-views, and rapid replay inflation)
  app.post('/api/talent/posts/:id/view', async (req, res) => {
    const postId = String(req.params.id || '').trim().slice(0, 120);
    const postCheck = isPublishedPost(postId);
    if (!postCheck.exists) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const viewerId = await resolveOptionalCreatorId(req);
    const store = readSocialStore();
    const currentCount = toNonNegativeInt(store.views[postId]);
    // Do not allow creators to inflate their own view count
    if (viewerId && postCheck.creatorId && viewerId === postCheck.creatorId) {
      res.json({ ok: true, counted: false, viewsCount: currentCount });
      return;
    }
    const dedupeKey = `view:${postId}:${hashViewerKey(req, viewerId)}`;
    const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
    if (!shouldCountDeduplicatedEvent(viewDedupeMap, dedupeKey, SIX_HOURS_MS)) {
      res.json({ ok: true, counted: false, viewsCount: currentCount });
      return;
    }
    const nextCount = currentCount + 1;
    store.views[postId] = nextCount;
    writeJsonSafe(TALENT_SOCIAL_FILE, store);
    res.json({ ok: true, counted: true, viewsCount: nextCount });
  });

  // Like / Save toggle (post-validated, unique per user, non-negative)
  app.post('/api/talent/posts/:id/like', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Your account is restricted from social actions.' });
      return;
    }
    const postId = String(req.params.id || '').trim().slice(0, 120);
    if (!isPublishedPost(postId).exists) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const store = readSocialStore();
    const set = new Set(store.likes[postId] || []);
    let liked = false;
    if (set.has(authUser.id)) {
      set.delete(authUser.id);
    } else {
      set.add(authUser.id);
      liked = true;
    }
    store.likes[postId] = Array.from(set);
    writeJsonSafe(TALENT_SOCIAL_FILE, store);
    res.json({ ok: true, liked, likesCount: Math.max(0, set.size) });
  });

  app.post('/api/talent/posts/:id/save', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Your account is restricted from social actions.' });
      return;
    }
    const postId = String(req.params.id || '').trim().slice(0, 120);
    if (!isPublishedPost(postId).exists) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const store = readSocialStore();
    const set = new Set(store.saves[postId] || []);
    let saved = false;
    if (set.has(authUser.id)) {
      set.delete(authUser.id);
    } else {
      set.add(authUser.id);
      saved = true;
    }
    store.saves[postId] = Array.from(set);
    writeJsonSafe(TALENT_SOCIAL_FILE, store);
    res.json({ ok: true, saved, savesCount: Math.max(0, set.size) });
  });

  // Comments
  app.get('/api/talent/posts/:id/comments', (req, res) => {
    const postId = String(req.params.id || '').slice(0, 120);
    const store = readSocialStore();
    const creators = new Map(
      readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []).map((c) => [c.id, c])
    );
    const comments = store.comments
      .filter((c) => c.postId === postId)
      .map((c) => {
        const owner = creators.get(c.creatorId);
        return {
          ...c,
          creatorName: owner?.stageName || owner?.fullName || c.creatorName,
          creatorAvatarUrl: owner?.avatarUrl || c.creatorAvatarUrl,
        };
      });
    res.json({ comments });
  });

  app.post('/api/talent/posts/:id/comments', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Your account is restricted from commenting.' });
      return;
    }
    if (isActionRateLimited(`comment:${authUser.id}`, 15, 60_000)) {
      res.status(429).json({ error: 'Please wait a moment before posting more comments.' });
      return;
    }
    const postId = String(req.params.id || '').trim().slice(0, 120);
    if (!isPublishedPost(postId).exists) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 600) : '';
    if (!text) {
      res.status(400).json({ error: 'Please write a comment.' });
      return;
    }
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const owner = creators.find((c) => c.id === authUser.id);
    const creatorName =
      typeof req.body?.creatorName === 'string' && req.body.creatorName.trim()
        ? stripHeaderNewlines(req.body.creatorName).slice(0, 120)
        : owner?.stageName || owner?.fullName || authUser.email.split('@')[0] || 'Creator';
    const comment: TalentCommentRecord = {
      id: crypto.randomUUID(),
      postId,
      creatorId: authUser.id,
      creatorName,
      creatorAvatarUrl: owner?.avatarUrl || undefined,
      text,
      createdAt: new Date().toISOString(),
    };
    const store = readSocialStore();
    store.comments.push(comment);
    writeJsonSafe(TALENT_SOCIAL_FILE, store);
    res.status(201).json({ ok: true, comment });
  });

  app.delete('/api/talent/comments/:commentId', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const commentId = String(req.params.commentId || '');
    const store = readSocialStore();
    const target = store.comments.find((c) => c.id === commentId);
    if (!target) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    if (
      target.creatorId !== authUser.id &&
      authUser.email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL
    ) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    store.comments = store.comments.filter((c) => c.id !== commentId);
    writeJsonSafe(TALENT_SOCIAL_FILE, store);
    res.json({ ok: true });
  });

  // Creator-to-Creator Peer Direct Messages (silently flagged for admin spam review)
  app.get('/api/talent/dm', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const store = readSocialStore();
    const creators = new Map(
      readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []).map((c) => [c.id, c])
    );
    const mine = store.peerMessages.filter(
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
        messages: Array<Omit<TalentPeerMessageRecord, 'flagged'>>;
      }
    >();
    for (const pm of mine) {
      const otherId = pm.senderId === authUser.id ? pm.recipientId : pm.senderId;
      const other = creators.get(otherId);
      const otherFallback = pm.senderId === authUser.id ? pm.recipientName : pm.senderName;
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
          otherName: other?.stageName || other?.fullName || otherFallback,
          otherAvatarUrl: other?.avatarUrl || undefined,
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
    res.json({ threads });
  });

  app.post('/api/talent/dm', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Your account is restricted from sending messages.' });
      return;
    }
    if (isActionRateLimited(`dm:${authUser.id}`, 30, 60_000)) {
      res.status(429).json({ error: 'Sending messages too quickly. Please pause briefly.' });
      return;
    }
    const recipientId =
      typeof req.body?.recipientId === 'string'
        ? req.body.recipientId.trim().slice(0, 120)
        : '';
    const recipientName =
      typeof req.body?.recipientName === 'string' && req.body.recipientName.trim()
        ? stripHeaderNewlines(req.body.recipientName).slice(0, 120)
        : 'Creator';
    const senderName =
      typeof req.body?.senderName === 'string' && req.body.senderName.trim()
        ? stripHeaderNewlines(req.body.senderName).slice(0, 120)
        : authUser.email.split('@')[0] || 'Creator';
    const text =
      typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1200) : '';
    if (!recipientId || recipientId === authUser.id || !text) {
      res.status(400).json({ error: 'Please select a member and write a message.' });
      return;
    }
    const threadKey = [authUser.id, recipientId].sort().join('::');
    const msg: TalentPeerMessageRecord = {
      id: crypto.randomUUID(),
      threadKey,
      senderId: authUser.id,
      senderName,
      recipientId,
      recipientName,
      message: text,
      flagged: isServerSpamMessage(text),
      createdAt: new Date().toISOString(),
    };
    const store = readSocialStore();
    store.peerMessages.push(msg);
    writeJsonSafe(TALENT_SOCIAL_FILE, store);
    const { flagged: _omitFlag, ...publicMsg } = msg;
    void _omitFlag;
    res.status(201).json({ ok: true, message: publicMsg });
  });


  // ---------------------------------------------------------------------------
  // TALENT UNBOUND ECOSYSTEM: Monetization, Verification, Sounds, LIVE & Coins
  // ---------------------------------------------------------------------------
  const TALENT_ECO_FILE = path.resolve(DATA_DIR, 'talent-ecosystem.json');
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

  interface EcoStore {
    verifiedIds: string[];
    monetizedIds: string[];
    coinBalances: Record<string, number>;
    earnedDiamonds: Record<string, number>;
    verificationRequests: Array<{
      id: string;
      creatorId: string;
      creatorName: string;
      creatorEmail: string;
      reason: string;
      socialProofUrl?: string;
      status: 'pending' | 'approved' | 'rejected';
      createdAt: string;
    }>;
    monetizationRequests: Array<{
      id: string;
      creatorId: string;
      creatorName: string;
      creatorEmail: string;
      payoutMethod: string;
      payoutDetails: string;
      followersCount: number;
      totalViews: number;
      totalLikes: number;
      status: 'pending' | 'approved' | 'rejected';
      createdAt: string;
    }>;
    coinRequests: Array<{
      id: string;
      creatorId: string;
      creatorName: string;
      creatorEmail: string;
      packageId: string;
      coins: number;
      priceUsd: number;
      reference: string;
      status: 'pending' | 'approved' | 'rejected';
      createdAt: string;
    }>;
    sounds: Array<{
      id: string;
      title: string;
      artistName: string;
      creatorId: string;
      genre: string;
      audioUrl?: string;
      durationSeconds: number;
      workWithArtists: boolean;
      usesCount: number;
      createdAt: string;
    }>;
    liveRooms: Array<{
      id: string;
      hostId: string;
      hostName: string;
      hostAvatarUrl?: string;
      title: string;
      category: string;
      goalLabel?: string;
      status: 'live' | 'ended';
      viewersCount: number;
      giftsReceivedCoins: number;
      startedAt: string;
      endedAt?: string;
    }>;
    liveEvents: Array<{
      id: string;
      roomId: string;
      type: 'chat' | 'gift';
      senderId: string;
      senderName: string;
      message: string;
      giftId?: string;
      giftName?: string;
      giftCoins?: number;
      createdAt: string;
    }>;
  }

  function readEcoStore(): EcoStore {
    const empty: EcoStore = {
      verifiedIds: [],
      monetizedIds: [],
      coinBalances: {},
      earnedDiamonds: {},
      verificationRequests: [],
      monetizationRequests: [],
      coinRequests: [],
      sounds: [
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
      ],
      liveRooms: [],
      liveEvents: [],
    };
    const raw = readJsonSafe<Partial<EcoStore>>(TALENT_ECO_FILE, empty);
    return {
      verifiedIds: Array.isArray(raw.verifiedIds) ? raw.verifiedIds : [],
      monetizedIds: Array.isArray(raw.monetizedIds) ? raw.monetizedIds : [],
      coinBalances: raw.coinBalances && typeof raw.coinBalances === 'object' ? raw.coinBalances : {},
      earnedDiamonds: raw.earnedDiamonds && typeof raw.earnedDiamonds === 'object' ? raw.earnedDiamonds : {},
      verificationRequests: Array.isArray(raw.verificationRequests) ? raw.verificationRequests : [],
      monetizationRequests: Array.isArray(raw.monetizationRequests) ? raw.monetizationRequests : [],
      coinRequests: Array.isArray(raw.coinRequests) ? raw.coinRequests : [],
      sounds: Array.isArray(raw.sounds) && raw.sounds.length > 0 ? raw.sounds : empty.sounds,
      liveRooms: Array.isArray(raw.liveRooms) ? raw.liveRooms : [],
      liveEvents: Array.isArray(raw.liveEvents) ? raw.liveEvents : [],
    };
  }

  function computeCreatorEcoMetrics(creatorId: string) {
    const social = buildServerSocialSummary(readSocialStore(), creatorId);
    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []).filter(
      (p) => p.published && p.creatorId === creatorId
    );
    const followersCount = (social.followersMap[creatorId] || []).length;
    let totalViews = 0;
    let totalLikes = 0;
    for (const p of posts) {
      const st = social.postStats[p.id];
      totalViews += st?.viewsCount || 0;
      totalLikes += st?.likesCount || 0;
    }
    return {
      followersCount,
      totalViews,
      totalLikes,
      postsCount: posts.length,
      eligibleForMonetization:
        followersCount >= ECO_THRESHOLDS.followers &&
        totalViews >= ECO_THRESHOLDS.views &&
        totalLikes >= ECO_THRESHOLDS.likes,
    };
  }

  // Strictly private Studio endpoint: returns public verified IDs only when signed out;
  // private analytics, coins, diamonds, and requests ONLY for the authenticated owner.
  app.get('/api/talent/studio', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const viewerId = await resolveOptionalCreatorId(req);
    const requestedOwner = typeof req.query.creatorId === 'string' ? req.query.creatorId.trim() : '';
    if (requestedOwner && !canAccessPrivateStudio(viewerId, requestedOwner)) {
      res.status(403).json({ error: 'Access denied. Creator Studio is strictly private.' });
      return;
    }
    const eco = readEcoStore();
    if (!viewerId) {
      res.json({
        followersCount: 0,
        totalViews: 0,
        totalLikes: 0,
        postsCount: 0,
        eligibleForMonetization: false,
        thresholds: ECO_THRESHOLDS,
        verifiedBadge: false,
        verificationStatus: 'none',
        monetizationStatus: 'none',
        coinBalance: 0,
        earnedDiamonds: 0,
        verifiedCreatorIds: eco.verifiedIds,
        monetizedCreatorIds: eco.monetizedIds,
        recentRequests: [],
      });
      return;
    }
    const metrics = computeCreatorEcoMetrics(viewerId);
    const latestVer = eco.verificationRequests.find((r) => r.creatorId === viewerId);
    const latestMon = eco.monetizationRequests.find((r) => r.creatorId === viewerId);
    const recentRequests = [
      ...eco.verificationRequests
        .filter((r) => r.creatorId === viewerId)
        .map((r) => ({
          id: r.id,
          kind: 'verification' as const,
          status: r.status,
          detail: 'Blue Tick Verification',
          createdAt: r.createdAt,
        })),
      ...eco.monetizationRequests
        .filter((r) => r.creatorId === viewerId)
        .map((r) => ({
          id: r.id,
          kind: 'monetization' as const,
          status: r.status,
          detail: `Partner Program (${r.payoutMethod})`,
          createdAt: r.createdAt,
        })),
      ...eco.coinRequests
        .filter((r) => r.creatorId === viewerId)
        .map((r) => ({
          id: r.id,
          kind: 'coins' as const,
          status: r.status,
          detail: `${r.coins} Coins ($${r.priceUsd})`,
          createdAt: r.createdAt,
        })),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      ...metrics,
      thresholds: ECO_THRESHOLDS,
      verifiedBadge: eco.verifiedIds.includes(viewerId),
      verificationStatus: eco.verifiedIds.includes(viewerId)
        ? 'approved'
        : latestVer?.status || 'none',
      monetizationStatus: eco.monetizedIds.includes(viewerId)
        ? 'approved'
        : latestMon?.status || 'none',
      coinBalance: Math.max(0, Number(eco.coinBalances[viewerId] || 0)),
      earnedDiamonds: Math.max(0, Number(eco.earnedDiamonds[viewerId] || 0)),
      platformFeeRate: TALENT_UNBOUND_PLATFORM_FEE_RATE,
      verifiedCreatorIds: eco.verifiedIds,
      monetizedCreatorIds: eco.monetizedIds,
      recentRequests: recentRequests.slice(0, 15),
    });
  });

  // Server-authoritative withdrawal fee preview (discloses approved 15% platform service fee)
  app.get('/api/talent/withdrawal/preview', requireCreatorUser, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const grossUsd = Number(req.query.amountUsd);
    try {
      const breakdown = calculateWithdrawalBreakdown(grossUsd);
      res.json({ ok: true, breakdown });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Invalid amount.' });
    }
  });

  app.post('/api/talent/verification/apply', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const reason =
      typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 500) : '';
    const socialProofUrl =
      typeof req.body?.socialProofUrl === 'string'
        ? req.body.socialProofUrl.trim().slice(0, 400)
        : '';
    if (!reason) {
      res.status(400).json({ error: 'Please explain why you are requesting verification.' });
      return;
    }
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const owner = creators.find((c) => c.id === authUser.id);
    const eco = readEcoStore();
    if (eco.verifiedIds.includes(authUser.id)) {
      res.json({ ok: true, status: 'approved' });
      return;
    }
    eco.verificationRequests.unshift({
      id: crypto.randomUUID(),
      creatorId: authUser.id,
      creatorName: owner?.stageName || owner?.fullName || authUser.email.split('@')[0] || 'Creator',
      creatorEmail: authUser.email,
      reason,
      ...(socialProofUrl && isValidHttpUrl(socialProofUrl) ? { socialProofUrl } : {}),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    writeJsonSafe(TALENT_ECO_FILE, eco);
    res.status(201).json({ ok: true, status: 'pending' });
  });

  app.post('/api/talent/monetization/apply', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Suspended accounts cannot apply for monetization.' });
      return;
    }
    const metrics = computeCreatorEcoMetrics(authUser.id);
    if (!metrics.eligibleForMonetization) {
      res.status(400).json({
        error:
          'You need 1,000 followers, 50,000 total views, and 1,000 total likes to unlock Partner Program monetization.',
      });
      return;
    }
    const payoutMethod =
      typeof req.body?.payoutMethod === 'string' ? req.body.payoutMethod.trim().slice(0, 80) : '';
    const payoutDetails =
      typeof req.body?.payoutDetails === 'string' ? req.body.payoutDetails.trim().slice(0, 240) : '';
    if (!payoutMethod || !payoutDetails) {
      res.status(400).json({ error: 'Provide your payout method and details.' });
      return;
    }
    const eco = readEcoStore();
    if (eco.monetizedIds.includes(authUser.id)) {
      res.json({ ok: true, status: 'approved' });
      return;
    }
    if (eco.monetizationRequests.some((r) => r.creatorId === authUser.id && r.status === 'pending')) {
      res.status(409).json({ error: 'You already have a pending monetization application.' });
      return;
    }
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const owner = creators.find((c) => c.id === authUser.id);
    eco.monetizationRequests.unshift({
      id: crypto.randomUUID(),
      creatorId: authUser.id,
      creatorName: owner?.stageName || owner?.fullName || authUser.email.split('@')[0] || 'Creator',
      creatorEmail: authUser.email,
      payoutMethod,
      payoutDetails,
      followersCount: metrics.followersCount,
      totalViews: metrics.totalViews,
      totalLikes: metrics.totalLikes,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    writeJsonSafe(TALENT_ECO_FILE, eco);
    res.status(201).json({ ok: true, status: 'pending' });
  });

  app.post('/api/talent/coins/request', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Suspended accounts cannot submit deposit requests.' });
      return;
    }
    if (isActionRateLimited(`coins:${authUser.id}`, 8, 60_000)) {
      res.status(429).json({ error: 'Too many deposit requests. Please wait a minute.' });
      return;
    }
    const packageId = typeof req.body?.packageId === 'string' ? req.body.packageId.trim() : '';
    const reference = normalizePaymentReference(req.body?.reference);
    const pkg = ECO_COIN_PACKAGES[packageId];
    if (!pkg || !reference || reference.length < 4) {
      res.status(400).json({ error: 'Choose a valid coin package and enter a valid payment reference.' });
      return;
    }
    const eco = readEcoStore();
    // Prevent duplicate payment references across pending or approved requests
    const duplicateRef = eco.coinRequests.find(
      (r) =>
        normalizePaymentReference(r.reference) === reference &&
        (r.status === 'pending' || r.status === 'approved')
    );
    if (duplicateRef) {
      res.status(409).json({ error: 'This payment reference has already been submitted.' });
      return;
    }
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const owner = creators.find((c) => c.id === authUser.id);
    // Honest pending-payment record — NEVER credits wallet before independent verification
    const reqId = crypto.randomUUID();
    eco.coinRequests.unshift({
      id: reqId,
      creatorId: authUser.id,
      creatorName: owner?.stageName || owner?.fullName || authUser.email.split('@')[0] || 'Creator',
      creatorEmail: authUser.email,
      packageId,
      coins: pkg.coins,
      priceUsd: pkg.priceUsd,
      reference,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    writeJsonSafe(TALENT_ECO_FILE, eco);
    appendLedgerEntry({
      idempotencyKey: `coin-req:${reference}`,
      type: 'coin_credit',
      userId: authUser.id,
      amount: pkg.coins,
      currency: 'COINS',
      status: 'pending',
      reference,
      actorId: authUser.id,
      meta: { packageId, priceUsd: pkg.priceUsd, requestId: reqId },
    });
    res.status(201).json({
      ok: true,
      status: 'pending',
      note: 'Pending independent payment verification before coins are credited.',
    });
  });

  app.get('/api/talent/sounds', (_req, res) => {
    const eco = readEcoStore();
    res.json({ sounds: eco.sounds });
  });

  app.post('/api/talent/sounds', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const artistName =
      typeof req.body?.artistName === 'string' ? req.body.artistName.trim().slice(0, 100) : '';
    const genre =
      typeof req.body?.genre === 'string' && req.body.genre.trim()
        ? req.body.genre.trim().slice(0, 60)
        : 'Afrobeat';
    const rawAudioUrl =
      typeof req.body?.audioUrl === 'string' ? req.body.audioUrl.trim() : '';
    const durationSeconds = Math.max(
      5,
      Math.min(180, Math.round(Number(req.body?.durationSeconds || 30)))
    );
    const workWithArtists = Boolean(req.body?.workWithArtists ?? true);
    if (!title || !artistName) {
      res.status(400).json({ error: 'Sound title and artist name are required.' });
      return;
    }
    const safeAudio =
      rawAudioUrl && (rawAudioUrl.startsWith('/talent-uploads/') || isValidHttpUrl(rawAudioUrl))
        ? rawAudioUrl
        : undefined;
    const eco = readEcoStore();
    const sound = {
      id: crypto.randomUUID(),
      title,
      artistName,
      creatorId: authUser.id,
      genre,
      ...(safeAudio ? { audioUrl: safeAudio } : {}),
      durationSeconds,
      workWithArtists,
      usesCount: 0,
      createdAt: new Date().toISOString(),
    };
    eco.sounds.unshift(sound);
    writeJsonSafe(TALENT_ECO_FILE, eco);
    res.status(201).json({ ok: true, sound });
  });

  app.post('/api/talent/sounds/:id/use', async (req, res) => {
    const soundId = String(req.params.id || '').trim();
    const viewerId = await resolveOptionalCreatorId(req);
    const eco = readEcoStore();
    const found = eco.sounds.find((s) => s.id === soundId);
    if (!found) {
      res.status(404).json({ error: 'Sound not found.' });
      return;
    }
    const dedupeKey = `sound:${soundId}:${hashViewerKey(req, viewerId)}`;
    if (shouldCountDeduplicatedEvent(soundUseDedupeMap, dedupeKey, 10 * 60 * 1000)) {
      found.usesCount = toNonNegativeInt(found.usesCount) + 1;
      writeJsonSafe(TALENT_ECO_FILE, eco);
    }
    res.json({ ok: true, usesCount: toNonNegativeInt(found.usesCount) });
  });

  app.get('/api/talent/live', (_req, res) => {
    const eco = readEcoStore();
    const rooms = eco.liveRooms
      .filter((r) => r.status === 'live')
      .map((r) => ({
        ...r,
        hostVerified: eco.verifiedIds.includes(r.hostId),
      }));
    res.json({ rooms });
  });

  app.post('/api/talent/live', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const category =
      typeof req.body?.category === 'string' && req.body.category.trim()
        ? req.body.category.trim().slice(0, 60)
        : 'Live Talent';
    const goalLabel =
      typeof req.body?.goalLabel === 'string' ? req.body.goalLabel.trim().slice(0, 100) : '';
    if (!title) {
      res.status(400).json({ error: 'Enter a title for your LIVE session.' });
      return;
    }
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const owner = creators.find((c) => c.id === authUser.id);
    const eco = readEcoStore();
    const room = {
      id: crypto.randomUUID(),
      hostId: authUser.id,
      hostName: owner?.stageName || owner?.fullName || authUser.email.split('@')[0] || 'Creator',
      hostAvatarUrl: owner?.avatarUrl || undefined,
      title,
      category,
      ...(goalLabel ? { goalLabel } : {}),
      status: 'live' as const,
      viewersCount: 1,
      giftsReceivedCoins: 0,
      startedAt: new Date().toISOString(),
    };
    eco.liveRooms.unshift(room);
    writeJsonSafe(TALENT_ECO_FILE, eco);
    res.status(201).json({
      ok: true,
      room: { ...room, hostVerified: eco.verifiedIds.includes(authUser.id) },
    });
  });

  app.post('/api/talent/live/:id/end', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const roomId = String(req.params.id || '');
    const eco = readEcoStore();
    const room = eco.liveRooms.find((r) => r.id === roomId);
    if (!room) {
      res.status(404).json({ error: 'Live room not found.' });
      return;
    }
    if (
      room.hostId !== authUser.id &&
      authUser.email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL
    ) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    room.status = 'ended';
    room.endedAt = new Date().toISOString();
    writeJsonSafe(TALENT_ECO_FILE, eco);
    res.json({ ok: true });
  });

  app.get('/api/talent/live/:id/events', (req, res) => {
    const roomId = String(req.params.id || '');
    const eco = readEcoStore();
    const room = eco.liveRooms.find((r) => r.id === roomId);
    const events = eco.liveEvents.filter((e) => e.roomId === roomId).slice(-80);
    res.json({ room: room || null, events });
  });

  app.post('/api/talent/live/:id/chat', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Your account is restricted from live chat.' });
      return;
    }
    if (isActionRateLimited(`livechat:${authUser.id}`, 20, 60_000)) {
      res.status(429).json({ error: 'Slow down — sending live chat messages too quickly.' });
      return;
    }
    const roomId = String(req.params.id || '');
    const text = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 300) : '';
    if (!text) {
      res.status(400).json({ error: 'Enter a message.' });
      return;
    }
    const eco = readEcoStore();
    const room = eco.liveRooms.find((r) => r.id === roomId && r.status === 'live');
    if (!room) {
      res.status(404).json({ error: 'Live session has ended or does not exist.' });
      return;
    }
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const owner = creators.find((c) => c.id === authUser.id);
    const event = {
      id: crypto.randomUUID(),
      roomId,
      type: 'chat' as const,
      senderId: authUser.id,
      senderName: owner?.stageName || owner?.fullName || authUser.email.split('@')[0] || 'Viewer',
      message: text,
      createdAt: new Date().toISOString(),
    };
    eco.liveEvents.push(event);
    writeJsonSafe(TALENT_ECO_FILE, eco);
    res.status(201).json({ ok: true, event });
  });

  app.post('/api/talent/live/:id/gift', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    if (isCreatorSuspendedById(authUser.id)) {
      res.status(403).json({ error: 'Your account is restricted from sending gifts.' });
      return;
    }
    if (isActionRateLimited(`gift:${authUser.id}`, 12, 60_000)) {
      res.status(429).json({ error: 'Please wait briefly before sending another gift.' });
      return;
    }
    const roomId = String(req.params.id || '');
    const giftId = typeof req.body?.giftId === 'string' ? req.body.giftId.trim() : '';
    const gift = ECO_GIFTS[giftId];
    if (!gift) {
      res.status(400).json({ error: 'Invalid gift.' });
      return;
    }
    const eco = readEcoStore();
    const room = eco.liveRooms.find((r) => r.id === roomId && r.status === 'live');
    if (!room) {
      res.status(404).json({ error: 'Live session has ended.' });
      return;
    }
    // Block self-gifting to prevent converting coin balances into artificial creator earnings
    if (room.hostId === authUser.id) {
      res.status(400).json({ error: 'You cannot send gifts to your own LIVE stream.' });
      return;
    }
    const bal = toNonNegativeInt(eco.coinBalances[authUser.id]);
    if (bal < gift.coins) {
      res.status(400).json({ error: `Not enough coins. ${gift.name} requires ${gift.coins} coins.` });
      return;
    }
    const txId = crypto.randomUUID();
    eco.coinBalances[authUser.id] = bal - gift.coins;
    eco.earnedDiamonds[room.hostId] = toNonNegativeInt(eco.earnedDiamonds[room.hostId]) + gift.coins;
    room.giftsReceivedCoins = toNonNegativeInt(room.giftsReceivedCoins) + gift.coins;
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const owner = creators.find((c) => c.id === authUser.id);
    const event = {
      id: txId,
      roomId,
      type: 'gift' as const,
      senderId: authUser.id,
      senderName: owner?.stageName || owner?.fullName || authUser.email.split('@')[0] || 'Supporter',
      message: `sent ${gift.name}`,
      giftId,
      giftName: gift.name,
      giftCoins: gift.coins,
      createdAt: new Date().toISOString(),
    };
    eco.liveEvents.push(event);
    writeJsonSafe(TALENT_ECO_FILE, eco);
    appendLedgerEntry({
      idempotencyKey: `gift-debit:${txId}`,
      type: 'gift_debit',
      userId: authUser.id,
      counterpartyId: room.hostId,
      amount: gift.coins,
      currency: 'COINS',
      status: 'completed',
      actorId: authUser.id,
      meta: { roomId, giftId, giftName: gift.name },
    });
    appendLedgerEntry({
      idempotencyKey: `gift-earn:${txId}`,
      type: 'gift_earning',
      userId: room.hostId,
      counterpartyId: authUser.id,
      amount: gift.coins,
      currency: 'DIAMONDS',
      status: 'completed',
      actorId: authUser.id,
      meta: { roomId, giftId, giftName: gift.name },
    });
    res.status(201).json({
      ok: true,
      event,
      coinBalance: eco.coinBalances[authUser.id],
      giftsReceivedCoins: room.giftsReceivedCoins,
    });
  });

  app.get('/api/admin/ecosystem', requireAdmin, (_req, res) => {
    const eco = readEcoStore();
    res.json({
      verificationRequests: eco.verificationRequests,
      monetizationRequests: eco.monetizationRequests,
      coinRequests: eco.coinRequests,
      soundsCount: eco.sounds.length,
      liveRoomsCount: eco.liveRooms.filter((r) => r.status === 'live').length,
      platformFeeRate: TALENT_UNBOUND_PLATFORM_FEE_RATE,
    });
  });

  app.get('/api/admin/audit-log', requireAdmin, (_req, res) => {
    const entries = readJsonSafe<AdminAuditEntry[]>(ADMIN_AUDIT_LOG_FILE, []);
    res.json({ entries: entries.slice(0, 200) });
  });

  app.get('/api/admin/ledger', requireAdmin, (_req, res) => {
    const entries = readJsonSafe<FinancialLedgerEntry[]>(TALENT_LEDGER_FILE, []);
    const eco = readEcoStore();
    const userIds = Array.from(
      new Set([
        ...Object.keys(eco.coinBalances),
        ...Object.keys(eco.earnedDiamonds),
        ...entries.map((e) => e.userId),
      ])
    );
    const reconciliation = userIds.map((uid) => ({
      userId: uid,
      storedCoins: toNonNegativeInt(eco.coinBalances[uid]),
      ledgerCoins: reconcileCoinBalanceFromLedger(entries, uid),
      storedDiamonds: toNonNegativeInt(eco.earnedDiamonds[uid]),
      ledgerDiamonds: reconcileDiamondsFromLedger(entries, uid),
    }));
    res.json({ entries: entries.slice(0, 200), reconciliation });
  });

  app.post('/api/admin/ecosystem/review', requireAdmin, (req, res) => {
    const adminEmail = (req as AuthenticatedAdminRequest).adminEmail || AUTHORIZED_ADMIN_EMAIL;
    const kind = String(req.body?.kind || '');
    const id = String(req.body?.id || '');
    const decision = String(req.body?.decision || '');
    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Invalid decision.' });
      return;
    }
    const eco = readEcoStore();
    let targetCreatorId = '';
    if (kind === 'verification') {
      const target = eco.verificationRequests.find((r) => r.id === id);
      if (!target) {
        res.status(404).json({ error: 'Request not found.' });
        return;
      }
      targetCreatorId = target.creatorId;
      target.status = decision;
      if (decision === 'approved' && !eco.verifiedIds.includes(target.creatorId)) {
        eco.verifiedIds.push(target.creatorId);
      } else if (decision === 'rejected') {
        eco.verifiedIds = eco.verifiedIds.filter((x) => x !== target.creatorId);
      }
    } else if (kind === 'monetization') {
      const target = eco.monetizationRequests.find((r) => r.id === id);
      if (!target) {
        res.status(404).json({ error: 'Request not found.' });
        return;
      }
      targetCreatorId = target.creatorId;
      target.status = decision;
      if (decision === 'approved' && !eco.monetizedIds.includes(target.creatorId)) {
        eco.monetizedIds.push(target.creatorId);
      } else if (decision === 'rejected') {
        eco.monetizedIds = eco.monetizedIds.filter((x) => x !== target.creatorId);
      }
    } else if (kind === 'coins') {
      const target = eco.coinRequests.find((r) => r.id === id);
      if (!target) {
        res.status(404).json({ error: 'Request not found.' });
        return;
      }
      targetCreatorId = target.creatorId;
      // Strict idempotency guard: never credit an already-approved deposit twice
      if (target.status === 'approved' && decision === 'approved') {
        res.json({ ok: true, idempotent: true });
        return;
      }
      if (target.status !== 'approved' && decision === 'approved') {
        eco.coinBalances[target.creatorId] =
          toNonNegativeInt(eco.coinBalances[target.creatorId]) + toNonNegativeInt(target.coins);
        appendLedgerEntry({
          idempotencyKey: `coin-approve:${target.id}`,
          type: 'coin_credit',
          userId: target.creatorId,
          amount: toNonNegativeInt(target.coins),
          currency: 'COINS',
          status: 'completed',
          reference: target.reference,
          actorId: adminEmail,
          meta: { requestId: target.id, priceUsd: target.priceUsd },
        });
      }
      target.status = decision;
    } else {
      res.status(400).json({ error: 'Invalid request kind.' });
      return;
    }
    writeJsonSafe(TALENT_ECO_FILE, eco);
    appendAdminAudit({
      adminEmail,
      action: `ecosystem_${kind}_review`,
      targetType: kind,
      targetId: id,
      decision,
      details: targetCreatorId ? `creatorId=${targetCreatorId}` : undefined,
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // CREATOR EMAIL VERIFICATION CODE (6-digit SHA-256 hashed, 15 min expiry)
  // ---------------------------------------------------------------------------
  const TALENT_EMAIL_CODES_FILE = path.resolve(DATA_DIR, 'talent-email-codes.json');
  interface EmailCodeRecord {
    userId: string;
    email: string;
    codeHash: string;
    expiresAt: number;
    attempts: number;
  }
  const verifyEmailCooldown = new Map<string, number>();

  app.post('/api/talent/verify-email/send', requireCreatorUser, async (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const lastSent = verifyEmailCooldown.get(authUser.id) || 0;
    if (Date.now() - lastSent < 45 * 1000) {
      res.status(429).json({ error: 'Please wait 45 seconds before requesting a new code.' });
      return;
    }
    verifyEmailCooldown.set(authUser.id, Date.now());
    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(`${authUser.id}:${code}`).digest('hex');
    const records = readJsonSafe<EmailCodeRecord[]>(TALENT_EMAIL_CODES_FILE, []).filter(
      (r) => r.userId !== authUser.id
    );
    records.push({
      userId: authUser.id,
      email: authUser.email,
      codeHash,
      expiresAt: Date.now() + 15 * 60 * 1000,
      attempts: 0,
    });
    writeJsonSafe(TALENT_EMAIL_CODES_FILE, records);

    const emailRes = await sendDirectEmail({
      to: [authUser.email],
      fromOverride: 'TALENT UNBOUND <noreply@talentunbound.com>',
      replyTo: 'noreply@grseirefugeesports.org',
      subject: `TALENT UNBOUND Verification Code: ${code}`,
      text: [
        'Hello Creator,',
        `Your TALENT UNBOUND 6-digit verification code is: ${code}`,
        'This code expires in 15 minutes.',
        'Sent by TALENT UNBOUND (noreply@talentunbound.com / noreply@grseirefugeesports.org).',
      ].join('\n'),
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #2A163D;border-radius:14px;overflow:hidden;background:#0A0312;color:#fff;"><div style="background:linear-gradient(120deg,#7C3AED,#EC008C);padding:22px;text-align:center;"><p style="margin:0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#FDE68A;font-weight:bold;">TALENT UNBOUND</p><h2 style="margin:6px 0 0;font-size:20px;">Email Verification Code</h2></div><div style="padding:24px;color:#E9D5FF;font-size:14px;"><p>Enter this 6-digit code in the Talent Unbound app:</p><div style="margin:18px 0;padding:16px;border-radius:12px;background:#1A0D2E;border:1px solid #EC008C;text-align:center;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#fff;">${code}</div><p style="font-size:12px;color:#C4B5FD;">Expires in 15 minutes.</p><p style="font-size:11px;color:#9CA3AF;">TALENT UNBOUND · noreply@talentunbound.com · noreply@grseirefugeesports.org</p></div></div>`,
    });
    res.json({
      ok: true,
      emailDelivered: emailRes.emailDelivered,
      message: emailRes.emailDelivered
        ? 'Verification code sent to your email.'
        : 'Email service is not active yet on this server. Contact team support if needed.',
    });
  });

  app.post('/api/talent/verify-email/confirm', requireCreatorUser, (req, res) => {
    const authUser = (req as AuthenticatedCreatorRequest).authUser!;
    const code = typeof req.body?.code === 'string' ? req.body.code.replace(/\D/g, '').slice(0, 6) : '';
    if (code.length !== 6) {
      res.status(400).json({ error: 'Enter the 6-digit verification code.' });
      return;
    }
    const records = readJsonSafe<EmailCodeRecord[]>(TALENT_EMAIL_CODES_FILE, []);
    const target = records.find((r) => r.userId === authUser.id);
    if (!target) {
      res.status(404).json({ error: 'No active code found. Please request a new code.' });
      return;
    }
    if (Date.now() > target.expiresAt) {
      writeJsonSafe(TALENT_EMAIL_CODES_FILE, records.filter((r) => r.userId !== authUser.id));
      res.status(410).json({ error: 'Verification code expired. Please request a new one.' });
      return;
    }
    if (target.attempts >= 5) {
      writeJsonSafe(TALENT_EMAIL_CODES_FILE, records.filter((r) => r.userId !== authUser.id));
      res.status(429).json({ error: 'Too many invalid attempts. Request a new code.' });
      return;
    }
    const incomingHash = crypto.createHash('sha256').update(`${authUser.id}:${code}`).digest('hex');
    const match = crypto.timingSafeEqual(
      Buffer.from(incomingHash, 'hex'),
      Buffer.from(target.codeHash, 'hex')
    );
    if (!match) {
      target.attempts += 1;
      writeJsonSafe(TALENT_EMAIL_CODES_FILE, records);
      res.status(400).json({ error: 'Incorrect code. Please check your email and try again.' });
      return;
    }
    writeJsonSafe(TALENT_EMAIL_CODES_FILE, records.filter((r) => r.userId !== authUser.id));
    const creators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const updatedCreators = creators.map((c) =>
      c.id === authUser.id ? { ...c, emailVerified: true } : c
    );
    writeJsonSafe(TALENT_CREATORS_FILE, updatedCreators);
    res.json({ ok: true, emailVerified: true });
  });

  // ---------------------------------------------------------------------------
  // SPONSORED ADS & COMPANY AD REQUESTS (Admin Creates & Controls Live Ads)
  // ---------------------------------------------------------------------------
  const TALENT_ADS_FILE = path.resolve(DATA_DIR, 'talent-ads.json');
  const TALENT_AD_REQUESTS_FILE = path.resolve(DATA_DIR, 'talent-ad-requests.json');

  interface SponsoredAdRecord {
    id: string;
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
    status: 'active' | 'paused' | 'ended';
    impressions: number;
    clicks: number;
    createdAt: string;
  }
  interface AdRequestRecord {
    id: string;
    name: string;
    email: string;
    companyName: string;
    adType: string;
    budgetUsd?: string;
    notes: string;
    status: 'new' | 'contacted' | 'approved' | 'rejected';
    createdAt: string;
  }

  const sanitizeAdUrl = (raw: unknown): string => sanitizeSafeHttpOrRelativeUrl(raw).slice(0, 500);

  app.get('/api/talent/ads', (_req, res) => {
    const ads = readJsonSafe<SponsoredAdRecord[]>(TALENT_ADS_FILE, [])
      .filter((a) => a.status === 'active')
      .map(({ budgetUsd: _privateBudget, ...pub }) => pub);
    res.json({ ads });
  });

  app.post('/api/talent/ads/:id/impression', async (req, res) => {
    const id = req.params.id;
    const ads = readJsonSafe<SponsoredAdRecord[]>(TALENT_ADS_FILE, []);
    const target = ads.find((a) => a.id === id && a.status === 'active');
    if (!target) {
      res.status(404).json({ error: 'Active ad not found.' });
      return;
    }
    const viewerId = await resolveOptionalCreatorId(req);
    const dedupeKey = `ad-imp:${id}:${hashViewerKey(req, viewerId)}`;
    if (!shouldCountDeduplicatedEvent(adImpressionDedupeMap, dedupeKey, 30 * 60 * 1000)) {
      res.json({ ok: true, counted: false, impressions: toNonNegativeInt(target.impressions) });
      return;
    }
    target.impressions = toNonNegativeInt(target.impressions) + 1;
    writeJsonSafe(TALENT_ADS_FILE, ads);
    res.json({ ok: true, counted: true, impressions: target.impressions });
  });

  app.post('/api/talent/ads/:id/click', async (req, res) => {
    const id = req.params.id;
    const ads = readJsonSafe<SponsoredAdRecord[]>(TALENT_ADS_FILE, []);
    const target = ads.find((a) => a.id === id && a.status === 'active');
    if (!target) {
      res.status(404).json({ error: 'Active ad not found.' });
      return;
    }
    const viewerId = await resolveOptionalCreatorId(req);
    const dedupeKey = `ad-clk:${id}:${hashViewerKey(req, viewerId)}`;
    if (!shouldCountDeduplicatedEvent(adClickDedupeMap, dedupeKey, 10 * 60 * 1000)) {
      res.json({ ok: true, counted: false, clicks: toNonNegativeInt(target.clicks) });
      return;
    }
    target.clicks = toNonNegativeInt(target.clicks) + 1;
    writeJsonSafe(TALENT_ADS_FILE, ads);
    res.json({ ok: true, counted: true, clicks: target.clicks });
  });

  app.post('/api/talent/ads/request', async (req, res) => {
    if (isActionRateLimited(`adreq:${hashViewerKey(req)}`, 5, 10 * 60_000)) {
      res.status(429).json({ error: 'Too many advertising inquiries. Please try again later.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? stripHeaderNewlines(body.name).slice(0, 120) : '';
    const email = typeof body.email === 'string' ? stripHeaderNewlines(body.email).toLowerCase().slice(0, 160) : '';
    const companyName = typeof body.companyName === 'string' ? stripHeaderNewlines(body.companyName).slice(0, 120) : 'Advertiser';
    const adType = typeof body.adType === 'string' ? stripHeaderNewlines(body.adType).slice(0, 80) : 'Sponsored Video Ads';
    const budgetUsd = typeof body.budgetUsd === 'string' ? stripHeaderNewlines(body.budgetUsd).slice(0, 40) : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 1500) : '';
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide your name and a valid email address.' });
      return;
    }
    const reqRecord: AdRequestRecord = {
      id: crypto.randomUUID(),
      name,
      email,
      companyName: companyName || name,
      adType,
      budgetUsd: budgetUsd || undefined,
      notes,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    const existing = readJsonSafe<AdRequestRecord[]>(TALENT_AD_REQUESTS_FILE, []);
    writeJsonSafe(TALENT_AD_REQUESTS_FILE, [reqRecord, ...existing]);

    const recipients = Array.from(
      new Set([
        ...getNotifyRecipients(),
        'contact@grseirefugeesports.org',
        'info@grseirefugeesports.org',
      ])
    );
    const emailRes = await sendDirectEmail({
      to: recipients,
      fromOverride: 'TALENT UNBOUND <noreply@grseirefugeesports.org>',
      replyTo: email,
      subject: `[Talent Unbound Ad Request] ${companyName} — ${adType}`,
      text: [
        `New Advertising / Sponsorship Request on Talent Unbound`,
        `Name: ${name}`,
        `Company: ${companyName}`,
        `Email: ${email}`,
        `Ad Type: ${adType}`,
        `Budget: ${budgetUsd || 'Not specified'}`,
        `Notes: ${notes}`,
        '',
        'Manage this request & create the live Sponsored Ad in /admin → Verify & Monetize → Sponsored Ads.',
      ].join('\n'),
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;"><div style="background:linear-gradient(120deg,#7C3AED,#EC008C);color:#fff;padding:18px;"><h3 style="margin:0;">New Sponsored Ad Request</h3></div><div style="padding:20px;font-size:14px;color:#1E293B;line-height:1.6;"><p><strong>Company:</strong> ${escapeHtml(companyName)}</p><p><strong>Contact:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p><p><strong>Type:</strong> ${escapeHtml(adType)} ${budgetUsd ? `· Budget: $${escapeHtml(budgetUsd)}` : ''}</p><p style="padding:12px;background:#F6F4F8;border-radius:8px;">${escapeHtml(notes || 'No additional notes.')}</p><p style="font-size:12px;color:#64748B;">Create this live Sponsored Ad in <strong>/admin</strong>.</p></div></div>`,
    });

    res.status(201).json({ ok: true, request: reqRecord, emailDelivered: emailRes.emailDelivered });
  });

  // Strictly allowlisted PayPal Sandbox Edge Function proxy.
  // Forwards caller's verified Supabase JWT + public anon key only; never stores or exposes secrets.
  // paypal-webhook is intentionally excluded (server-to-server only).
  const PAYPAL_USER_FN_ALLOWLIST = new Set([
    'paypal-coin-catalog',
    'paypal-subscription-catalog',
    'paypal-create-order',
    'paypal-capture-order',
    'paypal-create-subscription',
    'paypal-request-payout',
  ]);
  const PAYPAL_ADMIN_FN_ALLOWLIST = new Set([
    'paypal-admin-payouts',
    'paypal-approve-payout',
    'paypal-reject-payout',
    'paypal-settle-mobile-payout',
  ]);

  const forwardToPayPalEdge = async (req: Request, res: Response, fnName: string) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }
    if (fnName === 'paypal-request-payout') {
      res.status(503).json({
        error:
          'Live creator payouts are temporarily disabled until end-to-end Sandbox settlement is verified.',
      });
      return;
    }
    const authHeader = req.headers.authorization || '';
    const targetUrl = `${SUPABASE_URL.replace(/\/+$/, '')}/functions/v1/${fnName}`;
    try {
      const headers: Record<string, string> = {
        Authorization: authHeader,
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Origin: 'https://www.grseirefugeesports.org',
      };
      const init: RequestInit = { method: req.method, headers };
      if (req.method === 'POST') {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(req.body && typeof req.body === 'object' ? req.body : {});
      }
      const upstream = await fetch(targetUrl, init);
      const text = await upstream.text();
      res.status(upstream.status);
      const ct = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
      res.setHeader('Content-Type', ct.includes('json') ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8');
      res.send(text);
    } catch {
      res.status(502).json({ error: 'Unable to reach PayPal Sandbox Edge Function.' });
    }
  };

  app.all('/api/talent/paypal/:fnName', (req, res, next) => {
    const fnName = String(req.params.fnName || '');
    if (PAYPAL_ADMIN_FN_ALLOWLIST.has(fnName)) {
      return requireAdmin(req, res, () => {
        void forwardToPayPalEdge(req, res, fnName);
      });
    }
    if (PAYPAL_USER_FN_ALLOWLIST.has(fnName)) {
      return requireCreatorUser(req, res, () => {
        void forwardToPayPalEdge(req, res, fnName);
      });
    }
    res.status(404).json({ error: 'PayPal endpoint not available.' });
  });

  app.get('/api/admin/ads', requireAdmin, (_req, res) => {
    const ads = readJsonSafe<SponsoredAdRecord[]>(TALENT_ADS_FILE, []);
    const requests = readJsonSafe<AdRequestRecord[]>(TALENT_AD_REQUESTS_FILE, []);
    res.json({ ads, requests });
  });

  app.post('/api/admin/ads', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const companyName = typeof body.companyName === 'string' ? stripHeaderNewlines(body.companyName).slice(0, 120) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 500) : '';
    const adType = typeof body.adType === 'string' ? body.adType.trim().slice(0, 80) : 'Sponsored Video Ads';
    const mediaType: 'image' | 'video' = body.mediaType === 'video' ? 'video' : 'image';
    const mediaUrl = sanitizeAdUrl(body.mediaUrl);
    const ctaLabel = typeof body.ctaLabel === 'string' && body.ctaLabel.trim() ? body.ctaLabel.trim().slice(0, 40) : 'Learn More';
    const ctaUrl = sanitizeAdUrl(body.ctaUrl);
    const targetRegion = typeof body.targetRegion === 'string' && body.targetRegion.trim() ? body.targetRegion.trim().slice(0, 60) : 'Worldwide';
    const budgetUsd = Number.isFinite(Number(body.budgetUsd)) ? Math.max(0, Number(body.budgetUsd)) : undefined;

    if (!companyName || !title || !mediaUrl || !ctaUrl) {
      res.status(400).json({ error: 'Company, title, valid media URL, and valid destination URL are required.' });
      return;
    }

    const ad: SponsoredAdRecord = {
      id: crypto.randomUUID(),
      companyName,
      title,
      caption,
      adType,
      mediaType,
      mediaUrl,
      ctaLabel,
      ctaUrl,
      targetRegion,
      budgetUsd,
      status: body.status === 'paused' ? 'paused' : 'active',
      impressions: 0,
      clicks: 0,
      createdAt: new Date().toISOString(),
    };
    const ads = readJsonSafe<SponsoredAdRecord[]>(TALENT_ADS_FILE, []);
    writeJsonSafe(TALENT_ADS_FILE, [ad, ...ads]);
    res.status(201).json({ ok: true, ad });
  });

  app.patch('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const adminEmail = (req as AuthenticatedAdminRequest).adminEmail || AUTHORIZED_ADMIN_EMAIL;
    const id = req.params.id;
    const body = (req.body || {}) as Record<string, unknown>;
    const ads = readJsonSafe<SponsoredAdRecord[]>(TALENT_ADS_FILE, []);
    const target = ads.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({ error: 'Ad not found.' });
      return;
    }
    if (body.status === 'active' || body.status === 'paused' || body.status === 'ended') {
      target.status = body.status;
    }
    if (typeof body.title === 'string' && body.title.trim()) target.title = body.title.trim().slice(0, 140);
    if (typeof body.caption === 'string') target.caption = body.caption.trim().slice(0, 500);
    if (typeof body.ctaLabel === 'string' && body.ctaLabel.trim()) target.ctaLabel = body.ctaLabel.trim().slice(0, 40);
    if (typeof body.ctaUrl === 'string') {
      const safe = sanitizeAdUrl(body.ctaUrl);
      if (safe) target.ctaUrl = safe;
    }
    writeJsonSafe(TALENT_ADS_FILE, ads);
    appendAdminAudit({
      adminEmail,
      action: 'ad_updated',
      targetType: 'sponsored_ad',
      targetId: id,
      decision: target.status,
      details: target.title,
    });
    res.json({ ok: true, ad: target });
  });

  app.delete('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const adminEmail = (req as AuthenticatedAdminRequest).adminEmail || AUTHORIZED_ADMIN_EMAIL;
    const id = req.params.id;
    const ads = readJsonSafe<SponsoredAdRecord[]>(TALENT_ADS_FILE, []);
    writeJsonSafe(TALENT_ADS_FILE, ads.filter((a) => a.id !== id));
    appendAdminAudit({
      adminEmail,
      action: 'ad_deleted',
      targetType: 'sponsored_ad',
      targetId: id,
    });
    res.json({ ok: true });
  });

  app.patch('/api/admin/ads/request/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const status = String(req.body?.status || '');
    if (!['new', 'contacted', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const requests = readJsonSafe<AdRequestRecord[]>(TALENT_AD_REQUESTS_FILE, []);
    const target = requests.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Ad request not found.' });
      return;
    }
    target.status = status as AdRequestRecord['status'];
    writeJsonSafe(TALENT_AD_REQUESTS_FILE, requests);
    res.json({ ok: true, request: target });
  });

  app.delete('/api/admin/ads/request/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const requests = readJsonSafe<AdRequestRecord[]>(TALENT_AD_REQUESTS_FILE, []);
    writeJsonSafe(TALENT_AD_REQUESTS_FILE, requests.filter((r) => r.id !== id));
    res.json({ ok: true });
  });

  // Admin: List all Talent Unbound creators and posts
  app.get('/api/admin/talent', requireAdmin, (_req, res) => {
    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const creators = enrichCreatorsWithLevels(rawCreators);
    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []);
    res.json({ creators, posts });
  });

  // Admin: Verify / Approve or Reject a creator
  app.patch('/api/admin/talent/creators/:id', requireAdmin, async (req, res) => {
    const adminEmail = (req as AuthenticatedAdminRequest).adminEmail || AUTHORIZED_ADMIN_EMAIL;
    const id = req.params.id;
    const nextStatus = req.body?.status;
    if (nextStatus !== 'approved' && nextStatus !== 'rejected' && nextStatus !== 'pending') {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const rawCreators = readJsonSafe<TalentCreatorRecord[]>(TALENT_CREATORS_FILE, []);
    const idx = rawCreators.findIndex((c) => c.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Creator not found.' });
      return;
    }

    const prevStatus = rawCreators[idx].status;
    rawCreators[idx] = {
      ...rawCreators[idx],
      status: nextStatus,
      reviewedAt: new Date().toISOString(),
    };
    const enriched = enrichCreatorsWithLevels(rawCreators);
    writeJsonSafe(TALENT_CREATORS_FILE, enriched);
    appendAdminAudit({
      adminEmail,
      action: 'creator_status_changed',
      targetType: 'creator',
      targetId: id,
      decision: nextStatus,
      details: `${prevStatus} -> ${nextStatus}`,
    });

    const updatedCreator = enriched[idx];
    if (nextStatus === 'approved' && prevStatus !== 'approved') {
      await sendDirectEmail({
        to: [updatedCreator.email],
        replyTo: 'contact@grseirefugeesports.org',
        subject: 'Congratulations! Your GRSEI Talent Unbound Account Is Verified',
        text: [
          `Hello ${updatedCreator.fullName},`,
          ``,
          `Great news! Your GRSEI Talent Unbound creator profile has been verified and approved.`,
          `You can now sign in at https://www.grseirefugeesports.org/talent-unbound to post your photos and videos, showcase your talent, and invite friends using your referral code (${updatedCreator.referralCode}) to reach Level 1 Bronze, Level 2 Silver, and Level 3 Gold.`,
          ``,
          `GRSEI – Giharo Refugee Sports & Entertainment Initiative`,
        ].join('\n'),
        html: `
          <div style="font-family: Arial, sans-serif; color: #0F172A; max-width: 600px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 10px; overflow: hidden;">
            <div style="background: #0A3161; color: #FFFFFF; padding: 20px 24px;">
              <p style="margin: 0 0 4px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F59E0B; font-weight: 700;">
                GRSEI Talent Unbound
              </p>
              <h2 style="margin: 0; font-size: 20px; font-weight: 600;">Your Creator Account Is Verified!</h2>
            </div>
            <div style="padding: 24px; background: #FFFFFF; font-size: 14px; line-height: 1.65;">
              <p>Hello <strong>${escapeHtml(updatedCreator.fullName)}</strong>,</p>
              <p>Your Talent Unbound profile has been reviewed and verified by GRSEI. You can now upload photos and videos directly to the official Talent Unbound showcase.</p>
              <p>Share your personal invite code <strong>${escapeHtml(updatedCreator.referralCode)}</strong> with fellow creators to unlock <strong>Level 1 (Bronze)</strong>, <strong>Level 2 (Silver)</strong>, and <strong>Level 3 (Gold)</strong>.</p>
            </div>
          </div>
        `,
      });
    }

    res.json({ ok: true, creator: updatedCreator });
  });

  // Admin: Toggle or delete any Talent Unbound post
  app.patch('/api/admin/talent/posts/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const published = Boolean(req.body?.published);
    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []);
    const updated = posts.map((p) => (p.id === id ? { ...p, published } : p));
    writeJsonSafe(TALENT_POSTS_FILE, updated);
    res.json({ ok: true });
  });

  app.delete('/api/admin/talent/posts/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const posts = readJsonSafe<TalentPostRecord[]>(TALENT_POSTS_FILE, []);
    writeJsonSafe(
      TALENT_POSTS_FILE,
      posts.filter((p) => p.id !== id)
    );
    res.json({ ok: true });
  });

  // Downloadable Complete Project ZIP Export (Admin-only)
  app.get('/api/export-zip', requireAdmin, async (_req, res) => {
    try {
      const zip = new JSZip();
      addDirectoryToZip(zip, 'src');
      addDirectoryToZip(zip, 'public');

      const allowlistedRootFiles = [
        'index.html',
        'package.json',
        'tsconfig.json',
        'vite.config.ts',
        'vercel.json',
        'wrangler.jsonc',
        'worker.ts',
        'server.ts',
        '.env.example',
        'metadata.json',
        'README.md',
        'DEPLOYMENT.md',
      ];

      for (const fileName of allowlistedRootFiles) {
        const resolved = path.resolve(ROOT_DIR, fileName);
        if (resolved.startsWith(ROOT_DIR + path.sep) && fs.existsSync(resolved)) {
          zip.file(fileName, fs.readFileSync(resolved));
        }
      }

      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="grsei-website-project.zip"');
      res.send(buffer);
    } catch {
      res.status(500).json({ error: 'Unable to generate project archive.' });
    }
  });

  // Downloadable Pre-Built Static ZIP (dist/) for Cloudflare Pages Direct Upload (Admin-only)
  app.get('/api/export-static-zip', requireAdmin, async (_req, res) => {
    try {
      const distDir = path.resolve(ROOT_DIR, 'dist');
      const { build } = await import('vite');
      await build({ logLevel: 'silent' });

      if (!fs.existsSync(path.resolve(distDir, 'index.html'))) {
        res.status(500).json({ error: 'Built static output is not available.' });
        return;
      }

      const zip = new JSZip();
      addBuiltDistToZip(zip, distDir);

      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="grsei-cloudflare-static.zip"');
      res.send(buffer);
    } catch (err) {
      console.error('Static ZIP export error:', (err as Error).message);
      res.status(500).json({ error: 'Unable to generate compiled Cloudflare static archive.' });
    }
  });

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 still emits a port 24678 WebSocket connection attempt when hmr/ws are false.
    // Serve the real transformed client with connect() bypassed so styles/modules work with zero WebSocket errors.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patched = result.code.replace(
          'await wsTransport.connect(handlers);',
          'return;'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GRSEI server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
