# Talent Unbound — Global Android App Roadmap

**Product:** Talent Unbound  
**Tagline:** Talent Has No Borders.  
**Audience:** Global creators and audiences  
**Parent initiative:** GRSEI — Giharo Refugee Sports & Entertainment Initiative  
**Implementation branch:** `talent-unbound-android`

## Product direction

Build Talent Unbound as a reliable, creator-first global platform for discovering and sharing short-form creative work: music, dance, comedy, drama, poetry/spoken word, visual arts, sports/freestyle, and filmmaking.

The Android application must reuse the existing React/Vite, Supabase, and Cloudflare Worker capabilities where they are sound. The existing GRSEI website must remain stable; Android changes are developed on this isolated branch and reviewed before merging.

## Current implementation status (2026-12-24)

### Completed on `talent-unbound-android`

- Added Capacitor 9.2.1 configuration and native launch routing to `/talent-unbound`.
- Added a native API bridge so relative Worker/API calls from the Android WebView use the configured GRSEI production API origin.
- Added a GitHub Actions Android debug build with Java 21, Android SDK 36, TypeScript lint/type-check, Vite production build, Capacitor project generation/sync, Gradle APK assembly, and artifact upload.
- Latest observed run: [GitHub Actions run 51652002284](https://github.com/Kwizera123532/GRSEI-Refugee-Sports/actions/runs/51652002284), commit `37607ed1edd96dc3b55cfa0b4cf010cbbce9e4b9`; all 13 build/upload steps passed.
- Debug APK artifact: `talent-unbound-android-debug` (35,049,999 bytes; expires 2027-01-07). This is a debug/test APK, not a Play Store-signed release.
- New creator registrations default to `pending`; profile updates preserve existing approval status.
- Worker and Express upload/publish routes require an approved creator. Client flows fail closed and do not fall back to direct Supabase Storage uploads or direct post inserts.
- Public feed and creator directory expose only approved creators and posts belonging to approved creators.
- Admin creator approval, post moderation, and creator post deletion use authenticated backend routes; direct client-side Supabase moderation fallbacks have been removed.
- Added read-only Supabase diagnostics in `docs/TALENT_UNBOUND_SUPABASE_AUDIT.sql`, including schema, constraints, RLS, policies, grants, Storage bucket/object policies, triggers, and aggregate counts.

### Still required before public release

- Run the read-only SQL audit against the actual Supabase project and review the results. No live database schema or policy change has been made by this branch.
- Test real registration, email confirmation, sign-in, approval/rejection, upload, publish, public feed, and admin moderation against the deployed Worker and actual Supabase data.
- Confirm production Worker secrets/bindings and API origin, and verify CORS behavior from the Android WebView on a real device.
- Test playback, file picker, keyboard/back navigation, poor-network retry, upload interruption, accessibility, and different Android versions/devices.
- Review privacy policy, terms, community rules, reporting/blocking, age safeguards, and account deletion/export.
- Configure secure signing credentials and produce a signed release AAB/APK only after the above checks pass.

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

1. Obtain and review the Supabase SQL audit output before applying any migration or changing any policy.
2. Run end-to-end tests against the live Worker/Supabase environment, including approval enforcement and media upload.
3. Install the debug APK on real Android devices and test mobile-specific behavior.
4. Address any findings, rerun CI, then configure signing and produce a Play Store-ready AAB.
5. Keep the pull request in draft until database, security, and device checks are complete.
