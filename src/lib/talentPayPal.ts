import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from './supabase';

export const PLATFORM_PAYOUT_FEE_RATE = 0.15;
export const PREMIUM_MONTHLY_PRICE_USD = 15;
export const PAYPAL_ENV_LABEL = 'PayPal Sandbox';
export const LIVE_PAYOUTS_ENABLED = false;

export const ALLOWED_PAYPAL_USER_FUNCTIONS = new Set([
  'paypal-coin-catalog',
  'paypal-subscription-catalog',
  'paypal-create-order',
  'paypal-capture-order',
  'paypal-create-subscription',
  'paypal-request-payout',
]);

export const ALLOWED_PAYPAL_ADMIN_FUNCTIONS = new Set([
  'paypal-admin-payouts',
  'paypal-approve-payout',
  'paypal-reject-payout',
  'paypal-settle-mobile-payout',
]);

export const ALLOWED_PAYPAL_APPROVAL_HOSTS = new Set([
  'sandbox.paypal.com',
  'www.sandbox.paypal.com',
  'paypal.com',
  'www.paypal.com',
]);

export interface PayPalApiResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  viaProxy?: boolean;
}

export interface PayPalCoinPackage {
  id: string;
  label: string;
  coins: number;
  bonusCoins: number;
  priceUsd: number;
  currency: string;
  popular?: boolean;
}

export interface PayPalSubscriptionPlan {
  id: string;
  name: string;
  priceUsd: number;
  interval: string;
  currency: string;
  features?: string[];
}

export interface PayPalWalletState {
  loaded: boolean;
  coinWallet: Record<string, unknown> | null;
  creatorBalance: Record<string, unknown> | null;
  subscription: Record<string, unknown> | null;
  purchases: Array<Record<string, unknown>>;
  ledger: Array<Record<string, unknown>>;
  payoutRequests: Array<Record<string, unknown>>;
  errors: string[];
}

export interface PayoutPreviewBreakdown {
  grossUsd: number;
  platformFeeRate: number;
  platformFeeUsd: number;
  netBeforeProviderFeeUsd: number;
  providerFeeNote: string;
}

/**
 * Strictly allows only official HTTPS PayPal checkout/approval hosts.
 * Rejects javascript:, data:, http:, protocol-relative, and lookalike domains.
 */
export function isSafePayPalApprovalUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_PAYPAL_APPROVAL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function extractPayPalApprovalUrl(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  const candidates: unknown[] = [
    obj.approvalUrl,
    obj.approveUrl,
    obj.approval_url,
    obj.approve_url,
    obj.checkoutUrl,
    obj.url,
  ];
  for (const c of candidates) {
    if (isSafePayPalApprovalUrl(c)) {
      return (c as string).trim();
    }
  }
  const links = obj.links;
  if (Array.isArray(links)) {
    for (const item of links) {
      if (!item || typeof item !== 'object') continue;
      const link = item as Record<string, unknown>;
      const rel = String(link.rel || '').toLowerCase();
      if ((rel === 'approve' || rel === 'payer-action') && isSafePayPalApprovalUrl(link.href)) {
        return (link.href as string).trim();
      }
    }
  }
  return null;
}

export function computePayoutPreview(grossUsd: number): PayoutPreviewBreakdown {
  if (!Number.isFinite(grossUsd) || grossUsd <= 0) {
    return {
      grossUsd: 0,
      platformFeeRate: PLATFORM_PAYOUT_FEE_RATE,
      platformFeeUsd: 0,
      netBeforeProviderFeeUsd: 0,
      providerFeeNote: 'Payment-provider fees (PayPal, Mobile Money, Bank, Card) apply separately.',
    };
  }
  const grossCents = Math.round(grossUsd * 100);
  const feeCents = Math.round(grossCents * PLATFORM_PAYOUT_FEE_RATE);
  const netCents = Math.max(0, grossCents - feeCents);
  return {
    grossUsd: grossCents / 100,
    platformFeeRate: PLATFORM_PAYOUT_FEE_RATE,
    platformFeeUsd: feeCents / 100,
    netBeforeProviderFeeUsd: netCents / 100,
    providerFeeNote: 'Payment-provider fees (PayPal, Mobile Money, Bank, Card) apply separately.',
  };
}

function readNum(obj: Record<string, unknown>, keys: string[], fallback = 0): number {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '') {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return fallback;
}

function readStr(obj: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return fallback;
}

