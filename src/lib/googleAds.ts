import type { GoogleAdsConfig } from '../types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    google_tag_manager?: Record<string, unknown>;
    google_tag_data?: {
      tidr?: {
        destination?: Record<string, unknown>;
        container?: Record<string, unknown>;
      };
    };
    __grseiConfiguredTagIds?: Set<string>;
    __grseiFiredConversions?: Set<string>;
    __grseiGtmFallbackScheduled?: boolean;
  }
}

export const ACTIVE_GTM_CONTAINER_ID = 'GTM-K9NTNBGP';
export const ACTIVE_GTM_ACCOUNT_ID = '6407917724';
export const DEFAULT_GA_MEASUREMENT_ID = 'G-B6Y7K8B8E6';
export const DEFAULT_GOOGLE_ADS_ID = 'AW-18595148019';
export const DEFAULT_PAGE_VIEW_CONVERSION_LABEL = '';
export const DEFAULT_CONTACT_CONVERSION_LABEL = 'bIEPCLegt8QdEPPh7aJF';
export const DEFAULT_CONTACT_CONVERSION_ACTION_ID = '7928139831';

const FORBIDDEN_PII_KEYS = new Set([
  'name',
  'full_name',
  'fullname',
  'email',
  'mail',
  'phone',
  'telephone',
  'tel',
  'password',
  'message',
  'bio',
]);

export function pushGtmDataLayerEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>
) {
  if (typeof window === 'undefined' || !eventName) return;
  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  const cleanPayload: Record<string, string | number | boolean> = {
    event: eventName,
  };
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined) continue;
      if (FORBIDDEN_PII_KEYS.has(key.toLowerCase())) continue;
      cleanPayload[key] = value;
    }
  }
  window.dataLayer.push(cleanPayload);
}

export type GoogleConversionAction =
  | 'contact'
  | 'partnership'
  | 'newsletter'
  | 'talent_join'
  | 'engagement';

export function isValidGoogleAdsId(id: string | undefined | null): boolean {
  if (!id) return false;
  return /^AW-[A-Z0-9-]{4,32}$/i.test(id.trim());
}

export function isValidGaMeasurementId(id: string | undefined | null): boolean {
  if (!id) return false;
  return /^G-[A-Z0-9]{4,32}$/i.test(id.trim());
}

function sanitizeLabel(label: string | undefined | null): string {
  if (!label) return '';
  const trimmed = label.trim();
  return /^[A-Za-z0-9_-]{2,80}$/.test(trimmed) ? trimmed : '';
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
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return (env?.[key] || '').trim();
  } catch {
    return '';
  }
}

