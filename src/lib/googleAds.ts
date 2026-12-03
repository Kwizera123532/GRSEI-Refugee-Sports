import type { GoogleAdsConfig } from '../types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __grseiConfiguredTagIds?: Set<string>;
    __grseiFiredConversions?: Set<string>;
  }
}

export const DEFAULT_GOOGLE_ADS_ID = 'AW-18595148019';
export const DEFAULT_PAGE_VIEW_CONVERSION_LABEL = 'ZmKkCLyn0sIdEPPh7aJF';
export const DEFAULT_CONTACT_CONVERSION_LABEL = 'bIEPCLegt8QdEPPh7aJF';
export const PAGE_VIEW_CONVERSION_ROUTE = '/donate';

export type GoogleConversionAction =
  | 'donation'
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

export function resolveGoogleAdsConfig(cmsConfig?: GoogleAdsConfig): GoogleAdsConfig {
  const envAds = (import.meta.env.VITE_GOOGLE_ADS_ID || '').trim();
  const envGa = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();

  return {
    googleAdsId: (cmsConfig?.googleAdsId || envAds || DEFAULT_GOOGLE_ADS_ID).trim(),
    gaMeasurementId: (cmsConfig?.gaMeasurementId || envGa).trim(),
    pageViewLabel: (
      cmsConfig?.pageViewLabel ||
      import.meta.env.VITE_GADS_PAGEVIEW_LABEL ||
      DEFAULT_PAGE_VIEW_CONVERSION_LABEL
    ).trim(),
    donationLabel: (
      cmsConfig?.donationLabel ||
      import.meta.env.VITE_GADS_DONATION_LABEL ||
      ''
    ).trim(),
    contactLabel: (
      cmsConfig?.contactLabel ||
      import.meta.env.VITE_GADS_CONTACT_LABEL ||
      DEFAULT_CONTACT_CONVERSION_LABEL
    ).trim(),
    partnerLabel: (
      cmsConfig?.partnerLabel ||
      import.meta.env.VITE_GADS_PARTNER_LABEL ||
      ''
    ).trim(),
    newsletterLabel: (
      cmsConfig?.newsletterLabel ||
      import.meta.env.VITE_GADS_NEWSLETTER_LABEL ||
      ''
    ).trim(),
    talentLabel: (
      cmsConfig?.talentLabel ||
      import.meta.env.VITE_GADS_TALENT_LABEL ||
      ''
    ).trim(),
  };
}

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

  const primaryId = adsId || gaId;

  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
    window.gtag('js', new Date());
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
  }

  if (!window.__grseiConfiguredTagIds) {
    window.__grseiConfiguredTagIds = new Set<string>();
  }

  if (adsId && !window.__grseiConfiguredTagIds.has(adsId)) {
    window.gtag('config', adsId, { send_page_view: false });
    window.__grseiConfiguredTagIds.add(adsId);
  }
  if (gaId && !window.__grseiConfiguredTagIds.has(gaId)) {
    window.gtag('config', gaId, { send_page_view: false });
    window.__grseiConfiguredTagIds.add(gaId);
  }

  return { adsId, gaId };
}

export function trackGooglePageView(
  rawConfig: GoogleAdsConfig | undefined,
  pagePath: string,
  pageTitle: string
) {
  const { adsId, gaId } = ensureGoogleTagsInitialized(rawConfig);
  if ((!adsId && !gaId) || typeof window === 'undefined' || !window.gtag) return;

  window.gtag('event', 'page_view', {
    page_path: pagePath,
    page_title: pageTitle,
    page_location: window.location.href,
    ...(adsId ? { send_to: adsId } : {}),
  });
}

/**
 * Fires the Google Ads Page view conversion event (AW-18595148019/ZmKkCLyn0sIdEPPh7aJF)
 * strictly on the dedicated conversion page (/donate), deduplicated per session.
 */
export function trackGoogleAdsPageViewConversion(
  rawConfig: GoogleAdsConfig | undefined,
  pathname: string
) {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  if (normalizedPath !== PAGE_VIEW_CONVERSION_ROUTE) return;

  const cfg = resolveGoogleAdsConfig(rawConfig);
  const { adsId } = ensureGoogleTagsInitialized(cfg);
  if (!adsId || typeof window === 'undefined' || !window.gtag) return;

  const label = sanitizeLabel(cfg.pageViewLabel);
  if (!label) return;

  const dedupeKey = `pageview:${adsId}/${label}:${normalizedPath}`;
  const fired = getFiredConversionSet();
  if (fired?.has(dedupeKey)) return;
  fired?.add(dedupeKey);

  window.gtag('event', 'conversion', {
    send_to: `${adsId}/${label}`,
  });
}

export function trackGoogleAdsConversion(
  rawConfig: GoogleAdsConfig | undefined,
  action: GoogleConversionAction,
  options?: { value?: number; currency?: string; labelOverride?: string; dedupeKey?: string }
) {
  const cfg = resolveGoogleAdsConfig(rawConfig);
  const { adsId, gaId } = ensureGoogleTagsInitialized(cfg);
  if ((!adsId && !gaId) || typeof window === 'undefined' || !window.gtag) return;

  const fired = getFiredConversionSet();
  if (options?.dedupeKey) {
    const key = `action:${action}:${options.dedupeKey}`;
    if (fired?.has(key)) return;
    fired?.add(key);
  }

  const currency = (options?.currency || 'USD').toUpperCase();

  const eventMap: Record<GoogleConversionAction, string> = {
    donation: 'begin_checkout',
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
    donation: cfg.donationLabel,
    contact: cfg.contactLabel,
    partnership: cfg.partnerLabel,
    newsletter: cfg.newsletterLabel,
    talent_join: cfg.talentLabel,
    engagement: undefined,
  };

  const label = sanitizeLabel(options?.labelOverride || labelMap[action]);
  if (label) {
    window.gtag('event', 'conversion', {
      send_to: `${adsId}/${label}`,
      ...(typeof options?.value === 'number'
        ? { value: options.value, currency }
        : {}),
    });
  }
}
