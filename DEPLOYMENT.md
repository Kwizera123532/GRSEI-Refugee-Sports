# Deployment Guide for www.grseirefugeesports.org

## 1. Prerequisites
- Domain: `grseirefugeesports.org` (access to your domain registrar's DNS settings)
- Supabase project: `https://sppegdlvstfbhovhparh.supabase.co`
- Authorized admin user created in Supabase Authentication: `sebastien@grseirefugeesports.org`

## 2. Supabase Verification
1. Open **Supabase Dashboard → Authentication → Users** and verify `sebastien@grseirefugeesports.org` exists with a strong password.
2. Open **Authentication → URL Configuration** and add:
   - Site URL: `https://www.grseirefugeesports.org`
   - Redirect URLs: `https://www.grseirefugeesports.org/**`
3. Confirm RLS policies on `public.grsei_media`:
   - Public `SELECT` allowed where `published = true`.
   - `INSERT`, `UPDATE`, `DELETE` allowed only when `auth.jwt() ->> 'email' = 'sebastien@grseirefugeesports.org'`.
4. Confirm storage bucket `grsei-media` allows public read access and admin write/delete access.

## 3. Hosting Options

### Option A: Full-Stack Node Hosting (Recommended — supports Contact Inbox, CMS edits & ZIP export)
Recommended providers: **Render**, **Railway**, **Fly.io**, or **DigitalOcean App Platform**.
1. Upload your exported ZIP or connect your Git repository.
2. Set environment variables:
   - `NODE_ENV=production`
   - `APP_URL=https://www.grseirefugeesports.org`
   - `VITE_SUPABASE_URL=https://sppegdlvstfbhovhparh.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=sb_publishable_CNny01IpoucG7K_U2tGKpg_iLV75s4h`
   - `VITE_ADMIN_EMAIL=sebastien@grseirefugeesports.org`
   - Optional automatic form-to-email forwarding (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` or `RESEND_API_KEY`, plus `NOTIFY_EMAIL_TO=contact@grseirefugeesports.org,sebastien@grseirefugeesports.org`)
3. Build command: `npm install && npm run build`
4. Start command: `npm start`

### Option B: Static CDN Hosting (Vercel / Netlify / Cloudflare Pages)
1. Build command: `npm run build`
2. Output directory: `dist`
3. Configure SPA rewrite rule so all routes fall back to `/index.html`.
*(Note: Static hosting supports all public pages, donations, and Supabase gallery/admin media management; server-side form submission inbox requires Node hosting or serverless functions.)*

## 4. Connecting Your Domain (`grseirefugeesports.org`)
1. In your hosting provider's dashboard, add custom domains `grseirefugeesports.org` and `www.grseirefugeesports.org`.
2. In your domain registrar's DNS panel, add the A / ALIAS record (for `@`) and CNAME record (for `www`) provided by your host.
3. Wait for DNS propagation (usually 5–30 minutes) and verify automatic HTTPS/SSL is active.