export function resolveGoogleAdsConfig(cmsConfig?: GoogleAdsConfig): GoogleAdsConfig {
  const envAds = getEnv('VITE_GOOGLE_ADS_ID');
  const envGa = getEnv('VITE_GA_MEASUREMENT_ID');

  return {
    googleAdsId: (cmsConfig?.googleAdsId || envAds || DEFAULT_GOOGLE_ADS_ID).trim(),
    gaMeasurementId: (cmsConfig?.gaMeasurementId || envGa || DEFAULT_GA_MEASUREMENT_ID).trim(),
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
 * Updates Google Consent Mode v2 state when a visitor changes privacy preferences.
 */
export function updateGoogleConsent(granted: boolean) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('grsei_consent_state', granted ? 'granted' : 'denied');
  } catch {
    // Ignore storage restrictions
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

function isGtmPresent(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const gtmWindow = window as unknown as { google_tag_manager?: Record<string, unknown> };
  if (gtmWindow.google_tag_manager) return true;
  if (document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) return true;
  if (Array.isArray(window.dataLayer)) {
    return window.dataLayer.some(
      (entry) =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        !Array.isArray(entry) &&
        'gtm.start' in (entry as Record<string, unknown>)
    );
  }
  return false;
}

function isTagLoadedInRuntime(tagId: string): boolean {
  if (!tagId || typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  const normalized = tagId.toUpperCase();
  if (window.google_tag_manager?.[normalized]) return true;
  if (window.google_tag_data?.tidr?.destination?.[normalized]) return true;
  if (window.google_tag_data?.tidr?.container?.[normalized]) return true;
  if (
    document.querySelector(
      `script[src*="googletagmanager.com/gtag/js"][src*="${normalized}"]`
    )
  ) {
    return true;
  }
  return false;
}

function injectDirectGtagScript(primaryId: string, adsId: string, gaId: string) {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !primaryId ||
    !window.gtag
  ) {
    return;
  }

  if (
    !document.querySelector(
      'script[data-grsei-gtag="true"], script[src*="googletagmanager.com/gtag/js"]'
    )
  ) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
    script.setAttribute('data-grsei-gtag', 'true');
    document.head.appendChild(script);
    window.gtag('js', new Date());
  }

  if (!window.__grseiConfiguredTagIds) {
    window.__grseiConfiguredTagIds = new Set<string>();
  }

  if (adsId && !window.__grseiConfiguredTagIds.has(adsId) && !isTagLoadedInRuntime(adsId)) {
    window.gtag('config', adsId);
    window.__grseiConfiguredTagIds.add(adsId);
  }
  if (gaId && !window.__grseiConfiguredTagIds.has(gaId) && !isTagLoadedInRuntime(gaId)) {
    window.gtag('config', gaId, { send_page_view: false });
    window.__grseiConfiguredTagIds.add(gaId);
  }
}

/**
 * Ensures dataLayer/gtag command queue exists and avoids competing gtag.js injection
 * when Google Tag Manager (GTM-K9NTNBGP) already loads AW-18595148019.
 * If GTM has not registered AW-18595148019 after loading,
 * safely activates gtag.js?id=AW-18595148019 once without duplicating tags.
 * Never loads gtag.js using a GTM container ID.
 */
export function ensureGoogleTagsInitialized(rawConfig?: GoogleAdsConfig): {
  adsId: string;
  gaId: string;
} {
  const cfg = resolveGoogleAdsConfig(rawConfig);
  const adsId = isValidGoogleAdsId(cfg.googleAdsId) ? cfg.googleAdsId.toUpperCase() : '';
  const gaId = isValidGaMeasurementId(cfg.gaMeasurementId)
    ? cfg.gaMeasurementId!.toUpperCase()
    : '';

  if (typeof window === 'undefined' || (!adsId && !gaId)) {
    return { adsId, gaId };
  }

  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
  }

  if (!window.__grseiConfiguredTagIds) {
    window.__grseiConfiguredTagIds = new Set<string>();
    for (const entry of window.dataLayer) {
      if (
        entry &&
        typeof entry === 'object' &&
        (entry as IArguments)[0] === 'config' &&
        typeof (entry as IArguments)[1] === 'string'
      ) {
        window.__grseiConfiguredTagIds.add(String((entry as IArguments)[1]).toUpperCase());
      } else if (
        Array.isArray(entry) &&
        entry[0] === 'config' &&
        typeof entry[1] === 'string'
      ) {
        window.__grseiConfiguredTagIds.add(entry[1].toUpperCase());
      }
    }
  }

  const gtmActive = isGtmPresent();
  const primaryId = adsId || gaId;

  if (gtmActive) {
    // Google Tag Manager (GTM-K9NTNBGP) is active in index.html and manages Google tags.
    // Record already-loaded runtime tags without injecting a competing gtag.js script.
    if (adsId && isTagLoadedInRuntime(adsId)) {
      window.__grseiConfiguredTagIds.add(adsId);
    }
    if (gaId && isTagLoadedInRuntime(gaId)) {
      window.__grseiConfiguredTagIds.add(gaId);
    }
    return { adsId, gaId };
  }

  injectDirectGtagScript(primaryId, adsId, gaId);
  return { adsId, gaId };
}

function normalizeRouteKey(pagePath: string): string {
  const withoutHash = pagePath.split('#')[0] || '/';
  const [pathnameRaw, queryRaw] = withoutHash.split('?');
  const normalizedPathname = pathnameRaw.replace(/\/+$/, '') || '/';
  return queryRaw ? `${normalizedPathname}?${queryRaw}` : normalizedPathname;
}

function isExcludedInternalRoute(routeKey: string): boolean {
  const pathname = routeKey.split('?')[0] || '/';
  return pathname.startsWith('/admin') || pathname.startsWith('/deployment');
}

