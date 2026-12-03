import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCms } from '../context/CmsContext';
import { ensureGoogleTagsInitialized, trackGooglePageView } from '../lib/googleAds';

export function GoogleTagTracker() {
  const location = useLocation();
  const { cms } = useCms();
  const lastTrackedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const pagePath = `${location.pathname}${location.search}`;
    if (lastTrackedUrlRef.current === null) {
      lastTrackedUrlRef.current = pagePath;
      ensureGoogleTagsInitialized(cms.googleAds);
      return;
    }

    if (lastTrackedUrlRef.current === pagePath) {
      ensureGoogleTagsInitialized(cms.googleAds);
      return;
    }

    lastTrackedUrlRef.current = pagePath;
    if (location.pathname.startsWith('/admin')) {
      return;
    }

    const timer = window.setTimeout(() => {
      trackGooglePageView(cms.googleAds, pagePath, document.title);
    }, 50);

    return () => {
      window.clearTimeout(timer);
    };
  }, [location.pathname, location.search, cms.googleAds]);

  return null;
}
