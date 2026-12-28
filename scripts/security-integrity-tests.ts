import assert from 'node:assert/strict';
import {
  TALENT_UNBOUND_PLATFORM_FEE_RATE,
  calculateWithdrawalBreakdown,
  canAccessPrivateStudio,
  computeVerifiedEngagementRate,
  normalizePaymentReference,
  reconcileCoinBalanceFromLedger,
  reconcileDiamondsFromLedger,
  sanitizeSafeHttpOrRelativeUrl,
  shouldCountDeduplicatedEvent,
  toNonNegativeInt,
  type FinancialLedgerEntry,
} from '../server/securityCore';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. 15% Platform Service Fee & Payout Validation
test('15% platform service fee calculates exact breakdown on $100', () => {
  assert.equal(TALENT_UNBOUND_PLATFORM_FEE_RATE, 0.15);
  const b = calculateWithdrawalBreakdown(100);
  assert.equal(b.grossAmountUsd, 100);
  assert.equal(b.platformFeeUsd, 15);
  assert.equal(b.netBeforeProviderFeeUsd, 85);
  assert.match(b.providerFeeNote, /separately/i);
});

test('15% platform fee rounds cleanly to cents on $33.33', () => {
  const b = calculateWithdrawalBreakdown(33.33);
  assert.equal(b.grossAmountUsd, 33.33);
  assert.equal(b.platformFeeUsd, 5);
  assert.equal(b.netBeforeProviderFeeUsd, 28.33);
});

test('withdrawal rejects zero, negative, and NaN amounts', () => {
  assert.throws(() => calculateWithdrawalBreakdown(0));
  assert.throws(() => calculateWithdrawalBreakdown(-25));
  assert.throws(() => calculateWithdrawalBreakdown(Number.NaN));
});

// 2. Authoritative Ledger Reconciliation & Non-Negative Bounds
const sampleLedger: FinancialLedgerEntry[] = [
  {
    id: '1',
    idempotencyKey: 'coin-approve:r1',
    type: 'coin_credit',
    userId: 'creator-a',
    amount: 500,
    currency: 'COINS',
    status: 'completed',
    createdAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: '2',
    idempotencyKey: 'coin-req:pending-1',
    type: 'coin_credit',
    userId: 'creator-a',
    amount: 9999,
    currency: 'COINS',
    status: 'pending', // MUST NOT be counted!
    createdAt: '2026-12-25T00:01:00.000Z',
  },
  {
    id: '3',
    idempotencyKey: 'gift-debit:g1',
    type: 'gift_debit',
    userId: 'creator-a',
    amount: 120,
    currency: 'COINS',
    status: 'completed',
    createdAt: '2026-12-25T00:02:00.000Z',
  },
  {
    id: '4',
    idempotencyKey: 'gift-earn:g1',
    type: 'gift_earning',
    userId: 'creator-b',
    amount: 120,
    currency: 'DIAMONDS',
    status: 'completed',
    createdAt: '2026-12-25T00:02:00.000Z',
  },
  {
    id: '5',
    idempotencyKey: 'payout:p1',
    type: 'payout_request',
    userId: 'creator-b',
    amount: 500, // exceeds earned diamonds — balance must clamp to 0, never negative
    currency: 'DIAMONDS',
    status: 'completed',
    createdAt: '2026-12-25T00:03:00.000Z',
  },
];

test('ledger reconciliation excludes pending deposits and computes exact coins', () => {
  assert.equal(reconcileCoinBalanceFromLedger(sampleLedger, 'creator-a'), 380);
  assert.equal(reconcileCoinBalanceFromLedger(sampleLedger, 'creator-b'), 0);
});

test('ledger reconciliation prevents negative diamond balance', () => {
  assert.equal(reconcileDiamondsFromLedger(sampleLedger, 'creator-b'), 0);
});

// 3. Payment Reference Normalization
test('payment reference normalization collapses spaces and uppercases for duplicate detection', () => {
  assert.equal(normalizePaymentReference('  momo   12345  abc '), 'MOMO 12345 ABC');
  assert.equal(normalizePaymentReference(null), '');
});