export function trackProgrammePageView(
  pagePath: string,
  pageTitle: string,
  programmeSlug?: string
) {
  const routeKey = normalizeRouteKey(pagePath);
  if (isExcludedInternalRoute(routeKey) || typeof window === 'undefined') return;

  const dedupeKey = `programme_view:${routeKey}:${programmeSlug || 'overview'}`;
  const fired = getFiredConversionSet();
  if (fired?.has(dedupeKey)) return;
  fired?.add(dedupeKey);

  pushGtmDataLayerEvent('programme_page_view', {
    page_path: routeKey,
    page_title: pageTitle,
    ...(programmeSlug ? { programme_slug: programmeSlug } : {}),
  });
}

export function trackGooglePageView(
  rawConfig: GoogleAdsConfig | undefined,
  pagePath: string,
  pageTitle: string
) {
  const routeKey = normalizeRouteKey(pagePath);
  if (isExcludedInternalRoute(routeKey)) return;

  const { adsId, gaId } = ensureGoogleTagsInitialized(rawConfig);
  if (typeof window === 'undefined') return;

  if (isGtmPresent()) {
    // Push clean GTM dataLayer event for SPA route navigation without firing duplicate gtag page_view
    pushGtmDataLayerEvent('page_view', {
      page_path: routeKey,
      page_title: pageTitle,
      page_location: window.location.href,
    });
  } else if ((adsId || gaId) && window.gtag) {
    window.gtag('event', 'page_view', {
      page_path: routeKey,
      page_title: pageTitle,
      page_location: window.location.href,
    });
  }

  if (
    routeKey === '/programmes' ||
    routeKey.startsWith('/programmes?') ||
    routeKey === '/our-work' ||
    routeKey.startsWith('/our-work?')
  ) {
    trackProgrammePageView(routeKey, pageTitle);
  }
}

/**
 * Optional Page View conversion helper. Only fires if an admin or env var explicitly provides
 * a verified conversion label; never fires artificial conversions for ordinary page views by default.
 */
export function trackGoogleAdsPageViewConversion(
  rawConfig: GoogleAdsConfig | undefined,
  pagePath: string
) {
  const routeKey = normalizeRouteKey(pagePath);
  if (isExcludedInternalRoute(routeKey)) return;

  const cfg = resolveGoogleAdsConfig(rawConfig);
  const label = sanitizeLabel(cfg.pageViewLabel);
  if (!label) return;

  const { adsId } = ensureGoogleTagsInitialized(cfg);
  if (!adsId || typeof window === 'undefined' || !window.gtag) return;

  const dedupeKey = `pageview:${adsId}/${label}:${routeKey}`;
  const fired = getFiredConversionSet();
  if (fired?.has(dedupeKey)) return;
  fired?.add(dedupeKey);

  window.gtag('event', 'conversion', {
    send_to: `${adsId}/${label}`,
  });
}

/**
 * Records a genuine Contact form conversion (AW-18595148019/bIEPCLegt8QdEPPh7aJF)
 * strictly after confirmed backend delivery, deduplicated against repeat clicks or
 * identical resubmissions. When Google Tag Manager (GTM-K9NTNBGP) is present, pushes
 * the clean `grsei_contact_form_success` custom event to `window.dataLayer` instead of
 * firing a duplicate hardcoded `gtag('event', 'conversion', ...)`.
 */
