
import type { GoogleAdsConfig } from '../types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __grseiConfiguredTagIds?: Set<string>;
    __grseiFiredConversions?: Set<string>;
  }
}

// GTM container is loaded separately in index.html.
export const GOOGLE_TAG_ID = 'GTM-W7MP2G9M';

export const DEFAULT_GOOGLE_ADS_ID = 'AW-18595148019';
export const DEFAULT_PAGE_VIEW_CONVERSION_LABEL = 'ZmKkCLyn0sIdEPPh7aJF';
export const DEFAULT_CONTACT_CONVERSION_LABEL = 'bIEPCLegt8QdEPPh7aJF';

export type GoogleConversionAction =
  | 'contact'
  | 'partnership'
  | 'newsletter'
  | 'talent_join'
  | 'engagement';

export function isValidGoogleAdsId(
  id: string | undefined | null
): boolean {
  if (!id) return false;
  return /^AW-[A-Z0-9-]{4,32}$/i.test(id.trim());
}

export function isValidGaMeasurementId(
  id: string | undefined | null
): boolean {
  if (!id) return false;
  return /^G-[A-Z0-9]{4,32}$/i.test(id.trim());
}

function sanitizeLabel(label: string | undefined | null): string {
  if (!label) return '';

  const trimmed = label.trim();

  return /^[A-Za-z0-9_-]{2,80}$/.test(trimmed)
    ? trimmed
    : '';
}

function getFiredConversionSet(): Set<string> | null {
  if (typeof window === 'undefined') return null;

  if (!window.__grseiFiredConversions) {
    window.__grseiFiredConversions = new Set<string>();
  }

  return window.__grseiFiredConversions;
}

function getEnv(key: string): string {
  try {
    const env = (
      import.meta as unknown as {
        env?: Record<string, string | undefined>;
      }
    ).env;

    return (env?.[key] || '').trim();
  } catch {
    return '';
  }
}

export function resolveGoogleAdsConfig(
  cmsConfig?: GoogleAdsConfig
): GoogleAdsConfig {
  const envAds = getEnv('VITE_GOOGLE_ADS_ID');
  const envGa = getEnv('VITE_GA_MEASUREMENT_ID');

  return {
    googleAdsId: (
      cmsConfig?.googleAdsId ||
      envAds ||
      DEFAULT_GOOGLE_ADS_ID
    ).trim(),

    gaMeasurementId: (
      cmsConfig?.gaMeasurementId ||
      envGa
    ).trim(),

    pageViewLabel: (
      cmsConfig?.pageViewLabel ||
      getEnv('VITE_GADS_PAGEVIEW_LABEL') ||
      DEFAULT_PAGE_VIEW_CONVERSION_LABEL
    ).trim(),

    donationLabel: (
      cmsConfig?.donationLabel ||
      getEnv('VITE_GADS_DONATION_LABEL') ||
      ''
    ).trim(),

    contactLabel: (
      cmsConfig?.contactLabel ||
      getEnv('VITE_GADS_CONTACT_LABEL') ||
      DEFAULT_CONTACT_CONVERSION_LABEL
    ).trim(),

    partnerLabel: (
      cmsConfig?.partnerLabel ||
      getEnv('VITE_GADS_PARTNER_LABEL') ||
      ''
    ).trim(),

    newsletterLabel: (
      cmsConfig?.newsletterLabel ||
      getEnv('VITE_GADS_NEWSLETTER_LABEL') ||
      ''
    ).trim(),

    talentLabel: (
      cmsConfig?.talentLabel ||
      getEnv('VITE_GADS_TALENT_LABEL') ||
      ''
    ).trim(),
  };
}

/**
 * Updates Google Consent Mode v2 state
 * when a visitor changes privacy preferences.
 */
export function updateGoogleConsent(granted: boolean) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(
      'grsei_consent_state',
      granted ? 'granted' : 'denied'
    );
  } catch {
    // Ignore storage restrictions.
  }

  if (!window.gtag) return;

  const state = granted ? 'granted' : 'denied';

  window.gtag('consent', 'update', {
    ad_storage: state,
    ad_user_data: state,
    ad_personalization: state,
    analytics_storage: state,
  });
}

/**
 * Uses the dataLayer created by the GTM snippet in index.html.
 *
 * IMPORTANT:
 * - Does not load another GTM container.
 * - Does not load gtag.js using a GTM container ID.
 * - Does not initialize a second Google Ads base tag.
 * - GTM handles the Google Ads base tag.
 */
