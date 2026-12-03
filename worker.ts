interface WorkerEnv {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  BACKEND_URL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  SMTP_FROM?: string;
  NOTIFY_EMAIL_TO?: string;
}

const GENERAL_EMAIL = 'contact@grseirefugeesports.org';
const FOUNDER_EMAIL = 'sebastien@grseirefugeesports.org';
const SUPABASE_URL = 'https://sppegdlvstfbhovhparh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_CNny01IpoucG7K_U2tGKpg_iLV75s4h';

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
    const user = (await res.json()) as { id?: string; email?: string };
    if (!user?.id || !user?.email) return null;
    return { id: user.id, email: user.email.toLowerCase() };
  } catch {
    return null;
  }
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

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function validateSpamChecks(body: Record<string, unknown>): string | null {
  if (typeof body.website_url === 'string' && body.website_url.trim().length > 0) {
    return 'Spam protection triggered.';
  }
  if (typeof body.formLoadedAt === 'number') {
    const elapsed = Date.now() - body.formLoadedAt;
    if (elapsed < 1000) {
      return 'Submission sent too quickly. Please wait a moment and try again.';
    }
  }
  return null;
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
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY missing' };
  }

  const rawRecipients = env.NOTIFY_EMAIL_TO || `${GENERAL_EMAIL},${FOUNDER_EMAIL}`;
  const toList = rawRecipients
    .split(',')
    .map((item) => stripHeaderNewlines(item))
    .filter((item) => isValidEmail(item));

  const recipients = toList.length > 0 ? toList : [GENERAL_EMAIL, FOUNDER_EMAIL];
  const fromAddress = stripHeaderNewlines(
    env.RESEND_FROM || env.SMTP_FROM || `GRSEI Website <${GENERAL_EMAIL}>`
  );

  const label =
    params.type === 'partnership'
      ? 'Partnership Inquiry'
      : params.type === 'newsletter'
      ? 'Newsletter Subscription'
      : 'Contact Form Message';

  const lines = [
    `GRSEI Website – ${label}`,
    `----------------------------------------`,
    `Name: ${params.name}`,
    `Email: ${params.email}`,
    ...(params.organization
      ? [`Organization: ${params.organization} (${params.organizationType || 'Partner'})`]
      : []),
    `Subject: ${params.subject}`,
    `Submitted At: ${new Date().toISOString()}`,
    `----------------------------------------`,
    ``,
    params.message,
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: recipients,
      reply_to: stripHeaderNewlines(params.email),
      subject: `[GRSEI ${label}] ${stripHeaderNewlines(params.subject)}`,
      text: lines,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return { ok: false, error: errText || `Resend returned ${res.status}` };
  }

  return { ok: true };
}

