/**
 * Server-authoritative security, financial integrity, and counter deduplication helpers
 * for Talent Unbound. All financial calculations, fee splits, ledger reconciliation,
 * and deduplication checks MUST run on the server — never trust client-supplied values.
 */

export const TALENT_UNBOUND_PLATFORM_FEE_RATE = 0.15; // 15% approved platform service fee

export type LedgerEntryType =
  | 'coin_credit'
  | 'gift_debit'
  | 'gift_earning'
  | 'payout_request'
  | 'payout_reversal'
  | 'admin_adjustment';

export interface FinancialLedgerEntry {
  id: string;
  idempotencyKey: string;
  type: LedgerEntryType;
  userId: string;
  amount: number; // positive integer for coins/diamonds; cents or USD units as specified by currency
  currency: 'COINS' | 'DIAMONDS' | 'USD';
  status: 'pending' | 'completed' | 'rejected' | 'failed';
  reference?: string;
  actorId?: string;
  counterpartyId?: string;
  createdAt: string;
  meta?: Record<string, string | number | boolean>;
}

export interface WithdrawalBreakdown {
  grossAmountUsd: number;
  platformFeeRate: number;
  platformFeeUsd: number;
  providerFeeNote: string;
  netBeforeProviderFeeUsd: number;
}

/**
 * Computes the approved 15% Talent Unbound platform service fee for a creator payout.
 * Payment-provider transaction fees are kept separate and are NOT included in the 15% fee.
 */
export function calculateWithdrawalBreakdown(grossAmountUsd: number): WithdrawalBreakdown {
  if (!Number.isFinite(grossAmountUsd) || grossAmountUsd <= 0) {
    throw new Error('Withdrawal amount must be a positive number.');
  }
  const grossCents = Math.round(grossAmountUsd * 100);
  if (grossCents <= 0) {
    throw new Error('Withdrawal amount must be at least $0.01.');
  }
  const platformFeeCents = Math.round(grossCents * TALENT_UNBOUND_PLATFORM_FEE_RATE);
  const netCents = grossCents - platformFeeCents;
  return {
    grossAmountUsd: grossCents / 100,
    platformFeeRate: TALENT_UNBOUND_PLATFORM_FEE_RATE,
    platformFeeUsd: platformFeeCents / 100,
    providerFeeNote: 'Payment-provider transfer fees (if any) are charged separately by the provider.',
    netBeforeProviderFeeUsd: netCents / 100,
  };
}

/**
 * Reconciles a user's authoritative coin balance from completed ledger entries.
 * Never returns a negative value.
 */
export function reconcileCoinBalanceFromLedger(
  entries: FinancialLedgerEntry[],
  userId: string
): number {
  let balance = 0;
  for (const e of entries) {
    if (e.userId !== userId || e.currency !== 'COINS' || e.status !== 'completed') continue;
    const amt = Math.max(0, Math.round(Number(e.amount) || 0));
    if (e.type === 'coin_credit' || e.type === 'payout_reversal') {
      balance += amt;
    } else if (e.type === 'gift_debit') {
      balance -= amt;
    } else if (e.type === 'admin_adjustment') {
      balance += Math.round(Number(e.amount) || 0);
    }
  }
  return Math.max(0, balance);
}

/**
 * Reconciles a creator's authoritative earned diamonds from completed ledger entries.
 */
export function reconcileDiamondsFromLedger(
  entries: FinancialLedgerEntry[],
  userId: string
): number {
  let diamonds = 0;
  for (const e of entries) {
    if (e.userId !== userId || e.currency !== 'DIAMONDS' || e.status !== 'completed') continue;
    const amt = Math.max(0, Math.round(Number(e.amount) || 0));
    if (e.type === 'gift_earning' || e.type === 'payout_reversal') {
      diamonds += amt;
    } else if (e.type === 'payout_request') {
      diamonds -= amt;
    }
  }
  return Math.max(0, diamonds);
}

/**
 * Checks if an event key (e.g., viewerId + postId) is eligible to increment a counter
 * under the provided deduplication window. Updates the map atomically in memory.
 */
export function shouldCountDeduplicatedEvent(
  seenMap: Map<string, number>,
  eventKey: string,
  windowMs: number,
  nowMs: number = Date.now(),
  maxEntries: number = 50000
): boolean {
  const prev = seenMap.get(eventKey);
  if (typeof prev === 'number' && nowMs - prev < windowMs) {
    return false;
  }
  if (seenMap.size >= maxEntries) {
    for (const [k, ts] of seenMap.entries()) {
      if (nowMs - ts >= windowMs) {
        seenMap.delete(k);
      }
    }
    if (seenMap.size >= maxEntries) {
      const oldestKey = seenMap.keys().next().value;
      if (typeof oldestKey === 'string') {
        seenMap.delete(oldestKey);
      }
    }
  }
  seenMap.set(eventKey, nowMs);
  return true;
}

/**
 * Normalizes a payment reference for duplicate detection.
 */
export function normalizePaymentReference(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ').toUpperCase().slice(0, 160);
}

/**
 * Validates that a dynamic URL is strictly http:, https:, or a safe relative path.
 * Blocks javascript:, data:, vbscript:, file:, and protocol-relative // URLs.
 */
export function sanitizeSafeHttpOrRelativeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return /^\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=%-]*$/.test(trimmed)
      ? trimmed.slice(0, 1000)
      : '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 1000);
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Strictly enforces that private Creator Studio data may only be accessed by its owner.
 */
export function canAccessPrivateStudio(
  authenticatedViewerId: string | undefined,
  requestedOwnerId: string | undefined
): boolean {
  if (!requestedOwnerId) return Boolean(authenticatedViewerId);
  return Boolean(authenticatedViewerId && authenticatedViewerId === requestedOwnerId);
}

/**
 * Safe non-negative integer clamp for counters.
 */
export function toNonNegativeInt(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

/**
 * Computes engagement rate honestly from verified counts.
 * Returns null if there are no views yet (never fabricates a number).
 */
export function computeVerifiedEngagementRate(
  likesCount: number,
  commentsCount: number,
  viewsCount: number
): number | null {
  const v = toNonNegativeInt(viewsCount);
  if (v <= 0) return null;
  const eng = toNonNegativeInt(likesCount) + toNonNegativeInt(commentsCount);
  return Math.min(100, Number(((eng / v) * 100).toFixed(2)));
}
