# Talent Unbound production completion — verified blockers

This document is an implementation gate, not a claim that the listed integrations are complete.

## Repository facts verified before this branch

- The current application uses Supabase JS in `src/lib/talentSupabase.ts`; it is not currently a Firebase Auth + Firestore application.
- The Express server persists Talent Unbound creators, posts, chat/social state and the financial ledger in JSON files under `.data` (`server.ts`). This is not a durable multi-instance production database.
- The current LIVE UI acquires a local camera stream with `getUserMedia`; repository inspection did not establish a configured multi-viewer WebRTC/SFU provider.
- Upload and post creation exist, but production-grade transcoding/CDN processing was not established by source inspection.
- Android builds are produced by GitHub Actions. A previous successful run produced an unsigned release artifact because signing secrets were not configured.
- The 15% platform withdrawal fee calculation and financial-integrity helper tests exist in `server/securityCore.ts` and `scripts/security-integrity-tests.ts`.

## Work started in this branch

- Added `npm run test:security` to execute the existing security/financial integrity tests.
- Added TypeScript and security test gates before the Android build.
- Release tags now fail closed unless all four Android signing secrets exist.
- Release APK/AAB compilation and AAB artifact upload are skipped when no signing key is configured; unsigned release files are no longer labelled as official Play Store artifacts.
- CI also runs on `production-hardening/**` branches so this work can be tested before merge.

## Required external configuration — do not commit secrets

### Firebase

Required before a safe Firebase Auth / Firestore migration:
- Firebase project ID and confirmation that the project is owned/controlled by the app owner.
- Android app registration for package `org.grsei.talentunbound` (or an approved new independent package ID).
- Firebase Web App configuration (public client config only).
- Authentication providers to enable (email/password, Google, etc.).
- Firestore database region.
- Admin SDK service account credentials stored only as GitHub/hosting secrets, never in source control.
- Agreed migration plan from current Supabase and JSON records; do not run dual writes without reconciliation/idempotency.

### LIVE

Choose a streaming provider (e.g. LiveKit Cloud or another WebRTC SFU). Required:
- Provider project/URL.
- Server API key and secret stored server-side only.
- Token endpoint configuration.
- TURN/network configuration if required.
- Mobile-device tests with two or more independent viewer devices.

### Video storage and processing

Choose a managed service (e.g. Cloudflare Stream or Mux) or an explicitly designed object-storage + transcoding pipeline. Required:
- Account and storage/streaming namespace.
- Server-only API token.
- Webhook signing secret.
- Upload size/type limits and retention policy.
- Playback domain/CDN and thumbnail/transcode settings.

### Payments and payouts

Select a provider that supports the intended creator payout countries/currencies and complete its onboarding/KYC requirements. Required:
- Provider account and supported payout methods.
- Server-only API credentials and webhook signing secret.
- Currency, minimum withdrawal and fee rules.
- Refund, chargeback, dispute and reconciliation policy.
- Explicit ledger rules for pending, available, reversed and paid balances.

Never let a client set wallet balances or mark a payout completed. Provider webhooks must be signature-verified and idempotent.

### Android release

Configure GitHub Actions secrets:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Keep a secure offline backup of the keystore. Never send the keystore or passwords in chat.

## Mandatory acceptance tests before production sign-off

- Firestore rules emulator tests: guest, owner, other user, moderator and admin; deny by default.
- Authentication tests: guest browsing, protected action, session expiry, logout and account deletion.
- Multi-instance persistence/restart tests for profiles, posts, comments, inbox and financial ledger.
- LIVE: host plus at least two remote viewers, reconnect, mute, end-room, moderator and abuse flows.
- Media: upload interruption/resume, invalid MIME, size limit, processing failure, thumbnail, adaptive playback and CDN delivery.
- Wallet: client tampering denied, duplicate webhook idempotency, fee math, pending-to-paid transitions, failed payout and reconciliation.
- Settings and Inbox: persistence across devices, realtime updates, blocked users and privacy restrictions.
- Analytics: all metrics derived from verified events; remove seeded/demo metrics from production.
- Android: signed APK and AAB verified with `apksigner` / Play bundle tooling; install, upgrade, permissions, background/foreground and real-device regression tests.

## Release rule

Do not call this production complete until all external dependencies are configured, automated tests pass, provider webhooks are verified, the production database rules are deployed, and real-device tests are recorded. A successful web build or APK compilation alone is not production verification.
