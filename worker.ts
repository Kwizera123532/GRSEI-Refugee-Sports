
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
): Promise<{ id: string; email: string } | null> {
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
    };

    if (!user?.id || !user?.email) return null;

    return {
      id: user.id,
      email: user.email.toLowerCase(),
    };
  } catch {
    return null;
  }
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
          return await proxyToBackend(
            request,
            env.BACKEND_URL.trim()
          );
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
          headers: { 'Cache-Control': 'no-store' },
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

          const rows = allRows;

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

        const fromAddress = stripHeaderNewlines(
          env.RESEND_FROM || env.SMTP_FROM || `GRSEI Website <${GENERAL_EMAIL}>`
        );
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
                reply_to: GENERAL_EMAIL,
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
                reply_to: GENERAL_EMAIL,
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
                  to: [GENERAL_EMAIL],
                  bcc: batch,
                  reply_to: GENERAL_EMAIL,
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
          const [creatorsRes, postsRes] = await Promise.all([
            fetch(
              `${SUPABASE_URL}/rest/v1/talent_creators?status=eq.approved&select=id,full_name,stage_name,category,level,referral_count,social_link_1,social_link_2&order=submitted_at.desc`,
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
          ]);

          if (creatorsRes.ok && postsRes.ok) {
            const creators = (await creatorsRes.json()) as Array<
              Record<string, unknown>
            >;

            const rawPosts = (await postsRes.json()) as Array<
              Record<string, unknown>
            >;

            const posts = rawPosts.map((p) => ({
              id: p.id,
              creatorId: p.creator_id,
              creatorName: p.creator_name,
              creatorCategory: p.creator_category,
              creatorLevel: p.creator_level,
              title: p.title,
              caption: p.caption || '',
              mediaType: p.media_type,
              mediaUrl: p.media_url,
              youtubeUrl: p.youtube_url || undefined,
              published: Boolean(p.published),
              createdAt: p.created_at,
            }));

            const featuredCreators = creators.map((c) => ({
              id: c.id,
              displayName:
                String(c.stage_name || '').trim() || c.full_name,
              category: c.category,
              level: c.level || 'Starter',
              referralCount: Number(c.referral_count) || 0,
              socialLink1: c.social_link_1,
              socialLink2: c.social_link_2,
            }));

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
            ? body.fullName.trim()
            : authUser.email;

        const category =
          typeof body.category === 'string'
            ? body.category.trim()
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
            ? body.referralCode.trim()
            : '';

        if (!env.RESEND_API_KEY?.trim()) {
          return jsonResponse({
            ok: true,
            emailDelivered: false,
            emailChannel: 'none',
          });
        }

        const sendRes = await sendViaResend(env, {
          type: 'contact',
          name: fullName,
          email: authUser.email,
          subject: `Talent Unbound Registration: ${fullName} (${category})`,
          message: [
            'New Talent Unbound Creator Registration on www.grseirefugeesports.org',
            `Full Name: ${fullName}`,
            `Email: ${authUser.email}`,
            `Category: ${category}`,
            `Social Link 1: ${socialLink1}`,
            `Social Link 2: ${socialLink2}`,
            ...(referralCode
              ? [`Referral Code: ${referralCode}`]
              : []),
            'Review & approve inside /admin -> Talent Unbound.',
          ].join('\n'),
        });

        return jsonResponse({
          ok: true,
          emailDelivered: sendRes.ok,
          emailChannel: sendRes.ok ? 'resend' : 'error',
        });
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
