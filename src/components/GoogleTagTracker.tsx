import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCms } from '../context/CmsContext';
import { trackGooglePageView } from '../lib/googleAds';

export function GoogleTagTracker() {
  const location = useLocation();
  const { cms } = useCms();

  useEffect(() => {
    const pagePath = `${location.pathname}${location.search}`;
    const timer = window.setTimeout(() => {
      trackGooglePageView(cms.googleAds, pagePath, document.title);
    }, 50);

    return () => {
      window.clearTimeout(timer);
    };
  }, [location.pathname, location.search, cms.googleAds]);

  return null;
}
