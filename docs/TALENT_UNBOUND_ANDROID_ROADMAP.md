# Talent Unbound — Global Android App Roadmap

**Product:** Talent Unbound  
**Tagline:** Talent Has No Borders.  
**Audience:** Global creators and audiences  
**Parent initiative:** GRSEI — Giharo Refugee Sports & Entertainment Initiative  
**Implementation branch:** `talent-unbound-android`

## Product direction

Build Talent Unbound as a reliable, creator-first global platform for discovering and sharing short-form creative work: music, dance, comedy, drama, poetry/spoken word, visual arts, sports/freestyle, and filmmaking.

The Android application must reuse the existing React/Vite, Supabase, and Cloudflare Worker capabilities where they are sound. The existing GRSEI website must remain stable; Android changes are developed on this isolated branch and reviewed before merging.

## Approved creator-economy decisions (2026-12-24)

See [Creator Economy & Trust Specification](TALENT_UNBOUND_CREATOR_ECONOMY_SPEC.md) for the full implementation contract.

- Revenue model: hybrid — advertising, subscriptions, gifts/tips, sponsorships and competitions.
- GRSEI owns platform revenue and operations.
- Video advertising revenue share: 50% creator / 50% GRSEI, calculated only from attributable net ad revenue actually settled and received, not from views alone.
- Minimum creator withdrawal: USD 100 in settled available earnings (gross request before the withdrawal service-fee deduction).
- Approved withdrawal fee: 15% Talent Unbound platform service fee deducted from each gross withdrawal; show the gross amount, 15% fee, any separate provider charges, and net payout prominently in Wallet and before confirmation. Example: USD 100 gross → USD 15 service fee → USD 85 net.
- Payout schedule: monthly on the 25th, subject to a published cut-off, completed KYC, supported payout method, compliance checks and successful provider processing.
- Creators can register, use the platform and publish immediately after basic account security checks; GRSEI must not manually approve every new creator.
- KYC is required when applying for monetization/payouts or requesting the verified tick. KYC approval and verified-badge approval are separate decisions.
- The Cadeaux/gift action appears on creator videos only once the server-confirmed genuine follower count reaches 1,000. The rule must also be enforced by the API.
- Views must be genuine, server-recorded, deduplicated and protected against bots/replay/refresh inflation.


### Creator Program entry and progress

- Entry thresholds: 10,000 genuine followers and 150,000 qualified genuine views during the preceding rolling 60 days.
- Only videos with a processed duration of at least 60 seconds contribute views to this program threshold; shorter videos do not count toward the 150,000.
- Count only unique, server-validated views; exclude bots, duplicate/replay/refresh events, creator self-views and invalid traffic. Do not require a full video completion; use the defined qualified-view event and anti-abuse rules.
- Creator Studio must show a near-real-time server-backed progress counter for genuine followers and qualifying rolling 60-day views, with remaining amounts, window dates, last update and pending-review explanation.
- Meeting thresholds means eligible to apply, not automatic monetization. Creator must accept the agreement, pass KYC, add a supported verified payout destination and pass program review. Ordinary signup/publishing remains immediate.
- Likes must be server-authorized, one active like per account/post, and protected against bots/farms. Likes do not replace either eligibility threshold.
- Only the verified official GRSEI account may receive a founder/admin follower-count adjustment, through a server-side allowlisted and audited action. It must never create fake accounts/follow edges and adjusted display totals must not count toward genuine follower eligibility, gifts or monetization. No other creator account can be manually adjusted.

## Current implementation status (2026-12-24)

### Completed on `talent-unbound-android`

