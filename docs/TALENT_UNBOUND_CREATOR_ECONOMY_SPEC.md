# Talent Unbound — Creator Economy & Trust Specification

Status: product/engineering specification; not yet production payment functionality.
Owner: GRSEI
Audience: Global
Last updated: 2026-12-24

## Approved product decisions

- Platform revenue model: hybrid (advertising, subscriptions, gifts/tips, sponsorships/competitions).
- Platform/operator revenue owner: GRSEI.
- Creator advertising revenue share: 50% creator / 50% GRSEI, calculated on attributable net advertising revenue actually received by GRSEI after ad-network adjustments, invalid-traffic deductions, refunds/chargebacks and clearly disclosed taxes/fees where applicable.
- Creator withdrawal minimum: USD 100 in settled, withdrawable earnings.
- Payout schedule: monthly on the 25th. Creators must have at least USD 100 in settled earnings by the published monthly cut-off, complete required KYC, and have a supported verified payout destination. Failed/held payments roll forward; no payout is promised where the payment provider or local law does not support it.
- Creator gifts/Cadeaux: show the gift/support action on a creator's videos only when the creator has at least 1,000 genuine followers. Do not treat virtual coin purchases as cash revenue until a real payment provider confirms settlement and the accounting ledger records it.
- Onboarding: a new creator can register, complete a basic profile, publish and use standard creator features immediately after account/email security checks. GRSEI must not manually approve every new creator. The current branch now permits any creator who is not explicitly rejected to publish and appear in the public feed/directory; the legacy status enum is still present and needs a clean state-model migration after the Supabase audit.
- KYC: required when applying for monetization/payouts, and separately when requesting the verified badge. KYC approval is distinct from ordinary creator account access and content moderation.
- Verification tick: a separate application and human/provider review; it is not automatic merely because KYC for payouts passed.

## Account and moderation states

Replace the current approval-as-access model with separate concepts:
- Account state: active, restricted, suspended, deleted.
- Monetization/KYC state: not_started, submitted, under_review, verified, rejected, needs_resubmission.
- Verified badge state: none, pending, approved, rejected, revoked.
- Monetization state: not_eligible, eligible, pending_review, active, paused, rejected.

Active accounts can publish without waiting for GRSEI. Restricted/suspended accounts cannot publish or earn while the restriction applies. GRSEI retains reporting, rate limits, automated spam detection, content moderation, appeals and emergency suspension controls. Existing legacy creator records marked approved must be migrated deliberately; do not silently demote them.

## Global KYC requirements

Use a compliant identity-verification provider that explicitly supports the countries and document types in the launch market. The product should support government-issued identity documents accepted by that provider (for example passport, national identity card and driving licence where supported), document capture, liveness/selfie checks where required, sanctions/age checks where legally required, retry and appeal paths, and secure provider tokens/results.

Do not promise acceptance of literally every identity card/document worldwide: coverage varies by country, document type, sanctions and provider capability. Store the minimum necessary status/reference data; do not store raw ID images in ordinary app storage or expose them to GRSEI staff unless the provider's lawful workflow requires it. Publish retention, privacy, deletion and appeal rules before launch.

## Earnings and ledger

Use a dedicated, auditable, append-only financial ledger and immutable event identifiers. Never calculate cash earnings from client-side counters or editable profile metadata.

For eligible ad revenue:
1. Ingest verified ad-network settlement/report events server-side.
2. Attribute eligible revenue to the correct creator/video using provider-supported impression or revenue reporting.
3. Exclude invalid traffic, policy violations, unfilled impressions, refunds, chargebacks and unsettled estimates.
4. Allocate 50% to the creator and 50% to GRSEI.
5. Record the source event, currency, gross/net basis, adjustments, exchange rate, calculation version and ledger entries idempotently.
6. Show creators estimated versus settled earnings separately, with per-video and monthly statements.

A video view is not itself an ad impression and must never be represented as money earned. Do not invent revenue from view counts. Subscriptions, sponsorships and gifts require their own explicit allocation rules and transaction records; the 50/50 video-ad split must not silently be applied to every revenue type.

## Withdrawals

- Minimum request: USD 100 settled available balance.
- Scheduled payout date: the 25th of each month.
- Publish a monthly cut-off (recommended: the 20th, adjusted for weekends/bank holidays and provider processing).
- Validate KYC, account ownership, payout method, available balance, sanctions/legal requirements and fraud holds before creating a payout.
- Use provider idempotency keys; record pending, processing, paid, failed, returned and held states.
- Apply the approved 15% Talent Unbound platform service fee to the gross withdrawal request and itemize it prominently before confirmation; keep payment-provider/bank/FX charges separate. Failed or returned payments remain liabilities to the creator and roll forward, with fee reversals/reconciliation handled without double charging.
- Keep a complete audit trail and admin dual-control for manual adjustments. GRSEI must not be able to silently edit creator balances.

## Creator withdrawal service fee (approved 2026-12-24)