async function proxyToBackend(request: Request, backendUrl: string): Promise<Response> {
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
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/talent-uploads/')) {
      if (env.BACKEND_URL && env.BACKEND_URL.trim().startsWith('http')) {
        try {
          return await proxyToBackend(request, env.BACKEND_URL.trim());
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

      if (url.pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse({
          status: 'ok',
          organization: 'GRSEI',
          runtime: 'cloudflare-worker',
          emailConfigured: Boolean(env.RESEND_API_KEY?.trim()),
        });
      }

      if (url.pathname === '/api/cms' && request.method === 'GET') {
        return new Response(null, {
          status: 204,
          headers: { 'Cache-Control': 'no-store' },
        });
      }

      if (url.pathname === '/api/admin/email-status' && request.method === 'GET') {
        const configured = Boolean(env.RESEND_API_KEY?.trim());
        return jsonResponse({
          configured,
          channel: configured ? 'resend' : 'none',
          recipients: [GENERAL_EMAIL, FOUNDER_EMAIL],
        });
      }

      if (url.pathname === '/api/talent/feed' && request.method === 'GET') {
        try {
          const [creatorsRes, postsRes] = await Promise.all([
            fetch(
              `${SUPABASE_URL}/rest/v1/talent_creators?status=eq.approved&select=id,full_name,stage_name,category,level,referral_count,social_link_1,social_link_2&order=submitted_at.desc`,
              { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } }
            ),
            fetch(
              `${SUPABASE_URL}/rest/v1/talent_posts?published=eq.true&select=*&order=created_at.desc`,
              { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } }
            ),
          ]);
          if (creatorsRes.ok && postsRes.ok) {
            const creators = (await creatorsRes.json()) as Array<Record<string, unknown>>;
            const rawPosts = (await postsRes.json()) as Array<Record<string, unknown>>;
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
              displayName: String(c.stage_name || '').trim() || c.full_name,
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
          // Fall through cleanly
        }
        return jsonResponse({
          posts: [],
          featuredCreators: [],
          stats: { verifiedCreators: 0, publishedWorks: 0 },
        });
      }

      if (url.pathname === '/api/talent/notify' && request.method === 'POST') {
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
        const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : authUser.email;
        const category = typeof body.category === 'string' ? body.category.trim() : 'Creator';
        const socialLink1 = typeof body.socialLink1 === 'string' ? body.socialLink1.trim() : '';
        const socialLink2 = typeof body.socialLink2 === 'string' ? body.socialLink2.trim() : '';
        const referralCode = typeof body.referralCode === 'string' ? body.referralCode.trim() : '';

        if (!env.RESEND_API_KEY?.trim()) {
          return jsonResponse({ ok: true, emailDelivered: false, emailChannel: 'none' });
        }

        const sendRes = await sendViaResend(env, {
          type: 'contact',
          name: fullName,
          email: authUser.email,
          subject: `Talent Unbound Registration: ${fullName} (${category})`,
          message: [
            `New Talent Unbound Creator Registration on www.grseirefugeesports.org`,
            `Full Name: ${fullName}`,
            `Email: ${authUser.email}`,
            `Category: ${category}`,
            `Social Link 1: ${socialLink1}`,
            `Social Link 2: ${socialLink2}`,
            ...(referralCode ? [`Referral Code: ${referralCode}`] : []),
            `Review & approve inside /admin -> Talent Unbound.`,
          ].join('\n'),
        });

        return jsonResponse({
          ok: true,
          emailDelivered: sendRes.ok,
          emailChannel: sendRes.ok ? 'resend' : 'error',
        });
      }

      if (url.pathname === '/api/talent/notify-approval' && request.method === 'POST') {
        const authUser = await verifySupabaseJwt(request.headers.get('Authorization'));
        if (!authUser || authUser.email !== FOUNDER_EMAIL) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON body.' }, 400);
        }
        const creatorEmail = typeof body.email === 'string' ? body.email.trim() : '';
        const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : 'Creator';
        const referralCode = typeof body.referralCode === 'string' ? body.referralCode.trim() : '';
        if (!isValidEmail(creatorEmail) || !env.RESEND_API_KEY?.trim()) {
          return jsonResponse({ ok: true, emailDelivered: false });
        }
        const fromAddress = stripHeaderNewlines(
          env.RESEND_FROM || env.SMTP_FROM || `GRSEI Website <${GENERAL_EMAIL}>`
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
            subject: 'Congratulations! Your GRSEI Talent Unbound Account Is Verified',
            text: [
              `Hello ${fullName},`,
              ``,
              `Great news! Your GRSEI Talent Unbound creator profile has been verified and approved.`,
              `Sign in at https://www.grseirefugeesports.org/talent-unbound to upload photos and videos.`,
              ...(referralCode ? [`Your friend invite code: ${referralCode}`] : []),
              ``,
              `GRSEI – Giharo Refugee Sports & Entertainment Initiative`,
            ].join('\n'),
          }),
        });
        return jsonResponse({ ok: true, emailDelivered: res.ok });
      }

      if (
        (url.pathname === '/api/newsletter' ||
          url.pathname === '/api/contact' ||
          url.pathname === '/api/partnership') &&
        request.method === 'POST'
      ) {
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
        }

        const spamErr = validateSpamChecks(body);
        if (spamErr) {
          return jsonResponse({ error: spamErr }, 400);
        }

        if (url.pathname === '/api/newsletter') {
          const rawName = typeof body.name === 'string' ? body.name.trim() : '';
          const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
          if (rawName.length > 120) {
            return jsonResponse({ error: 'Name must be 120 characters or fewer.' }, 400);
          }
          if (!isValidEmail(email)) {
            return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
          }

          if (!env.RESEND_API_KEY?.trim()) {
            return jsonResponse(
              {
                error:
                  'Email delivery service is not configured on Cloudflare yet. Please complete subscription via email below.',
                code: 'EMAIL_SERVICE_UNCONFIGURED',
              },
              503
            );
          }

          const sendRes = await sendViaResend(env, {
            type: 'newsletter',
            name: rawName || 'Newsletter Subscriber',
            email,
            subject: 'Newsletter Subscription',
            message: `New subscriber (${email}) opted in to receive GRSEI programme updates and stories.`,
          });

          if (!sendRes.ok) {
            return jsonResponse(
              {
                error: 'Could not deliver newsletter confirmation right now. Please try email below.',
                code: 'EMAIL_SERVICE_UNCONFIGURED',
              },
              502
            );
          }

          return jsonResponse(
            {
              ok: true,
              emailDelivered: true,
              emailChannel: 'resend',
            },
            201
          );
        }

        if (url.pathname === '/api/contact') {
          const name = typeof body.name === 'string' ? body.name.trim() : '';
          const email = typeof body.email === 'string' ? body.email.trim() : '';
          const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
          const message = typeof body.message === 'string' ? body.message.trim() : '';

          if (!name || name.length > 120) {
            return jsonResponse({ error: 'Please provide a valid name.' }, 400);
          }
          if (!isValidEmail(email)) {
            return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
          }
          if (!subject || subject.length > 200) {
            return jsonResponse({ error: 'Please provide a valid subject.' }, 400);
          }
          if (message.length < 10 || message.length > 5000) {
            return jsonResponse({ error: 'Message must be between 10 and 5000 characters.' }, 400);
          }

          if (!env.RESEND_API_KEY?.trim()) {
            return jsonResponse(
              {
                error:
                  'Direct web form email delivery is not configured on Cloudflare yet. Please send your message directly using the email button below.',
                code: 'EMAIL_SERVICE_UNCONFIGURED',
              },
              503
            );
          }

          const sendRes = await sendViaResend(env, {
            type: 'contact',
            name,
            email,
            subject,
            message,
          });

          if (!sendRes.ok) {
            return jsonResponse(
              {
                error: 'Could not deliver message right now. Please use the email button below.',
                code: 'EMAIL_SERVICE_UNCONFIGURED',
              },
              502
            );
          }

          return jsonResponse(
            {
              ok: true,
              emailDelivered: true,
              emailChannel: 'resend',
            },
            201
          );
        }

        if (url.pathname === '/api/partnership') {
          const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
          const organizationType =
            typeof body.organizationType === 'string' ? body.organizationType.trim() : 'Partner';
          const name = typeof body.name === 'string' ? body.name.trim() : '';
          const email = typeof body.email === 'string' ? body.email.trim() : '';
          const subject =
            typeof body.subject === 'string' ? body.subject.trim() : 'Partnership Inquiry';
          const message = typeof body.message === 'string' ? body.message.trim() : '';

          if (!organization || organization.length > 160) {
            return jsonResponse({ error: 'Please provide your organization name.' }, 400);
          }
          if (!name || name.length > 120) {
            return jsonResponse({ error: 'Please provide a contact person name.' }, 400);
          }
          if (!isValidEmail(email)) {
            return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
          }
          if (message.length < 15 || message.length > 6000) {
            return jsonResponse(
              { error: 'Partnership message must be between 15 and 6000 characters.' },
              400
            );
          }

          if (!env.RESEND_API_KEY?.trim()) {
            return jsonResponse(
              {
                error:
                  'Direct web form email delivery is not configured on Cloudflare yet. Please send your partnership inquiry using the email button below.',
                code: 'EMAIL_SERVICE_UNCONFIGURED',
              },
              503
            );
          }

          const sendRes = await sendViaResend(env, {
            type: 'partnership',
            name,
            email,
            organization,
            organizationType,
            subject,
            message,
          });

          if (!sendRes.ok) {
            return jsonResponse(
              {
                error:
                  'Could not deliver partnership inquiry right now. Please use the email button below.',
                code: 'EMAIL_SERVICE_UNCONFIGURED',
              },
              502
            );
          }

          return jsonResponse(
            {
              ok: true,
              emailDelivered: true,
              emailChannel: 'resend',
            },
            201
          );
        }
      }

      return jsonResponse(
        {
          error:
            'This server endpoint requires Node.js backend hosting (or BACKEND_URL configured in Cloudflare).',
          code: 'NODE_BACKEND_REQUIRED',
        },
        503
      );
    }

    return env.ASSETS.fetch(request);
  },
};