- Added Capacitor 9.2.1 configuration and native launch routing to `/talent-unbound`.
- Added a native API bridge so relative Worker/API calls from the Android WebView use the configured GRSEI production API origin.
- Added a GitHub Actions Android debug build with Java 21, Android SDK 36, TypeScript lint/type-check, Vite production build, Capacitor project generation/sync, Gradle debug APK assembly, and artifact upload.
- Earlier successful run: [GitHub Actions run 51652002284](https://github.com/Kwizera123532/GRSEI-Refugee-Sports/actions/runs/51652002284), commit `37607ed1edd96dc3b55cfa0b4cf010cbbce9e4b9`; all 13 build/upload steps passed.
- Debug APK artifact: `talent-unbound-android-debug` (35,049,999 bytes; expires 2027-01-07). This is a debug/test APK, not a Play Store-signed release.
- Registration records may retain the legacy `pending` status, but the latest branch now allows any non-rejected creator to upload, publish and appear in the public feed/directory immediately. Explicitly rejected creators remain blocked. The legacy status vocabulary still needs to be separated into account/moderation/KYC/verification/monetization states after the live database audit.
- Admin creator approval, post moderation, and creator post deletion use authenticated backend routes; direct client-side Supabase moderation fallbacks were removed.
- Added read-only Supabase diagnostics in `docs/TALENT_UNBOUND_SUPABASE_AUDIT.sql`, including schema, constraints, RLS, policies, grants, Storage bucket/object policies, triggers, and aggregate counts.
- Added this creator-economy specification. It documents the approved revenue split, payout threshold/date, KYC separation, 1,000-follower gift gate, view integrity, financial ledger, and release dependencies.

### Important findings / gaps

- The latest branch no longer requires manual approval before publishing: pending creators are active unless explicitly rejected. The old status enum still mixes onboarding and moderation concepts; replace it with distinct account, moderation, KYC, verification and monetization states after the Supabase audit. Do not mark every account as monetized or verified.
- Current public feed and directory expose only approved creators. They must be changed to show active creators while respecting restricted/suspended states.
- Current view endpoint increments a shared per-post counter on each unauthenticated request and does not deduplicate viewers. It is not a genuine or monetization-safe view counter.
- Current monetization/verification requests are stored in the general submissions table; they are not a complete KYC, ad-revenue attribution, financial ledger or payout implementation.
- Current gifts use internal coins/diamonds and live-room events. This is not a settled cash gifting system, and the 1,000-follower video gift gate is not enforced end-to-end.
- Supabase schema/RLS has not yet been verified. No production schema or policy changes have been made by this branch.
- Android debug build success does not establish payment, KYC, view integrity, load capacity or Play Store release readiness.

## Target application experience

1. **Discovery:** full-screen vertical video feed, swipe navigation, playback controls, captions, creator attribution, and category/language discovery.
2. **Creator identity:** profiles, bios, creator categories, follow graph, public portfolio, and account settings.
3. **Publishing:** resilient upload flow, progress, validation, retry handling, captions, thumbnails, and clear publishing status.
4. **Engagement:** likes, comments, saves, shares, follows, notifications, and genuine view statistics.
5. **Community:** messaging and live experiences with access controls, abuse reporting and moderation.
6. **Creator Studio:** estimated versus settled earnings, per-video ad statements, KYC/verification status, $100 withdrawal threshold and payout history.
7. **Administration:** moderation queues, report handling, KYC/monetization review, fraud queues, payout reconciliation, account actions and audit trail.

## Global launch requirements

- Internationalization-ready strings; launch English first, with language selection designed for future French, Swahili and Kirundi support.
- Locale-aware dates, numbers and time zones.
- Accessible contrast, scalable text, screen-reader labels and usable touch targets.
- Efficient video delivery, adaptive playback where supported, thumbnail-first loading, pagination and low-bandwidth resilience.
- Privacy-by-design, data minimization, account deletion/export process, clear privacy and community rules.
- Age-appropriate protections and stricter defaults for minors; no unrestricted direct messaging for minors.
- Reporting, blocking, moderation escalation, spam/rate limiting and content review workflows.
- Secure authentication/session handling; never ship Supabase service-role/secret keys in the Android app.
- Crash/error monitoring and release/version management before public distribution.

## Immediate engineering sequence

1. Obtain and review the read-only Supabase audit output before applying migrations or changing policies.
2. Design versioned migrations for account states, KYC references, monetization applications, unique view events, gift eligibility, ad settlements, earnings ledger and payout records.
3. Refactor instant creator onboarding and publishing across Worker, Express fallback, portal, public feed and admin moderation. Keep suspended/restricted controls server-side.
4. Replace the unauthenticated increment-only view endpoint with qualified, deduplicated, atomic server-side view events and fraud controls.
5. Select KYC, ad monetization and payout providers that support GRSEI's legal entity, bank account, countries and currencies. Verify legal and provider requirements before activation.
6. Implement server-side 1,000-follower gift eligibility, real payment settlement, ledger entries, refund/chargeback handling and creator statements.
7. Implement the 50/50 video-ad revenue split only from attributable net revenue confirmed by the ad provider; implement $100 minimum withdrawals and the monthly 25th payout workflow with idempotent reconciliation.
8. Test concurrency/load, authentication, abuse, KYC retry, duplicate events, chargebacks, failed payouts and real Android devices.
9. Keep payments disabled until database, provider, compliance, sandbox and production end-to-end checks pass; then configure signing and produce a Play Store-ready AAB.

## Definition of done

The Android app is not launch-ready merely because an APK builds. Release requires verified production database schema and policies, instant onboarding with effective moderation, genuine view accounting, compliant KYC, real settled revenue attribution, reconciled payout workflows, privacy disclosures, stable playback on real devices, and a reproducible signed release process.