export function trackContactConversion(
  rawConfig: GoogleAdsConfig | undefined,
  options?: {
    value?: number;
    currency?: string;
    dedupeKey?: string;
    submissionId?: string;
  }
): boolean {
  if (typeof window === 'undefined') return false;

  const cfg = resolveGoogleAdsConfig(rawConfig);
  const adsId = isValidGoogleAdsId(cfg.googleAdsId)
    ? cfg.googleAdsId.toUpperCase()
    : DEFAULT_GOOGLE_ADS_ID;
  const label =
    sanitizeLabel(cfg.contactLabel) || DEFAULT_CONTACT_CONVERSION_LABEL;

  const rawValue = options?.value;
  const value =
    typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue > 0
      ? rawValue
      : 1.0;
  const currency = (options?.currency || 'USD').toUpperCase();
  const sendTo = `${adsId}/${label}`;

  const fired = getFiredConversionSet();
  const dedupeKeys = [
    options?.dedupeKey ? `contact:payload:${options.dedupeKey}` : '',
    options?.submissionId ? `contact:id:${options.submissionId}` : '',
  ].filter(Boolean);

  if (dedupeKeys.length === 0) {
    dedupeKeys.push('contact:session');
  }

  if (dedupeKeys.some((key) => fired?.has(key))) {
    return false;
  }
  dedupeKeys.forEach((key) => fired?.add(key));

  const transactionId =
    options?.submissionId?.trim() || `grsei-contact-${Date.now()}`;

  if (isGtmPresent()) {
    if (!window.dataLayer) {
      window.dataLayer = [];
    }
    window.dataLayer.push({
      event: 'grsei_contact_form_success',
      send_to: sendTo,
      conversion_id: adsId,
      conversion_label: label,
      value,
      currency,
      transaction_id: transactionId,
    });
    pushGtmDataLayerEvent('contact_form_submit', {
      form_type: 'contact',
      value,
      currency,
      transaction_id: transactionId,
    });
    return true;
  }

  ensureGoogleTagsInitialized(cfg);
  if (!window.gtag) return false;

  pushGtmDataLayerEvent('contact_form_submit', {
    form_type: 'contact',
    value,
    currency,
    transaction_id: transactionId,
  });

  window.gtag('event', 'conversion', {
    send_to: sendTo,
    value,
    currency,
    transaction_id: transactionId,
  });
  return true;
}

/**
 * Records outbound GlobalGiving click / form-redirect intent ONLY (non-conversion).
 * Pushes `donation_button_click` to dataLayer and never fires a Google Ads conversion on button click.
 */
export function trackDonationCheckoutInitiated(
  rawConfig: GoogleAdsConfig | undefined,
  options?: { value?: number; source?: string }
) {
  const cfg = resolveGoogleAdsConfig(rawConfig);
  const { adsId, gaId } = ensureGoogleTagsInitialized(cfg);
  if (typeof window === 'undefined') return;

  const hasValidValue =
    typeof options?.value === 'number' &&
    Number.isFinite(options.value) &&
    options.value > 0;

  pushGtmDataLayerEvent('donation_button_click', {
    donation_source: options?.source || 'globalgiving_outbound',
    ...(hasValidValue ? { value: options!.value, currency: 'USD' } : {}),
  });

  if ((!adsId && !gaId) || !window.gtag) return;

  window.gtag('event', 'begin_checkout', {
    event_category: 'GRSEI Donation Intent',
    event_label: options?.source || 'globalgiving_outbound',
    ...(adsId ? { send_to: adsId } : {}),
    ...(hasValidValue ? { value: options!.value, currency: 'USD' } : {}),
  });
}

export function trackVolunteerApplicationSubmit(options?: {
  source?: string;
  dedupeKey?: string;
}) {
  if (typeof window === 'undefined') return;
  const fired = getFiredConversionSet();
  const key = `volunteer:${options?.dedupeKey || 'default'}`;
  if (fired?.has(key)) return;
  fired?.add(key);

  pushGtmDataLayerEvent('volunteer_application_submit', {
    form_type: options?.source || 'volunteer_application',
  });
}

export function trackWhatsAppClick(pagePath?: string) {
  if (typeof window === 'undefined') return;
  const routeKey = normalizeRouteKey(pagePath || window.location.pathname);
  if (isExcludedInternalRoute(routeKey)) return;

  pushGtmDataLayerEvent('whatsapp_click', {
    contact_channel: 'whatsapp',
    page_path: routeKey,
  });
}

export function trackEmailClick(pagePath?: string) {
  if (typeof window === 'undefined') return;
  const routeKey = normalizeRouteKey(pagePath || window.location.pathname);
  if (isExcludedInternalRoute(routeKey)) return;

  pushGtmDataLayerEvent('email_click', {
    contact_channel: 'email',
    page_path: routeKey,
  });
}

/**
 * Preparation hook for future confirmed donations (e.g. GlobalGiving webhook/callback).
 * Fires a Google Ads conversion ONLY when a genuine verified confirmation ID, positive amount,
 * AND an explicitly configured Donation conversion label are present.
 */