export function normalizePayPalCoinPackages(payload: unknown): PayPalCoinPackage[] {
  let rawList: unknown[] = [];
  if (Array.isArray(payload)) {
    rawList = payload;
  } else if (payload && typeof payload === 'object') {
    const o = payload as Record<string, unknown>;
    const candidate = o.packages ?? o.items ?? o.catalog ?? o.data;
    if (Array.isArray(candidate)) rawList = candidate;
  }
  const out: PayPalCoinPackage[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const id = readStr(o, ['id', 'package_id', 'packageId', 'code', 'sku']);
    const coins = Math.max(0, Math.floor(readNum(o, ['coins', 'coin_amount', 'coinAmount', 'amount_coins'])));
    const priceUsd = readNum(o, ['priceUsd', 'price_usd', 'price', 'amount_usd', 'amountUsd']);
    if (!id || coins <= 0 || priceUsd <= 0) continue;
    out.push({
      id,
      label: readStr(o, ['label', 'name', 'title'], `${coins.toLocaleString()} Coins`),
      coins,
      bonusCoins: Math.max(0, Math.floor(readNum(o, ['bonusCoins', 'bonus_coins', 'bonus'], 0))),
      priceUsd: Math.round(priceUsd * 100) / 100,
      currency: readStr(o, ['currency'], 'USD').toUpperCase(),
      popular: Boolean(o.popular || o.featured),
    });
  }
  return out;
}

export function normalizePayPalSubscriptionPlans(payload: unknown): PayPalSubscriptionPlan[] {
  let rawList: unknown[] = [];
  if (Array.isArray(payload)) {
    rawList = payload;
  } else if (payload && typeof payload === 'object') {
    const o = payload as Record<string, unknown>;
    const candidate = o.plans ?? o.subscriptions ?? o.items ?? o.catalog ?? o.data;
    if (Array.isArray(candidate)) rawList = candidate;
  }
  const out: PayPalSubscriptionPlan[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const id = readStr(o, ['id', 'plan_id', 'planId', 'code', 'paypal_plan_id']);
    const priceUsd = readNum(o, ['priceUsd', 'price_usd', 'price', 'amount_usd', 'amount'], PREMIUM_MONTHLY_PRICE_USD);
    if (!id || priceUsd <= 0) continue;
    out.push({
      id,
      name: readStr(o, ['name', 'title', 'label'], 'Talent Unbound Premium'),
      priceUsd: Math.round(priceUsd * 100) / 100,
      interval: readStr(o, ['interval', 'billing_cycle', 'billingCycle'], 'month'),
      currency: readStr(o, ['currency'], 'USD').toUpperCase(),
      features: Array.isArray(o.features)
        ? o.features.filter((f): f is string => typeof f === 'string')
        : undefined,
    });
  }
  return out;
}

function extractErrorMessage(json: unknown, fallback: string): string {
  if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>;
    const msg = o.error ?? o.message ?? o.detail;
    if (typeof msg === 'string' && msg.trim()) return msg.trim();
  }
  return fallback;
}

async function callPayPalEdgeFunction<T = unknown>(
  fnName: string,
  accessToken: string | undefined,
  options: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {}
): Promise<PayPalApiResult<T>> {
  const isUserFn = ALLOWED_PAYPAL_USER_FUNCTIONS.has(fnName);
  const isAdminFn = ALLOWED_PAYPAL_ADMIN_FUNCTIONS.has(fnName);
  if (!isUserFn && !isAdminFn) {
    return { ok: false, status: 400, data: null, error: 'Unsupported PayPal operation.' };
  }
  if (!accessToken) {
    return { ok: false, status: 401, data: null, error: 'Please sign in to access PayPal Sandbox.' };
  }

  const method = options.method || 'POST';
  const proxyUrl = `/api/talent/paypal/${encodeURIComponent(fnName)}`;
  const directUrl = `${SUPABASE_URL}/functions/v1/${encodeURIComponent(fnName)}`;

  const requestInit = (includeApikey: boolean): RequestInit => {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
    };
    if (includeApikey) {
      headers.apikey = SUPABASE_PUBLISHABLE_KEY;
    }
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
    }
    return {
      method,
      headers,
      body: method === 'POST' ? JSON.stringify(options.body || {}) : undefined,
    };
  };

  // Prefer same-origin server proxy to avoid browser CORS blocks on non-production origins.
  try {
    const res = await fetch(proxyUrl, requestInit(false));
    const isHtmlFallback = (res.headers.get('content-type') || '').includes('text/html');
    if (res.status !== 404 || !isHtmlFallback) {
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          data: json as T | null,
          error: extractErrorMessage(json, `PayPal Sandbox returned HTTP ${res.status}.`),
          viaProxy: true,
        };
      }
      return { ok: true, status: res.status, data: json as T, error: null, viaProxy: true };
    }
  } catch {
    // Fall through to direct Supabase Edge Function call (e.g. static hosting on production domain).
  }

  try {
    const res = await fetch(directUrl, requestInit(true));
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: json as T | null,
        error: extractErrorMessage(json, `PayPal Sandbox returned HTTP ${res.status}.`),
        viaProxy: false,
      };
    }
    return { ok: true, status: res.status, data: json as T, error: null, viaProxy: false };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error:
        err instanceof Error
          ? `Unable to reach PayPal Sandbox (${err.message}).`
          : 'Unable to reach PayPal Sandbox.',
      viaProxy: false,
    };
  }
}