export function ensureGoogleTagsInitialized(
  rawConfig?: GoogleAdsConfig
): {
  adsId: string;
  gaId: string;
} {
  const cfg = resolveGoogleAdsConfig(rawConfig);

  const adsId = isValidGoogleAdsId(cfg.googleAdsId)
    ? cfg.googleAdsId.toUpperCase()
    : '';

  const gaId = isValidGaMeasurementId(cfg.gaMeasurementId)
    ? cfg.gaMeasurementId!.toUpperCase()
    : '';

  if (typeof window === 'undefined') {
    return { adsId, gaId };
  }

  if (!window.dataLayer) {
    window.dataLayer = [];
  }

  // Use the dataLayer already created by index.html / GTM.
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };

    window.gtag('js', new Date());
  }

  // Configure GA4 only when a valid GA4 Measurement ID exists.
  // Google Ads base tag is managed by GTM.
  if (gaId) {
    if (!window.__grseiConfiguredTagIds) {
      window.__grseiConfiguredTagIds = new Set<string>();
    }

    if (!window.__grseiConfiguredTagIds.has(gaId)) {
      window.gtag('config', gaId, {
        send_page_view: false,
      });

      window.__grseiConfiguredTagIds.add(gaId);
    }
  }

  return { adsId, gaId };
}

function normalizeRouteKey(pagePath: string): string {
  const withoutHash = pagePath.split('#')[0] || '/';

  const [pathnameRaw, queryRaw] = withoutHash.split('?');

  const normalizedPathname =
    pathnameRaw.replace(/\/+$/, '') || '/';

  return queryRaw
    ? `${normalizedPathname}?${queryRaw}`
    : normalizedPathname;
}

function isExcludedInternalRoute(routeKey: string): boolean {
  const pathname = routeKey.split('?')[0] || '/';

  return (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/deployment')
  );
}

/**
 * Tracks public page views.
 */
export function trackGooglePageView(
  rawConfig: GoogleAdsConfig | undefined,
  pagePath: string,
  pageTitle: string
) {
  const routeKey = normalizeRouteKey(pagePath);

  if (isExcludedInternalRoute(routeKey)) return;

  const { adsId, gaId } =
    ensureGoogleTagsInitialized(rawConfig);

  if (
    (!adsId && !gaId) ||
    typeof window === 'undefined' ||
    !window.gtag
  ) {
    return;
  }

  window.gtag('event', 'page_view', {
    page_path: routeKey,
    page_title: pageTitle,
    page_location: window.location.href,
    ...(gaId ? { send_to: gaId } : {}),
  });
}

/**
 * Fires Google Ads Page View conversion
 * for public page visits and SPA route changes.
 * Deduplicates repeated events per route.
 */
export function trackGoogleAdsPageViewConversion(
  rawConfig: GoogleAdsConfig | undefined,
  pagePath: string
) {
  const routeKey = normalizeRouteKey(pagePath);

  if (isExcludedInternalRoute(routeKey)) return;

  const cfg = resolveGoogleAdsConfig(rawConfig);

  const { adsId } = ensureGoogleTagsInitialized(cfg);

  if (
    !adsId ||
    typeof window === 'undefined' ||
    !window.gtag
  ) {
    return;
  }

  const label = sanitizeLabel(cfg.pageViewLabel);

  if (!label) return;

  const dedupeKey =
    `pageview:${adsId}/${label}:${routeKey}`;

  const fired = getFiredConversionSet();

  if (fired?.has(dedupeKey)) return;

  fired?.add(dedupeKey);

  window.gtag('event', 'conversion', {
    send_to: `${adsId}/${label}`,
  });
}

/**
 * Fires Contact conversion only after a confirmed
 * successful contact form submission.
 */
export function trackContactConversion(
  rawConfig: GoogleAdsConfig | undefined,
  options?: {
    value?: number;
    currency?: string;
    dedupeKey?: string;
  }
) {
  trackGoogleAdsConversion(rawConfig, 'contact', {
    value: options?.value ?? 1.0,
    currency: options?.currency || 'USD',
    dedupeKey:
      options?.dedupeKey || 'contact-form-submitted',
  });
}

/**
 * Records outbound GlobalGiving donation intent only.
 * This is NOT a confirmed donation conversion.
 */