export function trackVerifiedDonationConversion(
  rawConfig: GoogleAdsConfig | undefined,
  verification: { confirmationId: string; amount: number; currency?: string }
) {
  const confirmationId = verification.confirmationId.trim();
  if (!confirmationId || !Number.isFinite(verification.amount) || verification.amount <= 0) {
    return;
  }

  const cfg = resolveGoogleAdsConfig(rawConfig);
  const label = sanitizeLabel(cfg.donationLabel);
  const { adsId } = ensureGoogleTagsInitialized(cfg);
  if (!adsId || !label || typeof window === 'undefined' || !window.gtag) return;

  const dedupeKey = `donation:${adsId}/${label}:${confirmationId}`;
  const fired = getFiredConversionSet();
  if (fired?.has(dedupeKey)) return;
  fired?.add(dedupeKey);

  window.gtag('event', 'conversion', {
    send_to: `${adsId}/${label}`,
    value: verification.amount,
    currency: (verification.currency || 'USD').toUpperCase(),
    transaction_id: confirmationId,
  });
}

/**
 * Newsletter signup tracking helper.
 * Fires a standard sign_up event after confirmed server signup, and only fires a Google Ads
 * conversion if a dedicated newsletterLabel has been explicitly configured.
 */
export function trackNewsletterSignup(
  rawConfig: GoogleAdsConfig | undefined,
  options?: { dedupeKey?: string }
) {
  trackGoogleAdsConversion(rawConfig, 'newsletter', {
    dedupeKey: options?.dedupeKey || 'newsletter-signup',
  });
}

export function trackGoogleAdsConversion(
  rawConfig: GoogleAdsConfig | undefined,
  action: GoogleConversionAction,
  options?: { value?: number; currency?: string; labelOverride?: string; dedupeKey?: string }
) {
  const cfg = resolveGoogleAdsConfig(rawConfig);
  const { adsId, gaId } = ensureGoogleTagsInitialized(cfg);
  if (typeof window === 'undefined') return;

  const fired = getFiredConversionSet();
  if (options?.dedupeKey) {
    const key = `action:${action}:${options.dedupeKey}`;
    if (fired?.has(key)) return;
    fired?.add(key);
  }

  const currency = (options?.currency || 'USD').toUpperCase();

  const gtmEventMap: Partial<Record<GoogleConversionAction, string>> = {
    contact: 'contact_form_submit',
    partnership: 'partner_application_submit',
    newsletter: 'newsletter_signup',
    talent_join: 'talent_registration_submit',
  };
  const gtmEventName = gtmEventMap[action];
  if (gtmEventName) {
    pushGtmDataLayerEvent(gtmEventName, {
      action_category: action,
      ...(typeof options?.value === 'number' && Number.isFinite(options.value)
        ? { value: options.value, currency }
        : {}),
    });
  }

  if ((!adsId && !gaId) || !window.gtag) return;

  const eventMap: Record<GoogleConversionAction, string> = {
    contact: 'generate_lead',
    partnership: 'generate_lead',
    newsletter: 'sign_up',
    talent_join: 'sign_up',
    engagement: 'user_engagement',
  };

  window.gtag('event', eventMap[action], {
    event_category: 'GRSEI Ad Grant',
    event_label: action,
    ...(adsId ? { send_to: adsId } : {}),
    ...(typeof options?.value === 'number'
      ? { value: options.value, currency }
      : {}),
  });

  if (!adsId) return;

  const labelMap: Record<GoogleConversionAction, string | undefined> = {
    contact: cfg.contactLabel,
    partnership: cfg.partnerLabel,
    newsletter: cfg.newsletterLabel,
    talent_join: cfg.talentLabel,
    engagement: undefined,
  };

  const label = sanitizeLabel(options?.labelOverride || labelMap[action]);
  // Under GTM-K9NTNBGP, Contact conversions must fire solely through `grsei_contact_form_success`
  if (label && !(action === 'contact' && isGtmPresent())) {
    const transactionId =
      action === 'contact' ? `grsei-contact-${Date.now()}` : undefined;
    window.gtag('event', 'conversion', {
      send_to: `${adsId}/${label}`,
      ...(typeof options?.value === 'number'
        ? { value: options.value, currency }
        : {}),
      ...(transactionId ? { transaction_id: transactionId } : {}),
    });
  }
}