export async function fetchPayPalCoinCatalog(
  accessToken: string | undefined
): Promise<PayPalApiResult<{ raw: unknown; packages: PayPalCoinPackage[] }>> {
  const res = await callPayPalEdgeFunction<unknown>('paypal-coin-catalog', accessToken, {
    method: 'GET',
  });
  if (!res.ok) {
    return { ok: false, status: res.status, data: null, error: res.error, viaProxy: res.viaProxy };
  }
  return {
    ok: true,
    status: res.status,
    data: { raw: res.data, packages: normalizePayPalCoinPackages(res.data) },
    error: null,
    viaProxy: res.viaProxy,
  };
}

export async function fetchPayPalSubscriptionCatalog(
  accessToken: string | undefined
): Promise<PayPalApiResult<{ raw: unknown; plans: PayPalSubscriptionPlan[] }>> {
  const res = await callPayPalEdgeFunction<unknown>('paypal-subscription-catalog', accessToken, {
    method: 'GET',
  });
  if (!res.ok) {
    return { ok: false, status: res.status, data: null, error: res.error, viaProxy: res.viaProxy };
  }
  return {
    ok: true,
    status: res.status,
    data: { raw: res.data, plans: normalizePayPalSubscriptionPlans(res.data) },
    error: null,
    viaProxy: res.viaProxy,
  };
}

export async function createPayPalCoinOrder(
  accessToken: string | undefined,
  params: { packageId: string; returnUrl: string; cancelUrl: string }
): Promise<PayPalApiResult<Record<string, unknown>>> {
  return callPayPalEdgeFunction<Record<string, unknown>>('paypal-create-order', accessToken, {
    method: 'POST',
    body: {
      packageId: params.packageId,
      package_id: params.packageId,
      returnUrl: params.returnUrl,
      return_url: params.returnUrl,
      cancelUrl: params.cancelUrl,
      cancel_url: params.cancelUrl,
    },
  });
}

export async function capturePayPalCoinOrder(
  accessToken: string | undefined,
  orderId: string
): Promise<PayPalApiResult<Record<string, unknown>>> {
  const cleanId = orderId.trim();
  if (!cleanId) {
    return { ok: false, status: 400, data: null, error: 'Missing PayPal order ID.' };
  }
  return callPayPalEdgeFunction<Record<string, unknown>>('paypal-capture-order', accessToken, {
    method: 'POST',
    body: { orderId: cleanId, order_id: cleanId },
  });
}

export async function createPayPalSubscription(
  accessToken: string | undefined,
  params: { planId?: string; returnUrl: string; cancelUrl: string }
): Promise<PayPalApiResult<Record<string, unknown>>> {
  const body: Record<string, unknown> = {
    returnUrl: params.returnUrl,
    return_url: params.returnUrl,
    cancelUrl: params.cancelUrl,
    cancel_url: params.cancelUrl,
  };
  if (params.planId) {
    body.planId = params.planId;
    body.plan_id = params.planId;
  }
  return callPayPalEdgeFunction<Record<string, unknown>>('paypal-create-subscription', accessToken, {
    method: 'POST',
    body,
  });
}

export async function requestPayPalCreatorPayout(
  accessToken: string | undefined,
  params: { amountUsd: number; destination: string; method?: string }
): Promise<PayPalApiResult<Record<string, unknown>>> {
  if (!LIVE_PAYOUTS_ENABLED) {
    return {
      ok: false,
      status: 503,
      data: null,
      error:
        'Live creator payouts are temporarily disabled until end-to-end Sandbox settlement is verified.',
    };
  }
  return callPayPalEdgeFunction<Record<string, unknown>>('paypal-request-payout', accessToken, {
    method: 'POST',
    body: {
      amountUsd: params.amountUsd,
      amount_usd: params.amountUsd,
      destination: params.destination.trim(),
      method: params.method || 'paypal',
    },
  });
}

export async function fetchPayPalAdminPayouts(
  accessToken: string | undefined
): Promise<PayPalApiResult<unknown>> {
  return callPayPalEdgeFunction<unknown>('paypal-admin-payouts', accessToken, {
    method: 'GET',
  });
}

export async function approvePayPalAdminPayout(
  accessToken: string | undefined,
  params: { payoutRequestId: string; note?: string }
): Promise<PayPalApiResult<Record<string, unknown>>> {
  return callPayPalEdgeFunction<Record<string, unknown>>('paypal-approve-payout', accessToken, {
    method: 'POST',
    body: {
      payoutRequestId: params.payoutRequestId,
      payout_request_id: params.payoutRequestId,
      id: params.payoutRequestId,
      note: params.note || '',
    },
  });
}

