import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { CmsState, GrseiMedia } from '../types';
import { DEFAULT_CMS_STATE } from '../data/defaults';
import { fetchCmsFromSupabase, fetchPublishedMedia } from '../lib/supabase';

function sanitizePublicText(text: string | undefined, fallback: string): string {
  if (!text) return fallback;
  if (/730\/43\/P\/CAB\/2025|Reg\.\s*No\.|submit two social media links|15 minutes\s*[–-]\s*4 hours|Level 1 Bronze/i.test(text)) {
    return fallback;
  }
  return text;
}

function mergeCmsWithDefaults(loaded: CmsState): CmsState {
  const mergedProgrammes = DEFAULT_CMS_STATE.programmes.map((defProg) => {
    const loadedProg = (loaded.programmes || []).find(
      (p) => p.id === defProg.id || p.slug === defProg.slug
    );
    if (!loadedProg) return defProg;
    return {
      ...defProg,
      ...loadedProg,
      title: loadedProg.title || defProg.title,
      shortSummary: loadedProg.shortSummary || defProg.shortSummary,
      description: loadedProg.description || defProg.description,
      image: loadedProg.image && !loadedProg.image.includes('programme_womens_skills_1796112630320')
        ? loadedProg.image
        : defProg.image,
      secondaryImage: loadedProg.secondaryImage || defProg.secondaryImage,
      secondaryImageCaption: loadedProg.secondaryImageCaption || defProg.secondaryImageCaption,
      audience: loadedProg.audience || defProg.audience,
      outcomes: loadedProg.outcomes && loadedProg.outcomes.length > 0 ? loadedProg.outcomes : defProg.outcomes,
    };
  });

  const defaultHomepage = DEFAULT_CMS_STATE.homepage;
  const loadedHp = loaded.homepage || ({} as typeof defaultHomepage);
  const hasStaleDonateCopy =
    /donorbox|betterworld/i.test(loadedHp.donateCardDescription || '') ||
    /donorbox|betterworld/i.test(loadedHp.donateDescription || '') ||
    loadedHp.donateHeading === 'Hope Through Sports: Empower Refugee Youth' ||
    loadedHp.donateCardTitle === 'Empowering Young Lives. Building Peace.';

  const hasLegacyFactsStrip =
    !loadedHp.factsStrip ||
    loadedHp.factsStrip.length === 0 ||
    loadedHp.factsStrip.some((f) =>
      /730\/43\/P\/CAB\/2025|Official Registration|Verified Metrics Only/i.test(
        `${f.label} ${f.value}`
      )
    );

  const mergedHomepage = {
    ...defaultHomepage,
    ...loadedHp,
    heroBadge: sanitizePublicText(loadedHp.heroBadge, defaultHomepage.heroBadge || ''),
    heroHeadline: loadedHp.heroHeadline || defaultHomepage.heroHeadline,
    heroSubheadline: sanitizePublicText(loadedHp.heroSubheadline, defaultHomepage.heroSubheadline),
    heroPrimaryCtaLabel: defaultHomepage.heroPrimaryCtaLabel,
    heroSecondaryCtaLabel: defaultHomepage.heroSecondaryCtaLabel,
    talentDescription: sanitizePublicText(loadedHp.talentDescription, defaultHomepage.talentDescription || ''),
    featuredAnnouncement: sanitizePublicText(loadedHp.featuredAnnouncement, defaultHomepage.featuredAnnouncement),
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
    factsStrip: hasLegacyFactsStrip ? defaultHomepage.factsStrip : loadedHp.factsStrip,
  };

  const rawStories = loaded.stories && loaded.stories.length > 0 ? loaded.stories : DEFAULT_CMS_STATE.stories;
  const mergedStories = rawStories
    .filter((s) => !/730\/43\/P\/CAB\/2025/i.test(`${s.title} ${s.summary} ${s.content}`))
    .map((story) => {
      const defMatch = DEFAULT_CMS_STATE.stories.find((d) => d.id === story.id);
      if (
        story.id === 'story-hope-through-sports' &&
        /donorbox|betterworld/i.test(`${story.title} ${story.summary} ${story.content}`)
      ) {
        return defMatch || story;
      }
      if (!story.image && defMatch?.image) {
        return { ...story, image: defMatch.image };
      }
      return story;
    });

  const finalStories = mergedStories.length > 0 ? mergedStories : DEFAULT_CMS_STATE.stories;

  const defaultTu = DEFAULT_CMS_STATE.talentUnbound!;
  const loadedTu = loaded.talentUnbound;
  const rawCreatorStories = Array.isArray(loadedTu?.creatorStories)
    ? loadedTu.creatorStories
    : [];

  // Build deduplicated map preserving pioneering creators permanently with immutable historical records
  const pioneerById = new Map(
    defaultTu.creatorStories.map((p) => [p.id, p])
  );
  const pioneerByName = new Map(
    defaultTu.creatorStories.map((p) => [p.name.trim().toLowerCase(), p])
  );

  const mergedPioneerMap = new Map<string, typeof defaultTu.creatorStories[number]>();
  defaultTu.creatorStories.forEach((pioneer) => {
    mergedPioneerMap.set(pioneer.id, { ...pioneer });
  });

  const extraCreators: typeof defaultTu.creatorStories = [];
  const seenNonPioneerKeys = new Set<string>();

  for (const item of rawCreatorStories) {
    if (!item || !item.name?.trim()) continue;
    const normName = item.name.trim().toLowerCase();
    const matchedPioneer = pioneerById.get(item.id) || pioneerByName.get(normName);

    if (matchedPioneer) {
      mergedPioneerMap.set(matchedPioneer.id, {
        ...matchedPioneer,
        achievementSummary: item.achievementSummary?.trim() || matchedPioneer.achievementSummary,
        currentFollowersNote: item.currentFollowersNote || '',
        photoUrl: item.photoUrl || '',
        photoCaption: item.photoCaption || '',
        verifiedSocialLinks: Array.isArray(item.verifiedSocialLinks)
          ? item.verifiedSocialLinks
          : [],
        // Permanent visibility & pioneer status cannot be turned off or overwritten
        isPioneer: true,
        featured: true,
        historicalMilestoneRecord: matchedPioneer.historicalMilestoneRecord,
        reportedMilestoneLabel: matchedPioneer.reportedMilestoneLabel,
        reportedMilestoneValue: matchedPioneer.reportedMilestoneValue,
        secondaryMilestoneLabel: matchedPioneer.secondaryMilestoneLabel,
        secondaryMilestoneValue: matchedPioneer.secondaryMilestoneValue,
        highlights: matchedPioneer.highlights,
      });
    } else {
      const dedupeKey = `${item.id}::${normName}`;
      if (seenNonPioneerKeys.has(normName) || seenNonPioneerKeys.has(dedupeKey)) {
        continue;
      }
      seenNonPioneerKeys.add(normName);
      seenNonPioneerKeys.add(dedupeKey);
      extraCreators.push({
        ...item,
        isPioneer: false,
        featured: item.featured !== false,
        highlights: Array.isArray(item.highlights) ? item.highlights : [],
        verifiedSocialLinks: Array.isArray(item.verifiedSocialLinks)
          ? item.verifiedSocialLinks
          : [],
      });
    }
  }

  const mergedTalentUnbound = {
    slogan: loadedTu?.slogan || defaultTu.slogan,
    sloganSupportingText:
      loadedTu?.sloganSupportingText || defaultTu.sloganSupportingText,
    journeyHeading: loadedTu?.journeyHeading || defaultTu.journeyHeading,
    journeySubtitle: loadedTu?.journeySubtitle || defaultTu.journeySubtitle,
    aboutHeading: loadedTu?.aboutHeading || defaultTu.aboutHeading,
    aboutStoryParagraphs:
      Array.isArray(loadedTu?.aboutStoryParagraphs) &&
      loadedTu.aboutStoryParagraphs.length > 0
        ? loadedTu.aboutStoryParagraphs
        : defaultTu.aboutStoryParagraphs,
    creatorStories: [
      ...Array.from(mergedPioneerMap.values()),
      ...extraCreators,
    ],
  };

  const mergedHomeUpdates = Array.isArray(loaded.homeUpdates)
    ? loaded.homeUpdates.filter(
        (u) =>
          u &&
          typeof u.id === 'string' &&
          typeof u.title === 'string' &&
          !/730\/43\/P\/CAB\/2025/i.test(`${u.title} ${u.message || ''}`)
      )
    : [];

  return {
    ...loaded,
    homepage: mergedHomepage,
    homeUpdates: mergedHomeUpdates,
    stories: finalStories,
    about: {
      ...DEFAULT_CMS_STATE.about!,
      ...(loaded.about || {}),
    },
    siteSettings: {
      ...DEFAULT_CMS_STATE.siteSettings!,
      ...(loaded.siteSettings || {}),
    },
    talentUnbound: mergedTalentUnbound,
    programmes: mergedProgrammes,
    partners: [
      ...(Array.isArray(loaded.partners) ? loaded.partners : DEFAULT_CMS_STATE.partners).map((partner) => {
        const approvedReference = DEFAULT_CMS_STATE.partners.find(
          (item) =>
            ['ref-global-compact-on-refugees', 'ref-unhcr'].includes(item.id) &&
            (partner.id === item.id ||
              partner.name?.trim().toLowerCase() === item.name.trim().toLowerCase())
        );
        // Preserve Admin Portal logo uploads while enforcing the approved relationship wording.
        return approvedReference
          ? {
              ...partner,
              name: approvedReference.name,
              sector: approvedReference.sector,
              relationshipStatus: 'confirmed' as const,
              website: approvedReference.website,
              relationshipNote: approvedReference.relationshipNote,
            }
          : partner;
      }),
      ...DEFAULT_CMS_STATE.partners.filter(
        (defaultPartner) =>
          ['ref-global-compact-on-refugees', 'ref-unhcr'].includes(defaultPartner.id) &&
          !(Array.isArray(loaded.partners) ? loaded.partners : []).some(
            (partner) => partner.id === defaultPartner.id ||
              partner.name?.trim().toLowerCase() === defaultPartner.name.trim().toLowerCase()
          )
      ),
    ],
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
