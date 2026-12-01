import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import JSZip from 'jszip';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.resolve(ROOT_DIR, '.data');
const CMS_FILE = path.resolve(DATA_DIR, 'cms.json');
const SUBMISSIONS_FILE = path.resolve(DATA_DIR, 'submissions.json');
const PORT = Number(process.env.PORT) || 3000;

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
  emailChannel?: 'smtp' | 'resend' | 'none' | 'error';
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

      await transporter.sendMail({
        from: fromAddress,
        to: status.recipients.join(', '),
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
        process.env.SMTP_FROM?.trim() || 'GRSEI Website <onboarding@resend.dev>';

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: status.recipients,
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

// Simple per-IP sliding window rate limiter for public form submissions
const submissionBuckets = new Map<string, number[]>();
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000 * 5;
  const maxRequests = 8;
  const recent = (submissionBuckets.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= maxRequests) {
    submissionBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  submissionBuckets.set(ip, recent);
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
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify administrator session.' });
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function validateSpamChecks(body: Record<string, unknown>, ip: string): string | null {
  if (typeof body.website_url === 'string' && body.website_url.trim().length > 0) {
    return 'Spam protection triggered.';
  }
  if (typeof body.formLoadedAt === 'number') {
    const elapsed = Date.now() - body.formLoadedAt;
    if (elapsed < 1000) {
      return 'Submission sent too quickly. Please review your message and try again.';
    }
  }
  if (isRateLimited(ip)) {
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
  app.set('trust proxy', 1);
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
    const spamErr = validateSpamChecks(body, ip);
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
    const alreadySubscribed = existing.some(
      (item) => item.type === 'newsletter' && item.email.toLowerCase() === email
    );
    if (alreadySubscribed) {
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
      subject: 'Newsletter Subscription',
      message: `New subscriber (${email}) opted in to receive GRSEI programme updates and stories.`,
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

  // Admin Newsletter Broadcast (sends to all stored subscribers via BCC)
  app.post('/api/admin/newsletter/send', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!subject || subject.length > 200) {
      res.status(400).json({ error: 'Please provide a newsletter subject (max 200 chars).' });
      return;
    }
    if (message.length < 10 || message.length > 10000) {
      res.status(400).json({ error: 'Newsletter message must be between 10 and 10000 characters.' });
      return;
    }

    const list = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
    const subscriberEmails = Array.from(
      new Set(
        list
          .filter((item) => item.type === 'newsletter' && isValidEmail(item.email))
          .map((item) => stripHeaderNewlines(item.email.toLowerCase()))
      )
    );

    if (subscriberEmails.length === 0) {
      res.status(400).json({ error: 'There are no newsletter subscribers yet.' });
      return;
    }

    const status = getEmailChannelStatus();
    if (!status.configured) {
      res.status(400).json({
        error: 'Email relay is not configured. Configure SMTP or Resend secrets first.',
      });
      return;
    }

    const safeSubject = stripHeaderNewlines(subject);
    const html = `
      <div style="font-family: Arial, Helvetica, sans-serif; color: #0F172A; max-width: 640px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden;">
        <div style="background: #0B1F3A; color: #FFFFFF; padding: 20px 24px;">
          <p style="margin: 0 0 4px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #EAB308; font-weight: 700;">
            GRSEI – Giharo Refugee Sports &amp; Entertainment Initiative
          </p>
          <h2 style="margin: 0; font-size: 20px; font-weight: 600;">${escapeHtml(safeSubject)}</h2>
        </div>
        <div style="padding: 24px; background: #FFFFFF;">
          <div style="font-size: 15px; line-height: 1.65; white-space: pre-wrap;">${escapeHtml(message)}</div>
          <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 24px 0 16px;" />
          <p style="margin: 0; font-size: 12px; color: #64748B;">
            You are receiving this update because you subscribed to GRSEI updates at www.grseirefugeesports.org.
            Reply directly to reach us at contact@grseirefugeesports.org.
          </p>
        </div>
      </div>
    `;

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
        const fromAddress =
          process.env.SMTP_FROM?.trim() || `GRSEI Website <${process.env.SMTP_USER?.trim()}>`;

        await transporter.sendMail({
          from: fromAddress,
          to: status.recipients[0] || AUTHORIZED_ADMIN_EMAIL,
          bcc: subscriberEmails,
          replyTo: 'contact@grseirefugeesports.org',
          subject: safeSubject,
          text: message,
          html,
        });
      } else if (status.channel === 'resend') {
        const apiKey = process.env.RESEND_API_KEY?.trim() || '';
        const fromAddress =
          process.env.SMTP_FROM?.trim() || 'GRSEI Website <onboarding@resend.dev>';
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [status.recipients[0] || AUTHORIZED_ADMIN_EMAIL],
            bcc: subscriberEmails,
            reply_to: 'contact@grseirefugeesports.org',
            subject: safeSubject,
            text: message,
            html,
          }),
        });
        if (!response.ok) {
          res.status(502).json({ error: 'Email provider rejected the newsletter broadcast.' });
          return;
        }
      }

      res.json({ ok: true, sentCount: subscriberEmails.length });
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
    const list = readJsonSafe<SubmissionRecord[]>(SUBMISSIONS_FILE, []);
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

  // Downloadable Complete Project ZIP Export
  app.get('/api/export-zip', async (_req, res) => {
    try {
      const zip = new JSZip();
      addDirectoryToZip(zip, 'src');
      addDirectoryToZip(zip, 'public');

      const allowlistedRootFiles = [
        'index.html',
        'package.json',
        'tsconfig.json',
        'vite.config.ts',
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

  // Downloadable Pre-Built Static ZIP (dist/) for Cloudflare Pages Direct Upload
  app.get('/api/export-static-zip', async (_req, res) => {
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
      server: { middlewareMode: true },
      appType: 'spa',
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
