import type { GoogleAdsConfig } from '../types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __grseiConfiguredTagIds?: Set<string>;
  }
}

export const DEFAULT_GOOGLE_ADS_ID = 'AW-18595148019';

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

export function resolveGoogleAdsConfig(cmsConfig?: GoogleAdsConfig): GoogleAdsConfig {
  const envAds = (import.meta.env.VITE_GOOGLE_ADS_ID || '').trim();
  const envGa = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();

  return {
    googleAdsId: (cmsConfig?.googleAdsId || envAds || DEFAULT_GOOGLE_ADS_ID).trim(),
    gaMeasurementId: (cmsConfig?.gaMeasurementId || envGa).trim(),
    donationLabel: (
      cmsConfig?.donationLabel ||
      import.meta.env.VITE_GADS_DONATION_LABEL ||
      ''
    ).trim(),
    contactLabel: (
      cmsConfig?.contactLabel ||
      import.meta.env.VITE_GADS_CONTACT_LABEL ||
      ''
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

export function trackGoogleAdsConversion(
  rawConfig: GoogleAdsConfig | undefined,
  action: GoogleConversionAction,
  options?: { value?: number; labelOverride?: string }
) {
  const cfg = resolveGoogleAdsConfig(rawConfig);
  const { adsId, gaId } = ensureGoogleTagsInitialized(cfg);
  if ((!adsId && !gaId) || typeof window === 'undefined' || !window.gtag) return;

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
      ? { value: options.value, currency: 'USD' }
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
        ? { value: options.value, currency: 'USD' }
        : {}),
    });
  }
}