- Talent Unbound applies a **15% platform service fee to each creator withdrawal**. The fee is calculated on the gross withdrawal amount requested, then deducted before the payout is sent.
- Example: gross withdrawal USD 100.00; Talent Unbound service fee (15%) USD 15.00; creator receives USD 85.00. USD 200.00 becomes USD 170.00 net; USD 500.00 becomes USD 425.00 net.
- The USD 100 minimum refers to the creator's settled, available balance / gross withdrawal request before this service-fee deduction. The Wallet must show both the available gross balance and the estimated net payout.
- **Prominent disclosure is mandatory** in the Wallet earnings/withdrawal area and again on the withdrawal review/confirmation screen, before the creator confirms. Show a clear itemized breakdown: gross withdrawal, Talent Unbound platform service fee (15%), any separate payment-provider fee (if applicable), and final net payout.
- Do not display this deduction on every video or imply that it is a per-view charge. It may be kept out of video cards/feed, but it must never be concealed from creators at the point where it affects their money. Include the same itemization in withdrawal receipts and payout history.
- Payment-provider / bank / FX / intermediary charges are separate from the 15% platform service fee. Identify them separately, disclose them before confirmation when known, and never silently merge them into the platform fee.
- The fee must be calculated server-side from the gross withdrawal amount using decimal-safe currency arithmetic, recorded as its own immutable ledger entry, and included in the idempotent payout record. The client must not calculate or decide the authoritative fee.
- If a payout fails or is returned, preserve the creator's entitlement and reverse/reconcile the relevant fee and payout ledger entries according to the published refund policy; do not charge the fee twice on retry.
- Publish the fee, calculation basis, examples, effective date, tax treatment and any future changes in the Creator Monetization Agreement and withdrawal terms before enabling real payouts.

## Gifts / Cadeaux

- Gift action is visible on creator videos only if the server-calculated genuine follower count is at least 1,000.
- Enforce this rule server-side for both display data and gift purchase/send endpoints; hiding a button in the UI is not security.
- Show a clear price and creator/GRSEI allocation before purchase.
- Use a real supported payment provider for purchased gifts. Credit a creator only after confirmed settlement; refunds and chargebacks must reverse the relevant ledger entries.
- Existing virtual coins/diamonds and live gifts are not equivalent to a cash withdrawal system. Audit and migrate them before enabling cash-out.

## Genuine view counting

Current implementation is not production-grade: the client calls an unauthenticated view endpoint, and the Worker increments one shared per-post counter on each request. It does not deduplicate viewers and is vulnerable to refreshes, automation and concurrent updates.

Required design:
- Record view events server-side only after the video is visible/playing in the foreground for a defined minimum (initial proposal: 2 continuous seconds).
- Deduplicate by post plus a stable authenticated viewer ID, or a signed first-party anonymous viewer token; enforce one qualified view per viewer/post per 24-hour window.
- Add database uniqueness/atomicity, rate limiting, bot/fraud heuristics and replay protection. Do not rely on IP alone, since shared networks and VPNs are common.
- Keep raw events and aggregate counts separately; use atomic database functions/transactions for counters.
- Display the server-confirmed count and label estimates/updates honestly. Never fabricate or increment optimistically on refresh.
- Exclude creator self-views and suspicious/invalid traffic from monetization eligibility and ad revenue attribution. Retain privacy-safe audit data under a published retention policy.


## Creator Program eligibility and live progress (founder-approved 2026-12-24)

### Entry requirements

