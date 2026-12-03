import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCms } from '../context/CmsContext';
import { ensureGoogleTagsInitialized, trackGooglePageView } from '../lib/googleAds';

export function GoogleTagTracker() {
  const location = useLocation();
  const { cms } = useCms();
  const hasTrackedInitialLoad = useRef(false);

  useEffect(() => {
    const pagePath = `${location.pathname}${location.search}`;
    if (!hasTrackedInitialLoad.current) {
      hasTrackedInitialLoad.current = true;
      ensureGoogleTagsInitialized(cms.googleAds);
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
