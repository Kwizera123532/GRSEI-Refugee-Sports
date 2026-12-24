# Talent Unbound — Global Android App Roadmap

**Product:** Talent Unbound  
**Tagline:** Talent Has No Borders.  
**Audience:** Global creators and audiences  
**Parent initiative:** GRSEI — Giharo Refugee Sports & Entertainment Initiative  
**Implementation branch:** `talent-unbound-android`

## Product direction

Build Talent Unbound as a reliable, creator-first global platform for discovering and sharing short-form creative work: music, dance, comedy, drama, poetry/spoken word, visual arts, sports/freestyle, and filmmaking.

The Android application must reuse the existing React/Vite, Supabase, and Cloudflare Worker capabilities where they are sound. The existing GRSEI website must remain stable; Android changes are developed on this isolated branch and reviewed before merging.

## Existing repository findings (initial code inspection)

- React 19 + Vite 8 application.
- Supabase JS client and authentication integration already exist.
- Talent Unbound UI is implemented in `src/components/TalentSocialApp.tsx`.
- Creator upload/dashboard UI exists in `src/components/TalentCreatorPortal.tsx`.
- Shared Talent data access is in `src/lib/talentSupabase.ts`.
- The Cloudflare Worker contains Talent API routes and uses Supabase service credentials from Worker environment bindings.
- PWA support is configured through `vite-plugin-pwa` in `vite.config.ts`.
- `package.json` does not currently declare Capacitor packages; a native Android project has not yet been verified.
- Existing code references Supabase tables `talent_creators` and `talent_posts`; the admin UI itself contains a warning that the required SQL migration may not have been applied. Database schema and deployed environment must be verified before launch.
- Existing creator upload logic has a 50 MB video file limit in the portal. The current platform's short-video duration rules and storage path must be reviewed before changing limits.

## Target application experience

1. **Discovery:** full-screen vertical video feed, swipe navigation, playback controls, captions, creator attribution, and category/language discovery.
2. **Creator identity:** profiles, bios, creator categories, follow graph, public portfolio, and account settings.
3. **Publishing:** resilient upload flow, progress, validation, retry handling, captions, thumbnails, and clear publishing status.
4. **Engagement:** likes, comments, saves, shares, follows, and notifications.
5. **Community:** messaging and live experiences only after access controls, abuse reporting, and moderation requirements are verified.
6. **Creator Studio:** creator statistics and transparent eligibility information. No earnings or payouts should be promised until a real, compliant payment system is implemented.
7. **Administration:** moderation queues, report handling, account actions, audit trail, and operational visibility.

## Global launch requirements

- Internationalization-ready strings; launch English first, with language selection designed for future French, Swahili, and Kirundi support.
- Locale-aware dates, numbers, and time zones.
- Accessible contrast, scalable text, screen-reader labels, and usable touch targets.
- Efficient video delivery, adaptive playback where supported, thumbnail-first loading, pagination, and low-bandwidth resilience.
- Privacy-by-design, data minimization, account deletion/export process, clear privacy and community rules.
- Age-appropriate protections and stricter defaults for minors; no unrestricted direct messaging for minors.
- Reporting, blocking, moderation escalation, spam/rate limiting, and content review workflows.
- Secure authentication/session handling; never ship Supabase service-role/secret keys in the Android app.
- Crash/error monitoring and release/version management before public distribution.

## Delivery phases

### Phase 0 — Audit and safety baseline
- Verify current routes, data contracts, SQL migrations, Supabase RLS/storage policies, Worker bindings, upload validation, and moderation controls.
- Identify any production-breaking risks and document required environment changes.
- Confirm the deployed web app continues to build before native integration.

### Phase 1 — Android foundation
- Add Capacitor with Android platform support on this branch.
- Configure application ID, display name, icons/splash assets, status/navigation bars, deep links, and production server origin strategy.
- Preserve the web/PWA build and avoid exposing server-only secrets in the client bundle.
- Add a repeatable Android build workflow and document local Android Studio requirements.

### Phase 2 — Mobile experience
- Tune responsive layouts for phones and tablets.
- Implement/verify vertical feed behavior, playback lifecycle, upload progress, keyboard handling, back navigation, safe areas, and network recovery.
- Test on a range of Android screen sizes and Android versions.

### Phase 3 — Trust, performance, and quality
- Complete moderation/report/block flows and privacy/age-safety review.
- Test RLS and authorization for every user-generated action.
- Test large/slow uploads, interrupted networks, feed pagination, and playback performance.
- Add automated checks and a documented release checklist.

### Phase 4 — Controlled release
- Produce signed Android App Bundle (AAB) for Google Play and APK for direct testing when signing credentials are configured securely.
- Complete Play Store listing, privacy/data-safety declarations, content rating, support contact, and review requirements.
- Roll out gradually and monitor crashes, abuse reports, retention, and performance.

## Definition of done

The Android app is not considered launch-ready merely because an APK builds. Release requires verified production database schema and policies, tested authentication and media flows, effective safety/moderation, privacy disclosures, stable playback on real devices, and a reproducible signed release process.

## Immediate next engineering tasks

1. Finish repository audit and locate all SQL migrations/schema definitions.
2. Verify the current Supabase project has the required tables, indexes, RLS policies, and storage policies without exposing secrets.
3. Trace the existing upload path end-to-end (client → Worker/API → Supabase Storage → feed).
4. Confirm route entry and the canonical production URL for the Talent Unbound experience.
5. Only then add Capacitor configuration and Android platform files.