A creator becomes **eligible to apply** for the Talent Unbound Creator Program only when both thresholds are met:
- At least **10,000 genuine followers** on the creator's account.
- At least **150,000 qualified genuine views during the preceding rolling 60 days** (the product's two-month qualification window).

Both thresholds must be satisfied at the same eligibility check. The view threshold counts only videos whose uploaded/processed duration is **60 seconds or longer**. A qualifying view is a unique, server-validated view event under the genuine-view rules below; the video does not need to be watched to completion, but the viewer must meet the qualified-view threshold and anti-abuse checks. Shorter videos do not contribute to the 150,000-view Creator Program threshold. Replays, refreshes, creator self-views, bot traffic, purchased/farmed engagement and duplicate events do not count.

The 60-day window is rolling, not a lifetime total or a calendar-month reset. The server calculates the eligible view total from timestamps in the current window. The creator must keep meeting the thresholds until the application is submitted and reviewed; progress can decrease when older views leave the rolling window or invalid traffic is removed.

### Creator Studio live progress counter

Show an always-accessible Creator Program progress panel in Creator Studio with:
- Genuine followers: current verified count / 10,000.
- Qualified views on videos at least 60 seconds long: rolling 60-day verified count / 150,000.
- Remaining amount for each threshold, eligibility state, and the 60-day window dates / countdown context.
- Last server verification/update time and a clear pending-review state when fraud checks are still running.
- A clear explanation that estimated or under-review activity is not yet included in the verified total.

The counter must use server-authoritative aggregates and update near-real-time through the app's realtime channel or a safe refresh fallback. Do not increment it optimistically from client events. It must not promise a fixed second-by-second update if the backend/provider has not confirmed the event.

### After thresholds are reached

Reaching the two numerical thresholds changes the state to **Eligible to apply**; it does not automatically bypass identity, legal, policy or payment checks. The creator can submit the Creator Program application, accept the current Creator Monetization Agreement, complete KYC, and provide a supported verified payout destination. GRSEI's authorized review team can approve, reject or request more information for the monetization program. This review is separate from ordinary account signup and publishing, which remain open to creators who are not restricted or suspended.

### Genuine engagement and likes

- Likes are genuine only when created by an authenticated, non-suspended account through the authorized server endpoint and pass rate-limit, duplicate and abuse checks.
- Enforce one active like per account per post (toggle/unlike must be an auditable state change); do not allow clients to submit arbitrary like totals.
- Exclude bot/farm/compromised accounts and suspicious coordinated activity from trust and monetization analytics. Likes do not substitute for the 10,000-follower or 150,000-qualified-view requirements.
- Follower relationships must be real account-to-account follow records. Do not create fake user accounts or fake follow relationships to inflate any creator's eligibility.

### GRSEI official-account-only follower adjustment

The founder authorizes a narrowly scoped admin function to set or reconcile the displayed follower total for the **single verified official GRSEI account only**. Implement this as a server-side, role-protected action with an immutable audit record (admin identity, official account ID, previous value, new value, timestamp and reason). The target account ID must be pinned in server configuration/database ownership records; the client must not choose an arbitrary target. Reject the operation for every other account, including other GRSEI staff/creator accounts. Never create fake user accounts or fake follow relationships through this adjustment. Admin-adjusted display totals must be separately identified in analytics and **must not count as genuine followers for Creator Program eligibility, gifts, monetization, ranking or fraud scoring**. Genuine follower counts remain based on real follow relationships. This tool is not exposed to creators and is not a general follower-editing permission.

### Data model and security requirements

- Store qualifying view events with post ID, creator ID, viewer identity/token, event timestamp, video duration snapshot, qualification decision and fraud/risk outcome.
- Enforce deduplication and rate limits server-side and aggregate only valid events from videos with duration >= 60 seconds.
- Store follower relationships as unique authenticated edges and derive genuine counts from those edges or reconciled server-side aggregates.
- Record likes as unique account/post state, with server-side authorization and anti-abuse checks.
- Add append-only audit events for admin-only official GRSEI follower adjustments; use least-privilege role checks and server-side allowlisting.
- Keep pending, valid, invalidated and appealed engagement states distinct so fraud review can remove invalid activity and the progress counter can recalculate safely.
- Do not use client-supplied counts, user-editable metadata, IP-only identity or admin-adjusted display totals as proof of eligibility.

## Launch dependencies / release gates

1. Run and review `docs/TALENT_UNBOUND_SUPABASE_AUDIT.sql` against the real Supabase project. Confirm schema, RLS, grants, Storage policies and triggers before any migration.
2. Design and review versioned SQL migrations for creator account states, KYC references, monetization applications, view events/deduplication, gift eligibility, ad settlements, earnings ledger and payout records.
3. Select and contract a KYC provider and payment/payout provider that support GRSEI's legal entity, bank account, countries and currencies. Verify onboarding, fees, tax reporting, sanctions and chargeback rules.
4. Confirm ad-network eligibility and server-side reporting/settlement APIs. Do not activate revenue sharing before the provider supports auditable attribution and GRSEI is approved for monetization.
5. Implement admin review, creator statements, fraud queues, disputes, appeals, payout reconciliation and security logging.
6. Test load, concurrent views, duplicate events, chargebacks, failed payouts, KYC rejection/retry and abuse at scale.
7. Update terms, privacy, community standards, age-safety, creator monetization agreement and Play Store disclosures.
8. Keep payments disabled until end-to-end sandbox and production verification passes.

## Current repository findings

- The latest branch changes the Worker, Express fallback, creator portal, public feed/directory and Supabase feed fallback so `pending` creators can publish and appear immediately; only `rejected` creators are blocked. The legacy `pending/approved/rejected` status vocabulary remains and should be replaced by separate account/moderation/KYC/verification/monetization states after the live schema audit.
- Existing creator-economy endpoints store verification/monetization requests in the general submissions table. They are not a complete KYC, ad-revenue, payout or financial-ledger implementation.
- Existing gifts use an internal coin/diamond ledger and live-room events. This is not yet a compliant cash gift/payout system and the 1,000-follower video gift gate is not enforced end-to-end.
- Existing view endpoint increments a shared count without unique-viewer deduplication. It must be replaced before views can determine monetization or earnings.
- Supabase schema/RLS has not yet been verified. No production schema or policy changes are authorized by this specification.
- The Android debug build passing does not establish payment, KYC, view integrity, load capacity or Play Store release readiness.
