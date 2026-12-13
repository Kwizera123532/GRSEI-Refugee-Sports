import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCms } from '../context/CmsContext';
import {
  ensureGoogleTagsInitialized,
  trackEmailClick,
  trackGooglePageView,
  trackProgrammePageView,
  trackWhatsAppClick,
} from '../lib/googleAds';

export function GoogleTagTracker() {
  const location = useLocation();
  const { cms } = useCms();
  const lastTrackedUrlRef = useRef<string | null>(null);
  const cmsGoogleAdsRef = useRef(cms.googleAds);
  cmsGoogleAdsRef.current = cms.googleAds;

  useEffect(() => {
    ensureGoogleTagsInitialized(cms.googleAds);
  }, [cms.googleAds]);

  // Global delegated click tracker for WhatsApp and email (mailto) links without sending PII
  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = (anchor.getAttribute('href') || '').trim();
      if (!rawHref) return;

      const lowerHref = rawHref.toLowerCase();
      if (lowerHref.startsWith('mailto:')) {
        trackEmailClick(window.location.pathname);
        return;
      }

      if (
        lowerHref.startsWith('https://wa.me/') ||
        lowerHref.startsWith('http://wa.me/') ||
        lowerHref.startsWith('https://api.whatsapp.com/') ||
        lowerHref.startsWith('whatsapp://')
      ) {
        trackWhatsAppClick(window.location.pathname);
      }
    };

    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, []);

  useEffect(() => {
    const pagePath = `${location.pathname}${location.search}`;
    const isAdminOrInternal =
      location.pathname.startsWith('/admin') ||
      location.pathname.startsWith('/deployment');

    // Initial mount: ensure tag/consent queue initialization without duplicating initial page_view
    // while recording programme_page_view if landing directly on /programmes.
    if (lastTrackedUrlRef.current === null) {
      lastTrackedUrlRef.current = pagePath;
      ensureGoogleTagsInitialized(cmsGoogleAdsRef.current);
      if (location.pathname === '/programmes') {
        const timer = window.setTimeout(() => {
          trackProgrammePageView(pagePath, document.title);
        }, 50);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    // Ignore internal component updates / query-less re-renders on the same route
    if (lastTrackedUrlRef.current === pagePath) {
      return;
    }

    lastTrackedUrlRef.current = pagePath;
    if (isAdminOrInternal) {
      return;
    }

    const timer = window.setTimeout(() => {
      trackGooglePageView(cmsGoogleAdsRef.current, pagePath, document.title);
    }, 50);

    return () => {
      window.clearTimeout(timer);
    };
  }, [location.pathname, location.search]);

  return null;
}
