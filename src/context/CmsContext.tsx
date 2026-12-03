import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { CmsState, GrseiMedia } from '../types';
import { DEFAULT_CMS_STATE } from '../data/defaults';
import { fetchPublishedMedia } from '../lib/supabase';

interface CmsContextValue {
  cms: CmsState;
  media: GrseiMedia[];
  mediaLoading: boolean;
  mediaError: string | null;
  globalSearchQuery: string;
  setGlobalSearchQuery: (query: string) => void;
  refreshMedia: () => Promise<void>;
  refreshCms: () => Promise<void>;
  updateCmsLocal: (next: CmsState) => void;
}

const CmsContext = createContext<CmsContextValue>({
  cms: DEFAULT_CMS_STATE,
  media: [],
  mediaLoading: true,
  mediaError: null,
  globalSearchQuery: '',
  setGlobalSearchQuery: () => {},
  refreshMedia: async () => {},
  refreshCms: async () => {},
  updateCmsLocal: () => {},
});

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [cms, setCms] = useState<CmsState>(DEFAULT_CMS_STATE);
  const [media, setMedia] = useState<GrseiMedia[]>([]);
  const [mediaLoading, setMediaLoading] = useState<boolean>(true);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');

  const refreshCms = useCallback(async () => {
    try {
      const res = await fetch('/api/cms');
      if (res.ok) {
        const payload = await res.json();
        if (payload && payload.homepage && Array.isArray(payload.programmes)) {
          const loaded = payload as CmsState;
          setCms({
            ...loaded,
            googleAds: {
              ...(DEFAULT_CMS_STATE.googleAds || { googleAdsId: '' }),
              ...(loaded.googleAds || {}),
              googleAdsId:
                loaded.googleAds?.googleAdsId ||
                DEFAULT_CMS_STATE.googleAds?.googleAdsId ||
                '',
              gaMeasurementId:
                loaded.googleAds?.gaMeasurementId ||
                DEFAULT_CMS_STATE.googleAds?.gaMeasurementId ||
                '',
            },
          });
        }
      }
    } catch {
      // Static hosting fallback: keep DEFAULT_CMS_STATE cleanly
    }
  }, []);

  const refreshMedia = useCallback(async () => {
    setMediaLoading(true);
    setMediaError(null);
    const { data, error } = await fetchPublishedMedia();
    setMedia(data);
    setMediaError(error);
    setMediaLoading(false);
  }, []);

  useEffect(() => {
    void refreshCms();
    void refreshMedia();
  }, [refreshCms, refreshMedia]);

  const updateCmsLocal = useCallback((next: CmsState) => {
    setCms(next);
  }, []);

  return (
    <CmsContext.Provider
      value={{
        cms,
        media,
        mediaLoading,
        mediaError,
        globalSearchQuery,
        setGlobalSearchQuery,
        refreshMedia,
        refreshCms,
        updateCmsLocal,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
}

export function useCms() {
  return useContext(CmsContext);
}