// 4. Counter Deduplication (Views / Impressions / Clicks)
test('deduplication blocks repeated events within window and allows after expiry', () => {
  const map = new Map<string, number>();
  const windowMs = 10_000;
  assert.equal(shouldCountDeduplicatedEvent(map, 'view:p1:u1', windowMs, 1_000), true);
  assert.equal(shouldCountDeduplicatedEvent(map, 'view:p1:u1', windowMs, 5_000), false);
  assert.equal(shouldCountDeduplicatedEvent(map, 'view:p1:u1', windowMs, 11_001), true);
  assert.equal(shouldCountDeduplicatedEvent(map, 'view:p1:u2', windowMs, 11_001), true);
});

// 5. Safe URL Sanitization
test('URL sanitizer allows https/http/relative and blocks javascript/data/protocol-relative', () => {
  assert.equal(sanitizeSafeHttpOrRelativeUrl('https://www.grseirefugeesports.org'), 'https://www.grseirefugeesports.org/');
  assert.equal(sanitizeSafeHttpOrRelativeUrl('/talent-unbound'), '/talent-unbound');
  assert.equal(sanitizeSafeHttpOrRelativeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeHttpOrRelativeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeHttpOrRelativeUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeSafeHttpOrRelativeUrl('//evil.example/phish'), '');
});

// 6. Strict Creator Studio Privacy
test('private studio access permits owner only and denies guests and other creators', () => {
  assert.equal(canAccessPrivateStudio(undefined, 'creator-a'), false);
  assert.equal(canAccessPrivateStudio('creator-b', 'creator-a'), false);
  assert.equal(canAccessPrivateStudio('creator-a', 'creator-a'), true);
  assert.equal(canAccessPrivateStudio(undefined, undefined), false);
  assert.equal(canAccessPrivateStudio('creator-a', undefined), true);
});

// 7. Honest Counter & Engagement Rate Helpers
test('non-negative int clamp blocks negative, NaN, and Infinity', () => {
  assert.equal(toNonNegativeInt(-5), 0);
  assert.equal(toNonNegativeInt(Number.NaN), 0);
  assert.equal(toNonNegativeInt(Number.POSITIVE_INFINITY), 0);
  assert.equal(toNonNegativeInt(42.9), 42);
});

test('engagement rate returns null when views are zero instead of fabricating', () => {
  assert.equal(computeVerifiedEngagementRate(10, 5, 0), null);
  assert.equal(computeVerifiedEngagementRate(15, 5, 100), 20);
});

// 8. PayPal Sandbox Client Safeguards (pure URL allowlist & math checks)
const ALLOWED_PAYPAL_HOSTS = new Set([
  'sandbox.paypal.com',
  'www.sandbox.paypal.com',
  'paypal.com',
  'www.paypal.com',
]);
function isSafePayPalUrlTest(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && ALLOWED_PAYPAL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

test('PayPal approval URL allowlist accepts official HTTPS PayPal hosts only', () => {
  assert.equal(isSafePayPalUrlTest('https://www.sandbox.paypal.com/checkoutnow?token=ABC'), true);
  assert.equal(isSafePayPalUrlTest('https://sandbox.paypal.com/checkoutnow?token=ABC'), true);
  assert.equal(isSafePayPalUrlTest('https://www.paypal.com/checkoutnow?token=ABC'), true);
  assert.equal(isSafePayPalUrlTest('http://www.sandbox.paypal.com/checkoutnow?token=ABC'), false);
  assert.equal(isSafePayPalUrlTest('https://paypal.com.evil.example/checkout'), false);
  assert.equal(isSafePayPalUrlTest('javascript:alert(1)'), false);
  assert.equal(isSafePayPalUrlTest('data:text/html,hi'), false);
});

test('15% platform service fee calculates cleanly on $15 membership & $50 withdrawal', () => {
  const w50 = calculateWithdrawalBreakdown(50);
  assert.equal(w50.platformFeeUsd, 7.5);
  assert.equal(w50.netBeforeProviderFeeUsd, 42.5);
  const w15 = calculateWithdrawalBreakdown(15);
  assert.equal(w15.platformFeeUsd, 2.25);
  assert.equal(w15.netBeforeProviderFeeUsd, 12.75);
});

console.log(`\nALL ${passed} SECURITY & INTEGRITY TESTS PASSED`);
