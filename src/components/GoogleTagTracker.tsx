import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCms } from '../context/CmsContext';
import {
  ensureGoogleTagsInitialized,
  trackGooglePageView,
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

  useEffect(() => {
    const pagePath = `${location.pathname}${location.search}`;
    const isAdminOrInternal =
      location.pathname.startsWith('/admin') ||
      location.pathname.startsWith('/deployment');

    // Initial mount: ensure tag/consent queue initialization without duplicating initial page_view
    // or creating artificial conversion events on ordinary page loads.
    if (lastTrackedUrlRef.current === null) {
      lastTrackedUrlRef.current = pagePath;
      ensureGoogleTagsInitialized(cmsGoogleAdsRef.current);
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
