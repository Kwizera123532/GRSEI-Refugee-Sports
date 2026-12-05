import React from 'react';
import { Link } from 'react-router-dom';
import { Download, Globe, Server, ShieldCheck, ArrowRight } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';

export function DeploymentPage() {
  return (
    <>
      <SeoHead
        title="Setup & Domain Deployment Guide | GRSEI"
        description="Complete instructions to configure Supabase, export source code, and publish the GRSEI website to grseirefugeesports.org."
      />

      <section className="relative overflow-hidden bg-gradient-to-br from-[#040914] via-[#07152B] to-[#0B2245] text-white py-16 sm:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              Technical Documentation
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              Setup &amp; Domain Publishing Guide
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              Step-by-step instructions to export your GRSEI project, verify Supabase authentication and storage rules, and connect your custom domain <span className="font-mono text-white">www.grseirefugeesports.org</span>.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href="/api/export-static-zip"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Cloudflare Static ZIP (dist)</span>
              </a>
              <a
                href="/api/export-zip"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Full Source ZIP</span>
              </a>
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-white/25 rounded-lg hover:bg-white/10 transition-colors"
              >
                <span>Go to Admin Dashboard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-[#050B14]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
              <h2 className="font-serif text-2xl font-semibold text-white">
                1. Local Setup &amp; Environment Variables
              </h2>
            </div>
            <ol className="list-decimal list-inside space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <li>Download and unzip the project archive using the button above.</li>
              <li>Run <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">npm install</code> in the project root directory.</li>
              <li>Copy <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">.env.example</code> to <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">.env</code> and confirm <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> and <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> match your Supabase project.</li>
              <li>Start development with <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">npm run dev</code> or build for production with <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">npm run build &amp;&amp; npm start</code>.</li>
            </ol>
          </div>

          <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
              <h2 className="font-serif text-2xl font-semibold text-white">
                2. Supabase Security &amp; Admin Checklist
              </h2>
            </div>
            <ul className="list-disc list-inside space-y-2 text-sm text-slate-300 leading-relaxed">
              <li>Ensure <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">sebastien@grseirefugeesports.org</code> is created as a confirmed user under <strong className="text-white">Supabase → Authentication → Users</strong>.</li>
              <li>Confirm public <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">SELECT</code> RLS on <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">public.grsei_media</code> allows <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">published = true</code>, and write policies restrict <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">INSERT / UPDATE / DELETE</code> strictly to <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">auth.jwt() -&gt;&gt; &apos;email&apos; = &apos;sebastien@grseirefugeesports.org&apos;</code>.</li>
              <li>Ensure storage bucket <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">grsei-media</code> allows public reads and admin-only uploads/deletions.</li>
            </ul>
          </div>

          <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-sky-400" aria-hidden="true" />
              <h2 className="font-serif text-2xl font-semibold text-white">
                3. Publishing to www.grseirefugeesports.org
              </h2>
            </div>
            <ol className="list-decimal list-inside space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <li><strong className="text-white">Option A — Cloudflare Pages Direct Upload (Frontend Only):</strong> Download the <strong className="text-white">Cloudflare Static ZIP (dist)</strong> above (already compiled with no TypeScript files), go to <strong className="text-white">Cloudflare Dashboard → Workers &amp; Pages → Create → Pages → Upload assets</strong>, and upload that ZIP directly, then connect <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">grseirefugeesports.org</code> under Custom Domains. (Note: Static hosting runs Supabase, GlobalGiving donation links, and all pages, while Gmail SMTP email relay requires Node hosting below.)</li>
              <li><strong className="text-white">Option B — Full Node.js Hosting (Recommended for Contact/Newsletter Emails + CMS):</strong> Upload the <strong className="text-white">Full Source ZIP</strong> to GitHub and deploy on Render, Railway, or a VPS (<code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">npm install &amp;&amp; npm run build</code> and start command <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">npm start</code>) with your SMTP and Supabase environment variables, then point Cloudflare DNS (<code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">@</code> and <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">www</code>) to that host.</li>
              <li><strong className="text-white">Verify HTTPS &amp; Supabase Redirect URLs:</strong> Once SSL is active, add <code className="font-mono bg-[#071122] text-sky-300 border border-white/10 px-1.5 py-0.5 rounded">https://www.grseirefugeesports.org</code> to <strong className="text-white">Supabase → Authentication → URL Configuration → Site URL</strong>.</li>
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