export async function rejectPayPalAdminPayout(
  accessToken: string | undefined,
  params: { payoutRequestId: string; reason: string }
): Promise<PayPalApiResult<Record<string, unknown>>> {
  return callPayPalEdgeFunction<Record<string, unknown>>('paypal-reject-payout', accessToken, {
    method: 'POST',
    body: {
      payoutRequestId: params.payoutRequestId,
      payout_request_id: params.payoutRequestId,
      id: params.payoutRequestId,
      reason: params.reason.trim(),
    },
  });
}

export async function settlePayPalMobilePayout(
  accessToken: string | undefined,
  params: { payoutRequestId: string; reference: string }
): Promise<PayPalApiResult<Record<string, unknown>>> {
  return callPayPalEdgeFunction<Record<string, unknown>>('paypal-settle-mobile-payout', accessToken, {
    method: 'POST',
    body: {
      payoutRequestId: params.payoutRequestId,
      payout_request_id: params.payoutRequestId,
      id: params.payoutRequestId,
      reference: params.reference.trim(),
    },
  });
}

/**
 * Reads the signed-in user's real tu_* PayPal tables under Supabase RLS.
 * Never mutates balances on the client and never fabricates missing records.
 */
export async function fetchMyPayPalWalletState(): Promise<PayPalWalletState> {
  const empty: PayPalWalletState = {
    loaded: false,
    coinWallet: null,
    creatorBalance: null,
    subscription: null,
    purchases: [],
    ledger: [],
    payoutRequests: [],
    errors: [],
  };

  try {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user?.id) {
      return empty;
    }

    const [walletsRes, balanceRes, subRes, purchasesRes, ledgerRes, payoutsRes] =
      await Promise.all([
        supabase.from('tu_coin_wallets').select('*').limit(1),
        supabase.from('tu_creator_balances').select('*').limit(1),
        supabase.from('tu_subscriptions').select('*').order('created_at', { ascending: false }).limit(1),
        supabase.from('tu_coin_purchases').select('*').order('created_at', { ascending: false }).limit(20),
        supabase.from('tu_coin_ledger').select('*').order('created_at', { ascending: false }).limit(25),
        supabase.from('tu_creator_payout_requests').select('*').order('created_at', { ascending: false }).limit(20),
      ]);

    const errors: string[] = [];
    if (walletsRes.error) errors.push(`tu_coin_wallets: ${walletsRes.error.message}`);
    if (balanceRes.error) errors.push(`tu_creator_balances: ${balanceRes.error.message}`);
    if (subRes.error) errors.push(`tu_subscriptions: ${subRes.error.message}`);
    if (purchasesRes.error) errors.push(`tu_coin_purchases: ${purchasesRes.error.message}`);
    if (ledgerRes.error) errors.push(`tu_coin_ledger: ${ledgerRes.error.message}`);
    if (payoutsRes.error) errors.push(`tu_creator_payout_requests: ${payoutsRes.error.message}`);

    return {
      loaded: true,
      coinWallet:
        walletsRes.data && walletsRes.data[0]
          ? (walletsRes.data[0] as Record<string, unknown>)
          : null,
      creatorBalance:
        balanceRes.data && balanceRes.data[0]
          ? (balanceRes.data[0] as Record<string, unknown>)
          : null,
      subscription:
        subRes.data && subRes.data[0] ? (subRes.data[0] as Record<string, unknown>) : null,
      purchases: Array.isArray(purchasesRes.data)
        ? (purchasesRes.data as Array<Record<string, unknown>>)
        : [],
      ledger: Array.isArray(ledgerRes.data)
        ? (ledgerRes.data as Array<Record<string, unknown>>)
        : [],
      payoutRequests: Array.isArray(payoutsRes.data)
        ? (payoutsRes.data as Array<Record<string, unknown>>)
        : [],
      errors,
    };
  } catch (err) {
    return {
      ...empty,
      errors: [err instanceof Error ? err.message : 'Unable to read wallet tables.'],
    };
  }
}

export function readWalletNumericField(
  record: Record<string, unknown> | null | undefined,
  keys: string[]
): number | null {
  if (!record) return null;
  for (const k of keys) {
    const val = record[k];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '') {
      const n = Number(val);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

export function readRecordStringField(
  record: Record<string, unknown> | null | undefined,
  keys: string[],
  fallback = ''
): string {
  if (!record) return fallback;
  for (const k of keys) {
    const val = record[k];
    if (typeof val === 'string' && val.trim() !== '') return val.trim();
  }
  return fallback;
}
