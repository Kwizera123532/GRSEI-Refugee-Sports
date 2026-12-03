import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { CmsState, GrseiMedia } from '../types';
import { DEFAULT_CMS_STATE } from '../data/defaults';
import { fetchCmsFromSupabase, fetchPublishedMedia } from '../lib/supabase';

function mergeCmsWithDefaults(loaded: CmsState): CmsState {
  const defaultWomen = DEFAULT_CMS_STATE.programmes.find(
    (p) => p.id === 'womens-skills-livelihoods'
  );
  const mergedProgrammes = loaded.programmes.map((prog) => {
    if (
      prog.id === 'womens-skills-livelihoods' &&
      defaultWomen &&
      (!prog.secondaryImage ||
        prog.image.includes('programme_womens_skills_1796112630320'))
    ) {
      return {
        ...prog,
        image: defaultWomen.image,
        imageCaption: defaultWomen.imageCaption,
        secondaryImage: defaultWomen.secondaryImage,
        secondaryImageCaption: defaultWomen.secondaryImageCaption,
      };
    }
    return prog;
  });

  const defaultHomepage = DEFAULT_CMS_STATE.homepage;
  const loadedHp = loaded.homepage || ({} as typeof defaultHomepage);
  const hasStaleDonateCopy =
    /donorbox|betterworld/i.test(loadedHp.donateCardDescription || '') ||
    /donorbox|betterworld/i.test(loadedHp.donateDescription || '') ||
    loadedHp.donateHeading === 'Hope Through Sports: Empower Refugee Youth' ||
    loadedHp.donateCardTitle === 'Empowering Young Lives. Building Peace.';

  const mergedHomepage = {
    ...defaultHomepage,
    ...loadedHp,
    donateEyebrow: hasStaleDonateCopy
      ? defaultHomepage.donateEyebrow
      : loadedHp.donateEyebrow || defaultHomepage.donateEyebrow,
    donateHeading: hasStaleDonateCopy
      ? defaultHomepage.donateHeading
      : loadedHp.donateHeading || defaultHomepage.donateHeading,
    donateDescription: hasStaleDonateCopy
      ? defaultHomepage.donateDescription
      : loadedHp.donateDescription || defaultHomepage.donateDescription,
    donateCardTitle: hasStaleDonateCopy
      ? defaultHomepage.donateCardTitle
      : loadedHp.donateCardTitle || defaultHomepage.donateCardTitle,
    donateCardDescription: hasStaleDonateCopy
      ? defaultHomepage.donateCardDescription
      : loadedHp.donateCardDescription || defaultHomepage.donateCardDescription,
    factsStrip:
      loaded.homepage?.factsStrip && loaded.homepage.factsStrip.length > 0
        ? loaded.homepage.factsStrip
        : DEFAULT_CMS_STATE.homepage.factsStrip,
  };

  const mergedStories = (loaded.stories || DEFAULT_CMS_STATE.stories).map((story) => {
    if (
      story.id === 'story-hope-through-sports' &&
      /donorbox|betterworld/i.test(`${story.title} ${story.summary} ${story.content}`)
    ) {
      const updatedDefault = DEFAULT_CMS_STATE.stories.find(
        (s) => s.id === 'story-hope-through-sports'
      );
      return updatedDefault || story;
    }
    return story;
  });

  return {
    ...loaded,
    homepage: mergedHomepage,
    stories: mergedStories,
    about: {
      ...DEFAULT_CMS_STATE.about!,
      ...(loaded.about || {}),
    },
    siteSettings: {
      ...DEFAULT_CMS_STATE.siteSettings!,
      ...(loaded.siteSettings || {}),
    },
    programmes: mergedProgrammes,
    paymentProviders: DEFAULT_CMS_STATE.paymentProviders,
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
      pageViewLabel:
        loaded.googleAds?.pageViewLabel ||
        DEFAULT_CMS_STATE.googleAds?.pageViewLabel ||
        '',
      contactLabel:
        loaded.googleAds?.contactLabel ||
        DEFAULT_CMS_STATE.googleAds?.contactLabel ||
        '',
    },
  };
}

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
      if (res.ok && res.status !== 204) {
        const payload = await res.json().catch(() => null);
        if (payload && payload.homepage && Array.isArray(payload.programmes)) {
          setCms(mergeCmsWithDefaults(payload as CmsState));
          return;
        }
      }
    } catch {
      // Static hosting or offline: fall through to Supabase CMS lookup
    }

    const supaCms = await fetchCmsFromSupabase();
    if (supaCms) {
      setCms(mergeCmsWithDefaults(supaCms));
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
