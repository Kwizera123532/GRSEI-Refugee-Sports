# Talent Unbound — Revenue & Creator Payout Model

Status: product decision recorded; implementation design only
Owner: GRSEI — Giharo Refugee Sports & Entertainment Initiative
Audience: Global
Product promise: Talent Has No Borders

## 1. Decisions confirmed

- Revenue model: **Hybrid**.
- Creator payouts: **Threshold-based**. A creator becomes eligible to request/receive a payout only after their payable balance reaches a configured minimum.
- Platform owner and recipient of platform revenue: **GRSEI**.
- Creator earnings must be accounted for separately from GRSEI revenue. Gross receipts are not the same as GRSEI's net income.

## 2. Revenue streams

1. **Subscriptions** — optional paid digital membership tiers and benefits.
2. **Advertising** — advertising inventory and eligible ad-network revenue.
3. **Fan gifts and tips** — fans purchase virtual currency and send gifts/tips to creators. A disclosed platform fee may be retained by GRSEI; the creator's share is recorded as a liability until paid.
4. **Sponsorships and competitions** — brand campaigns, sponsored challenges, creator partnerships and event sponsorships.

All prices, commission rates, creator shares, tax handling and eligible countries must be configurable and approved before live launch. Do not hard-code a creator percentage or promise a payout amount before these decisions are approved.

## 3. Accounting model

Maintain separate, auditable ledgers:

- **Platform ledger (GRSEI):** gross receipts, payment-provider fees, taxes/refunds/chargebacks, sponsorship income, advertising income, platform fees and net platform revenue.
- **Creator ledger:** pending earnings, available earnings, payout requests, paid payouts, reversals and holds.
- **Fan wallet ledger:** paid coin purchases, promotional coins, gift debits, and any reversals. Paid and promotional coin balances must remain distinguishable.

Each financial event must have a unique idempotency key and immutable reference to its source transaction. Never calculate cash balances from UI state or from client-submitted amounts.

Suggested creator balance states:
- pending: gift/campaign amount awaiting settlement, fraud checks or refund window.
- available: cleared amount eligible toward the configured payout threshold.
- requested: included in an open payout request and temporarily reserved.
- paid: confirmed as sent by the payout provider/finance operator.
- held / reversed: disputed, refunded, charged back or otherwise not payable.

The ledger must be append-only. Corrections use compensating entries; never silently overwrite a settled financial record.

## 4. Threshold payout rules

- The minimum payout threshold is **not yet selected**. Keep it as a GRSEI-controlled setting; do not activate payouts with an invented amount.
- Define eligible balance as cleared available earnings, not pending earnings or unconverted diamonds.
- A payout request must be rejected if the creator is not approved/eligible, has an unresolved compliance hold, has insufficient available balance, or has another open request that would double-reserve funds.
- On request, atomically reserve the requested amount. Release the reserve only on rejection/cancellation; mark paid only after confirmed payout.
- Record creator identity, payout destination, currency, amount, exchange rate (if any), fees, operator, timestamps, provider reference and status transitions.
- Require finance/admin review and an auditable approval trail until a verified payout provider is integrated.
- Never store full card numbers, CVV, passwords, or bank login credentials. Collect only provider tokens or minimum payout details required by the selected regulated provider, with access restricted to authorized finance staff.

## 5. Payment and platform compliance

- No payment provider is selected or connected yet. Provider selection must consider GRSEI's legal registration and bank-account country, supported merchant countries, supported creator payout countries, KYC/AML requirements, settlement currencies, fees, refunds and chargebacks.
- For Android digital subscriptions, virtual currency and digital benefits, implement Google Play Billing where Google Play's policy requires it. Do not route users to an external checkout to evade Play billing requirements. Any applicable alternative-billing or regional program must be reviewed against current Play policy before use.
- Advertising requires consent/privacy controls where applicable, age-appropriate ad settings, and compliance with the selected ad network's policies.
- Publish clear terms for creator revenue share, payout threshold, fees, timing, refunds, chargebacks, tax responsibilities, prohibited content and account termination.
- Launch in supported countries only after provider, tax, consumer-protection, privacy and sanctions/KYC requirements have been checked.

## 6. Existing implementation findings (repository review)

- src/lib/talentEcosystemConfig.ts defines virtual gifts and coin packs priced at USD 1, 5, 10 and 25.
- /api/talent/coins/request currently accepts a package ID plus a user-entered external payment reference. The request is stored in the existing form_submissions-style contact record and awaits founder/admin review. This is a manual proof-of-payment workflow, not an integrated checkout or verified provider webhook.
- /api/talent/monetization/apply checks the existing Partner Program eligibility thresholds (1,000 followers, 50,000 views and 1,000 likes) and records payout method/details in a submission. This is an application/review workflow, not a creator cash-out system.
- Live gifts currently debit fan coins and credit creator diamonds in separate ledger writes. There is no verified fiat conversion, cash-out threshold or payout processing path yet. The paired writes are not a database transaction; this must be replaced with a single atomic database operation before real-money wallet use.
- Existing ecosystem admin review changes request status in a submission record. Financial settlement must not be inferred from a generic approval status; payment-provider confirmation and a dedicated immutable ledger are required.

## 7. Implementation phases and release gates

### Phase A — financial safety foundation
- Audit the actual Supabase schema, RLS policies and Storage policies before migrations.
- Design dedicated payment, wallet, creator-earnings, payout-request and audit-event tables.
- Add database transactions/RPCs for coin purchase credit, gift transfer, refunds, payout reservation and payout settlement.
- Add idempotency, ownership checks, rate limits, admin audit trail and concurrency tests.
- Keep real-money cash-out disabled until the audit and transaction tests pass.

### Phase B — admin finance console
- GRSEI-only dashboard for gross receipts, fees, refunds, platform revenue, creator liabilities, pending settlements, threshold settings and payout queue.
- Separate permission for finance operations from general content moderation.
- Require reason/reference for every manual adjustment and payout status change.

### Phase C — provider integrations
- Select and verify providers for merchant collections and creator payouts based on actual GRSEI country/bank eligibility.
- Integrate provider-hosted checkout / Play Billing as applicable.
- Verify signed webhooks server-side; never trust a client redirect as proof of payment.
- Reconcile provider statements against internal ledgers.

### Phase D — limited pilot and global rollout
- Pilot in supported countries with low limits and manual reconciliation.
- Publish transparent creator terms and payout schedule.
- Expand countries and payout methods only after compliance and operational testing.

## 8. Decisions still required before enabling live money

1. Minimum creator payout threshold and payout frequency.
2. Creator share/platform fee for gifts and paid campaigns.
3. Subscription tiers and prices.
4. Merchant collection and creator payout provider(s), based on GRSEI's actual bank and legal-country eligibility.
5. Supported payout countries and currencies.
6. Refund/chargeback reserve period, tax treatment and finance approver roles.

**Release rule:** Until these gates are complete, treat coin packages and gift diamonds as test/in-app ecosystem balances only. Do not advertise them as withdrawable cash or promise creators earnings that can already be cashed out.
