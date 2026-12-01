# GRSEI – Giharo Refugee Sports & Entertainment Initiative

Official web application and media management platform for **GRSEI – Giharo Refugee Sports & Entertainment Initiative** (Burundi Registration No. `730/43/P/CAB/2025`), founded by **Kwizera Sebastien**.

## Features
- **8 Complete Pages**: Home, About GRSEI, Our Programmes (6 pillars), Our Impact, Media Gallery, Partner With Us, Donate, and Contact.
- **Dynamic Supabase Media Gallery**: Reads published photos, videos, and YouTube links from `public.grsei_media` and storage bucket `grsei-media`.
- **Secure Admin Dashboard (`/admin`)**: Protected by Supabase Authentication (`sebastien@grseirefugeesports.org`) and Row Level Security. Supports photo/video upload, YouTube video linking, title/description/category editing, publish/unpublish toggles, media deletion, story/team/programme editing, and contact/partnership submission review.
- **Donation Architecture (`/donate`)**: Direct integration with the official BetterWorld campaign (*Hope Through Sports: Empower Refugee Youth*) plus configurable hosted payment provider slots.
- **SEO & Accessibility**: Dynamic titles, Open Graph & Twitter metadata, Schema.org NGO JSON-LD, `robots.txt`, `sitemap.xml`, and custom 404 page.

## Local Setup
1. Install Node.js 22+ and run `npm install`.
2. Copy `.env.example` to `.env` and confirm your Supabase public URL and publishable key.
3. Run development server on port 3000:
   ```bash
   npm run dev
   ```
4. Build and run production server:
   ```bash
   npm run build
   npm start
   ```