export function trackDonationCheckoutInitiated(
  rawConfig: GoogleAdsConfig | undefined,
  options?: {
    value?: number;
    source?: string;
  }
) {
  const cfg = resolveGoogleAdsConfig(rawConfig);

  const { adsId, gaId } =
    ensureGoogleTagsInitialized(cfg);

  if (
    (!adsId && !gaId) ||
    typeof window === 'undefined' ||
    !window.gtag
  ) {
    return;
  }

  window.gtag('event', 'begin_checkout', {
    event_category: 'GRSEI Donation Intent',
    event_label:
      options?.source || 'globalgiving_outbound',

    ...(adsId ? { send_to: adsId } : {}),

    ...(typeof options?.value === 'number'
      ? {
          value: options.value,
          currency: 'USD',
        }
      : {}),
  });
}

/**
 * Tracks a verified donation only when:
 * - Confirmation ID is present.
 * - Amount is positive.
 * - A Donation conversion label is configured.
 */
export function trackVerifiedDonationConversion(
  rawConfig: GoogleAdsConfig | undefined,
  verification: {
    confirmationId: string;
    amount: number;
    currency?: string;
  }
) {
  const confirmationId =
    verification.confirmationId.trim();

  if (
    !confirmationId ||
    !Number.isFinite(verification.amount) ||
    verification.amount <= 0
  ) {
    return;
  }

  const cfg = resolveGoogleAdsConfig(rawConfig);

  const label = sanitizeLabel(cfg.donationLabel);

  const { adsId } =
    ensureGoogleTagsInitialized(cfg);

  if (
    !adsId ||
    !label ||
    typeof window === 'undefined' ||
    !window.gtag
  ) {
    return;
  }

  const dedupeKey =
    `donation:${adsId}/${label}:${confirmationId}`;

  const fired = getFiredConversionSet();

  if (fired?.has(dedupeKey)) return;

  fired?.add(dedupeKey);

  window.gtag('event', 'conversion', {
    send_to: `${adsId}/${label}`,
    value: verification.amount,
    currency: (
      verification.currency || 'USD'
    ).toUpperCase(),
    transaction_id: confirmationId,
  });
}

/**
 * Newsletter signup tracking.
 */
export function trackNewsletterSignup(
  rawConfig: GoogleAdsConfig | undefined,
  options?: {
    dedupeKey?: string;
  }
) {
  trackGoogleAdsConversion(rawConfig, 'newsletter', {
    dedupeKey:
      options?.dedupeKey || 'newsletter-signup',
  });
}

/**
 * Shared Google Ads conversion tracking.
 */
export function trackGoogleAdsConversion(
  rawConfig: GoogleAdsConfig | undefined,
  action: GoogleConversionAction,
  options?: {
    value?: number;
    currency?: string;
    labelOverride?: string;
    dedupeKey?: string;
  }
) {
  const cfg = resolveGoogleAdsConfig(rawConfig);

  const { adsId, gaId } =
    ensureGoogleTagsInitialized(cfg);

  if (
    (!adsId && !gaId) ||
    typeof window === 'undefined' ||
    !window.gtag
  ) {
    return;
  }

  const fired = getFiredConversionSet();

  if (options?.dedupeKey) {
    const key =
      `action:${action}:${options.dedupeKey}`;

    if (fired?.has(key)) return;

    fired?.add(key);
  }

  const currency = (
    options?.currency || 'USD'
  ).toUpperCase();

  const eventMap: Record<
    GoogleConversionAction,
    string
  > = {
    contact: 'generate_lead',
    partnership: 'generate_lead',
    newsletter: 'sign_up',
    talent_join: 'sign_up',
    engagement: 'user_engagement',
  };

  // Standard event. Explicitly route to GA4 when configured.
  if (gaId) {
    window.gtag('event', eventMap[action], {
      event_category: 'GRSEI Ad Grant',
      event_label: action,
      send_to: gaId,

      ...(typeof options?.value === 'number'
        ? {
            value: options.value,
            currency,
          }
        : {}),
    });
  }

  if (!adsId) return;

  const labelMap: Record<
    GoogleConversionAction,
    string | undefined
  > = {
    contact: cfg.contactLabel,
    partnership: cfg.partnerLabel,
    newsletter: cfg.newsletterLabel,
    talent_join: cfg.talentLabel,
    engagement: undefined,
  };

  const label = sanitizeLabel(
    options?.labelOverride || labelMap[action]
  );

  if (label) {
    window.gtag('event', 'conversion', {
      send_to: `${adsId}/${label}`,

      ...(typeof options?.value === 'number'
        ? {
            value: options.value,
            currency,
          }
        : {}),
    });
  }
}
