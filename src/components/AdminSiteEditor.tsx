import React, { useState } from 'react';
import {
  Save,
  ImagePlus,
  Video,
  Plus,
  Trash2,
  RotateCcw,
  FileText,
  Home,
  BookOpen,
  Info,
  Globe,
  Upload,
} from 'lucide-react';
import type { CmsState, ProgrammeItem, ImpactReportItem } from '../types';
import { DEFAULT_CMS_STATE, GENERATED_IMAGES, ORGANIZATION_INFO } from '../data/defaults';
import {
  getMediaPublicUrl,
  getYouTubeEmbedUrl,
  isSafeHttpUrl,
  uploadFileToStorage,
} from '../lib/supabase';
import { ResilientImage } from './ResilientImage';

interface AdminSiteEditorProps {
  cmsDraft: CmsState;
  setCmsDraft: React.Dispatch<React.SetStateAction<CmsState>>;
  savingCms: boolean;
  onSave: (nextState: CmsState) => Promise<void>;
  showNotice: (type: 'ok' | 'err', text: string) => void;
}

type EditorSection = 'hero_video' | 'home_sections' | 'programmes' | 'about_reports' | 'site_contact';

export function AdminSiteEditor({
  cmsDraft,
  setCmsDraft,
  savingCms,
  onSave,
  showNotice,
}: AdminSiteEditorProps) {
  const [section, setSection] = useState<EditorSection>('hero_video');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Add New Programme form state
  const [showAddProg, setShowAddProg] = useState(false);
  const [newProgTitle, setNewProgTitle] = useState('');
  const [newProgSummary, setNewProgSummary] = useState('');
  const [newProgDescription, setNewProgDescription] = useState('');

  const hp = cmsDraft.homepage;
  const about = cmsDraft.about || DEFAULT_CMS_STATE.about!;
  const site = cmsDraft.siteSettings || DEFAULT_CMS_STATE.siteSettings!;
  const factsStrip =
    hp.factsStrip && hp.factsStrip.length > 0
      ? hp.factsStrip
      : DEFAULT_CMS_STATE.homepage.factsStrip!;

  const updateHomepage = (patch: Partial<CmsState['homepage']>) => {
    setCmsDraft((prev) => ({
      ...prev,
      homepage: { ...prev.homepage, ...patch },
    }));
  };

  const updateAbout = (patch: Partial<NonNullable<CmsState['about']>>) => {
    setCmsDraft((prev) => ({
      ...prev,
      about: { ...(prev.about || DEFAULT_CMS_STATE.about!), ...patch },
    }));
  };

  const updateSite = (patch: Partial<NonNullable<CmsState['siteSettings']>>) => {
    setCmsDraft((prev) => ({
      ...prev,
      siteSettings: { ...(prev.siteSettings || DEFAULT_CMS_STATE.siteSettings!), ...patch },
    }));
  };

  const handleStorageUpload = async (
    key: string,
    file: File,
    folder: string,
    acceptKind: 'image' | 'video' | 'any',
    applyUrl: (prev: CmsState, url: string) => CmsState
  ) => {
    if (acceptKind === 'image' && !file.type.startsWith('image/')) {
      showNotice('err', 'Please select a valid image file (PNG, JPG, WebP, SVG).');
      return;
    }
    const isVideoFile =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(file.name);
    if (acceptKind === 'video' && !isVideoFile) {
      showNotice('err', 'Please select a valid video file (MP4, WebM, MOV).');
      return;
    }

    setUploadingKey(key);
    try {
      const { filePath, error } = await uploadFileToStorage(file, folder);
      if (error || !filePath) {
        showNotice('err', `Upload failed: ${error || 'Supabase Storage error'}`);
        return;
      }
      const publicUrl = getMediaPublicUrl(filePath);
      if (!publicUrl) {
        showNotice('err', 'Could not resolve public URL for uploaded file.');
        return;
      }

      const nextState = applyUrl(cmsDraft, publicUrl);
      setCmsDraft(nextState);
      await onSave(nextState);
    } finally {
      setUploadingKey(null);
    }
  };

  const handleAddProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newProgTitle.trim();
    const shortSummary = newProgSummary.trim();
    const description = newProgDescription.trim();
    if (!title || !shortSummary) {
      showNotice('err', 'Please provide both a programme title and short summary.');
      return;
    }

    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `programme-${Date.now()}`;

    const newProg: ProgrammeItem = {
      id: `${slugBase}-${Date.now()}`,
      slug: slugBase,
      title,
      shortSummary,
      description: description || shortSummary,
      image: GENERATED_IMAGES.sportTraining,
      imageCaption: `${title} community activity`,
      objectives: ['Support youth and community resilience in Giharo.'],
      activities: ['Weekly community workshops and mentorship sessions'],
    };

    const nextState: CmsState = {
      ...cmsDraft,
      programmes: [...cmsDraft.programmes, newProg],
    };
    setCmsDraft(nextState);
    await onSave(nextState);
    setNewProgTitle('');
    setNewProgSummary('');
    setNewProgDescription('');
    setShowAddProg(false);
  };

  const featuredEmbed = getYouTubeEmbedUrl(hp.featuredVideoUrl);
  const directFeaturedVideo =
    !featuredEmbed &&
    hp.featuredVideoUrl &&
    (isSafeHttpUrl(hp.featuredVideoUrl) || hp.featuredVideoUrl.startsWith('/'))
      ? hp.featuredVideoUrl
      : null;

  return (
    <div className="space-y-6">
      {/* Top Save & Sub-Section Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#0A3161]">
              Full Website Editor (Text, Photos &amp; Videos)
            </h2>
            <p className="text-xs text-slate-500">
              Edit every part of the Home page, upload Hero or Programme photos and videos, customize About &amp; Reports, and update Contact details.
            </p>
          </div>
          <button
            type="button"
            disabled={savingCms || Boolean(uploadingKey)}
            onClick={() => void onSave(cmsDraft)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{savingCms ? 'Saving...' : 'Save All Website Changes'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {[
            { id: 'hero_video', label: 'Hero Photo, Text & Featured Video', icon: Home },
            { id: 'home_sections', label: 'Home Sections & Facts Strip', icon: FileText },
            { id: 'programmes', label: `Programmes & Photos (${cmsDraft.programmes.length})`, icon: BookOpen },
            { id: 'about_reports', label: 'About Page & Impact Reports', icon: Info },
            { id: 'site_contact', label: 'Logo, Emails, WhatsApp & Footer', icon: Globe },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id as EditorSection)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#0A3161] text-white border-[#0A3161]'
                    : 'bg-[#F6F9FC] text-[#0A3161] border-slate-200 hover:border-[#0072CE]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: HERO PHOTO, VIDEO, TEXT & FEATURED VIDEO */}
      {section === 'hero_video' && (
        <div className="space-y-8">
          {/* Hero Text, Photo & Background Video */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
              1. Homepage Hero Banner (Text, Photo &amp; Optional Video)
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Hero Photo Upload */}
              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0A3161]">Hero Background Photo</p>
                  <button
                    type="button"
                    onClick={() =>
                      updateHomepage({ heroImageUrl: GENERATED_IMAGES.heroFootball })
                    }
                    className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-[#0A3161]"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Reset Default</span>
                  </button>
                </div>

                <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
                  <ResilientImage
                    src={hp.heroImageUrl || GENERATED_IMAGES.heroFootball}
                    alt="Hero background preview"
                    className="w-full h-full object-cover"
                    fallbackTitle="Hero Photo"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {uploadingKey === 'hero-photo' ? 'Uploading Photo...' : 'Upload New Hero Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(uploadingKey)}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleStorageUpload('hero-photo', f, 'homepage', 'image', (prev, url) => ({
                            ...prev,
                            homepage: { ...prev.homepage, heroImageUrl: url },
                          }));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  type="url"
                  value={hp.heroImageUrl || ''}
                  onChange={(e) => updateHomepage({ heroImageUrl: e.target.value })}
                  placeholder="Or paste image URL (https://...)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>

              {/* Hero Optional Background Video */}
              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0A3161]">
                    Hero Background Video (Optional MP4/WebM)
                  </p>
                  {hp.heroVideoUrl && (
                    <button
                      type="button"
                      onClick={() => updateHomepage({ heroVideoUrl: '' })}
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>Remove Video</span>
                    </button>
                  )}
                </div>

                <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center">
                  {hp.heroVideoUrl ? (
                    <video
                      src={hp.heroVideoUrl}
                      controls
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <p className="text-xs text-slate-400 px-4 text-center">
                      No background video set. Currently using Hero Photo above. Upload a short MP4 video if you want moving video behind the Hero headline.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0072CE] hover:bg-[#0A3161] rounded-lg cursor-pointer">
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {uploadingKey === 'hero-video' ? 'Uploading Video...' : 'Upload Hero Video (MP4)'}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      disabled={Boolean(uploadingKey)}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleStorageUpload('hero-video', f, 'homepage', 'video', (prev, url) => ({
                            ...prev,
                            homepage: { ...prev.homepage, heroVideoUrl: url },
                          }));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  type="url"
                  value={hp.heroVideoUrl || ''}
                  onChange={(e) => updateHomepage({ heroVideoUrl: e.target.value })}
                  placeholder="Or paste direct MP4 video URL (leave blank to show photo)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Top Location / Registration Line</label>
                <input
                  type="text"
                  value={hp.heroBadge || ''}
                  onChange={(e) => updateHomepage({ heroBadge: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Main Hero Headline</label>
                <input
                  type="text"
                  value={hp.heroHeadline}
                  onChange={(e) => updateHomepage({ heroHeadline: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Hero Supporting Text</label>
              <textarea
                rows={3}
                value={hp.heroSubheadline}
                onChange={(e) => updateHomepage({ heroSubheadline: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Green Button Text</label>
                <input
                  type="text"
                  value={hp.heroPrimaryCtaLabel || ''}
                  onChange={(e) => updateHomepage({ heroPrimaryCtaLabel: e.target.value })}
                  placeholder="Donate Now"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Gold Button Text</label>
                <input
                  type="text"
                  value={hp.heroTalentCtaLabel || ''}
                  onChange={(e) => updateHomepage({ heroTalentCtaLabel: e.target.value })}
                  placeholder="Join Now Talent Unbound"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Outline Button Text</label>
                <input
                  type="text"
                  value={hp.heroSecondaryCtaLabel || ''}
                  onChange={(e) => updateHomepage({ heroSecondaryCtaLabel: e.target.value })}
                  placeholder="Explore Our Programmes"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Featured Documentary Video Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
              2. Homepage Featured Video Section (YouTube or Direct Video Upload)
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Section Eyebrow Label</label>
                  <input
                    type="text"
                    value={hp.featuredVideoEyebrow || ''}
                    onChange={(e) => updateHomepage({ featuredVideoEyebrow: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Video Section Title</label>
                  <input
                    type="text"
                    value={hp.featuredVideoTitle}
                    onChange={(e) => updateHomepage({ featuredVideoTitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Video Description</label>
                  <textarea
                    rows={3}
                    value={hp.featuredVideoDescription}
                    onChange={(e) => updateHomepage({ featuredVideoDescription: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    YouTube URL or Uploaded Video URL
                  </label>
                  <input
                    type="url"
                    value={hp.featuredVideoUrl}
                    onChange={(e) => updateHomepage({ featuredVideoUrl: e.target.value })}
                    placeholder="https://youtu.be/... or uploaded video URL"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {uploadingKey === 'featured-video'
                          ? 'Uploading Video...'
                          : 'Upload Video File (MP4 / WebM)'}
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        disabled={Boolean(uploadingKey)}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            void handleStorageUpload(
                              'featured-video',
                              f,
                              'videos',
                              'video',
                              (prev, url) => ({
                                ...prev,
                                homepage: { ...prev.homepage, featuredVideoUrl: url },
                              })
                            );
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateHomepage({ featuredVideoUrl: ORGANIZATION_INFO.officialYoutubeUrl })
                      }
                      className="text-xs text-slate-600 hover:underline"
                    >
                      Use Default YouTube Video
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-2">
                <p className="text-xs font-medium text-slate-600">Live Video Preview</p>
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
                  {featuredEmbed ? (
                    <iframe
                      src={featuredEmbed}
                      title={hp.featuredVideoTitle}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : directFeaturedVideo ? (
                    <video
                      src={directFeaturedVideo}
                      controls
                      playsInline
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 p-4 text-center">
                      Enter a valid YouTube link or upload an MP4 video to preview it here.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: HOME SECTIONS & FACTS STRIP */}
      {section === 'home_sections' && (
        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
              Organizational Facts Strip (4 Cards Below Hero)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {factsStrip.map((fact, idx) => (
                <div key={idx} className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-2.5">
                  <p className="text-xs font-mono text-slate-500">Fact Card #{idx + 1}</p>
                  <input
                    type="text"
                    value={fact.label}
                    onChange={(e) => {
                      const next = [...factsStrip];
                      next[idx] = { ...fact, label: e.target.value };
                      updateHomepage({ factsStrip: next });
                    }}
                    placeholder="Small top label"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={fact.value}
                    onChange={(e) => {
                      const next = [...factsStrip];
                      next[idx] = { ...fact, value: e.target.value };
                      updateHomepage({ factsStrip: next });
                    }}
                    placeholder="Main bold value"
                    className="w-full px-3 py-1.5 text-sm font-semibold bg-white border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={fact.subtitle}
                    onChange={(e) => {
                      const next = [...factsStrip];
                      next[idx] = { ...fact, subtitle: e.target.value };
                      updateHomepage({ factsStrip: next });
                    }}
                    placeholder="Bottom subtitle"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
              Homepage Section Headings &amp; Texts
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                  Programmes Section
                </p>
                <input
                  type="text"
                  value={hp.programmesEyebrow || ''}
                  onChange={(e) => updateHomepage({ programmesEyebrow: e.target.value })}
                  placeholder="Eyebrow"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={hp.programmesHeading || ''}
                  onChange={(e) => updateHomepage({ programmesHeading: e.target.value })}
                  placeholder="Section Heading"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                  News &amp; Media Section
                </p>
                <input
                  type="text"
                  value={hp.newsEyebrow || ''}
                  onChange={(e) => updateHomepage({ newsEyebrow: e.target.value })}
                  placeholder="Eyebrow"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={hp.newsHeading || ''}
                  onChange={(e) => updateHomepage({ newsHeading: e.target.value })}
                  placeholder="Section Heading"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                  Partners Section (Homepage)
                </p>
                <input
                  type="text"
                  value={hp.partnersEyebrow || ''}
                  onChange={(e) => updateHomepage({ partnersEyebrow: e.target.value })}
                  placeholder="Eyebrow"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={hp.partnersHeading || ''}
                  onChange={(e) => updateHomepage({ partnersHeading: e.target.value })}
                  placeholder="Heading"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={hp.partnersDescription || ''}
                  onChange={(e) => updateHomepage({ partnersDescription: e.target.value })}
                  placeholder="Description"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0072CE]">
                  Talent Unbound Spotlight (Homepage)
                </p>
                <input
                  type="text"
                  value={hp.talentEyebrow || ''}
                  onChange={(e) => updateHomepage({ talentEyebrow: e.target.value })}
                  placeholder="Eyebrow"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={hp.talentHeading || ''}
                  onChange={(e) => updateHomepage({ talentHeading: e.target.value })}
                  placeholder="Heading"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={hp.talentDescription || ''}
                  onChange={(e) => updateHomepage({ talentDescription: e.target.value })}
                  placeholder="Description"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                Homepage Fundraising / GlobalGiving Banner
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={hp.donateEyebrow || ''}
                  onChange={(e) => updateHomepage({ donateEyebrow: e.target.value })}
                  placeholder="Left Eyebrow (e.g. Official GlobalGiving Project · ID: 80457)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={hp.donateHeading || ''}
                  onChange={(e) => updateHomepage({ donateHeading: e.target.value })}
                  placeholder="Campaign Heading"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <textarea
                rows={2}
                value={hp.donateDescription || ''}
                onChange={(e) => updateHomepage({ donateDescription: e.target.value })}
                placeholder="Campaign Description"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={hp.donateCardTitle || ''}
                  onChange={(e) => updateHomepage({ donateCardTitle: e.target.value })}
                  placeholder="GlobalGiving Project Card Title"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={hp.donateCardDescription || ''}
                  onChange={(e) => updateHomepage({ donateCardDescription: e.target.value })}
                  placeholder="GlobalGiving Card Subtitle"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: PROGRAMMES & PHOTOS */}
      {section === 'programmes' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
                Programme Pillars (Titles, Photos, Captions, Objectives &amp; Activities)
              </h3>
              <p className="text-xs text-slate-500">
                Upload primary and secondary photos, update descriptions, or add new programmes. Changes update both the Homepage and Programmes page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddProg((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0A3161] border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showAddProg ? 'Close New Programme' : 'Add New Programme'}</span>
            </button>
          </div>

          {showAddProg && (
            <form
              onSubmit={handleAddProgramme}
              className="p-5 border border-[#0072CE]/30 rounded-xl bg-[#F6F9FC] space-y-3"
            >
              <p className="text-sm font-semibold text-[#0A3161]">Create New Programme Pillar</p>
              <input
                type="text"
                required
                value={newProgTitle}
                onChange={(e) => setNewProgTitle(e.target.value)}
                placeholder="Programme Title *"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={newProgSummary}
                onChange={(e) => setNewProgSummary(e.target.value)}
                placeholder="Short Summary (shown on Homepage cards) *"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                value={newProgDescription}
                onChange={(e) => setNewProgDescription(e.target.value)}
                placeholder="Full programme description (optional)"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={savingCms}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add &amp; Save Programme</span>
              </button>
            </form>
          )}

          <div className="space-y-6">
            {cmsDraft.programmes.map((prog, idx) => (
              <div
                key={prog.id}
                className="p-5 sm:p-6 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-[#0072CE]">
                    Pillar #{idx + 1}
                  </span>
                  {cmsDraft.programmes.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCmsDraft({
                          ...cmsDraft,
                          programmes: cmsDraft.programmes.filter((p) => p.id !== prog.id),
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove Programme</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Primary Photo */}
                  <div className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-2.5">
                    <p className="text-xs font-semibold text-[#0A3161]">Primary Photo</p>
                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                      <ResilientImage
                        src={prog.image}
                        alt={prog.title}
                        className="w-full h-full object-cover"
                        fallbackTitle={prog.title}
                      />
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {uploadingKey === `prog-1-${prog.id}` ? 'Uploading...' : 'Upload / Change Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={Boolean(uploadingKey)}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            void handleStorageUpload(
                              `prog-1-${prog.id}`,
                              f,
                              'programmes',
                              'image',
                              (prev, url) => ({
                                ...prev,
                                programmes: prev.programmes.map((p, i) =>
                                  i === idx ? { ...p, image: url } : p
                                ),
                              })
                            );
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={prog.imageCaption}
                      onChange={(e) => {
                        const updated = [...cmsDraft.programmes];
                        updated[idx] = { ...prog, imageCaption: e.target.value };
                        setCmsDraft({ ...cmsDraft, programmes: updated });
                      }}
                      placeholder="Primary photo caption"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  {/* Secondary Photo (Optional 2nd photo) */}
                  <div className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#0A3161]">
                        2nd Photo (Optional Side-by-Side)
                      </p>
                      {prog.secondaryImage && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...cmsDraft.programmes];
                            updated[idx] = {
                              ...prog,
                              secondaryImage: undefined,
                              secondaryImageCaption: undefined,
                            };
                            setCmsDraft({ ...cmsDraft, programmes: updated });
                          }}
                          className="text-[11px] text-red-600 hover:underline"
                        >
                          Remove 2nd Photo
                        </button>
                      )}
                    </div>
                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                      {prog.secondaryImage ? (
                        <ResilientImage
                          src={prog.secondaryImage}
                          alt={prog.secondaryImageCaption || prog.title}
                          className="w-full h-full object-cover"
                          fallbackTitle={prog.title}
                        />
                      ) : (
                        <span className="text-xs text-slate-400">No 2nd photo set</span>
                      )}
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A3161] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {uploadingKey === `prog-2-${prog.id}`
                          ? 'Uploading...'
                          : prog.secondaryImage
                          ? 'Change 2nd Photo'
                          : 'Upload 2nd Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={Boolean(uploadingKey)}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            void handleStorageUpload(
                              `prog-2-${prog.id}`,
                              f,
                              'programmes',
                              'image',
                              (prev, url) => ({
                                ...prev,
                                programmes: prev.programmes.map((p, i) =>
                                  i === idx ? { ...p, secondaryImage: url } : p
                                ),
                              })
                            );
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={prog.secondaryImageCaption || ''}
                      onChange={(e) => {
                        const updated = [...cmsDraft.programmes];
                        updated[idx] = { ...prog, secondaryImageCaption: e.target.value };
                        setCmsDraft({ ...cmsDraft, programmes: updated });
                      }}
                      placeholder="2nd photo caption (optional)"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600">Programme Title</label>
                    <input
                      type="text"
                      value={prog.title}
                      onChange={(e) => {
                        const updated = [...cmsDraft.programmes];
                        updated[idx] = { ...prog, title: e.target.value };
                        setCmsDraft({ ...cmsDraft, programmes: updated });
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600">Short Card Summary</label>
                    <input
                      type="text"
                      value={prog.shortSummary}
                      onChange={(e) => {
                        const updated = [...cmsDraft.programmes];
                        updated[idx] = { ...prog, shortSummary: e.target.value };
                        setCmsDraft({ ...cmsDraft, programmes: updated });
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-600">Full Description</label>
                  <textarea
                    rows={3}
                    value={prog.description}
                    onChange={(e) => {
                      const updated = [...cmsDraft.programmes];
                      updated[idx] = { ...prog, description: e.target.value };
                      setCmsDraft({ ...cmsDraft, programmes: updated });
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600">
                      Core Objectives (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={prog.objectives.join('\n')}
                      onChange={(e) => {
                        const updated = [...cmsDraft.programmes];
                        updated[idx] = {
                          ...prog,
                          objectives: e.target.value.split('\n').filter((line) => line.trim() !== ''),
                        };
                        setCmsDraft({ ...cmsDraft, programmes: updated });
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600">
                      Key Activities (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={prog.activities.join('\n')}
                      onChange={(e) => {
                        const updated = [...cmsDraft.programmes];
                        updated[idx] = {
                          ...prog,
                          activities: e.target.value.split('\n').filter((line) => line.trim() !== ''),
                        };
                        setCmsDraft({ ...cmsDraft, programmes: updated });
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: ABOUT PAGE & IMPACT REPORTS */}
      {section === 'about_reports' && (
        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
              About Page Content, Story Photo &amp; Founder Spotlight
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">Header Eyebrow</label>
                <input
                  type="text"
                  value={about.headerEyebrow}
                  onChange={(e) => updateAbout({ headerEyebrow: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">Header Headline</label>
                <input
                  type="text"
                  value={about.headerHeadline}
                  onChange={(e) => updateAbout({ headerHeadline: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <textarea
              rows={2}
              value={about.headerSubtitle}
              onChange={(e) => updateAbout({ headerSubtitle: e.target.value })}
              placeholder="About Page Subtitle"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 border border-slate-200 rounded-xl bg-[#F6F9FC]">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-sm font-semibold text-[#0A3161]">Our Story Section</p>
                <input
                  type="text"
                  value={about.storyHeadline}
                  onChange={(e) => updateAbout({ storyHeadline: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={about.storyParagraph1}
                  onChange={(e) => updateAbout({ storyParagraph1: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={about.storyParagraph2}
                  onChange={(e) => updateAbout({ storyParagraph2: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="lg:col-span-5 space-y-2.5">
                <p className="text-xs font-semibold text-[#0A3161]">About Story Photo</p>
                <div className="aspect-[16/10] rounded-lg overflow-hidden border border-slate-200 bg-white">
                  <ResilientImage
                    src={about.storyImageUrl || GENERATED_IMAGES.peacebuilding}
                    alt="About story preview"
                    className="w-full h-full object-cover"
                    fallbackTitle="About Story"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingKey === 'about-story' ? 'Uploading...' : 'Upload Story Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={Boolean(uploadingKey)}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void handleStorageUpload('about-story', f, 'about', 'image', (prev, url) => ({
                          ...prev,
                          about: { ...(prev.about || DEFAULT_CMS_STATE.about!), storyImageUrl: url },
                        }));
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={about.storyImageCaption}
                  onChange={(e) => updateAbout({ storyImageCaption: e.target.value })}
                  placeholder="Story image caption"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-2">
                <p className="text-xs font-semibold text-[#D97706]">Mission Statement</p>
                <input
                  type="text"
                  value={about.missionTitle}
                  onChange={(e) => updateAbout({ missionTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={about.missionText}
                  onChange={(e) => updateAbout({ missionText: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-2">
                <p className="text-xs font-semibold text-[#15803D]">Vision Statement</p>
                <input
                  type="text"
                  value={about.visionTitle}
                  onChange={(e) => updateAbout({ visionTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={about.visionText}
                  onChange={(e) => updateAbout({ visionText: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#0A3161]">
                  Founder&apos;s Note &amp; Portrait Photo ({ORGANIZATION_INFO.founder})
                </p>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {uploadingKey === 'founder-photo'
                        ? 'Uploading...'
                        : about.founderPhotoUrl
                        ? 'Change Founder Photo'
                        : 'Upload Founder Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(uploadingKey)}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleStorageUpload('founder-photo', f, 'team', 'image', (prev, url) => ({
                            ...prev,
                            about: { ...(prev.about || DEFAULT_CMS_STATE.about!), founderPhotoUrl: url },
                          }));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                  {about.founderPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => updateAbout({ founderPhotoUrl: '' })}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={3}
                value={about.founderQuote}
                onChange={(e) => updateAbout({ founderQuote: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Impact Reports Manager */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
                Impact Reports &amp; Governance Documents
              </h3>
              <button
                type="button"
                onClick={() => {
                  const newRep: ImpactReportItem = {
                    id: `rep-${Date.now()}`,
                    title: 'New Impact or Activity Report',
                    period: String(new Date().getFullYear()),
                    summary: 'Summary of field outcomes and activities.',
                    status: 'Published',
                  };
                  setCmsDraft({ ...cmsDraft, reports: [...cmsDraft.reports, newRep] });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0A3161] border border-slate-300 hover:bg-slate-50 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Report</span>
              </button>
            </div>

            <div className="space-y-4">
              {cmsDraft.reports.map((rep, idx) => (
                <div key={rep.id} className="p-4 border border-slate-200 rounded-xl bg-[#F6F9FC] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-500">Report #{idx + 1}</span>
                    {cmsDraft.reports.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCmsDraft({
                            ...cmsDraft,
                            reports: cmsDraft.reports.filter((r) => r.id !== rep.id),
                          })
                        }
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={rep.title}
                      onChange={(e) => {
                        const updated = [...cmsDraft.reports];
                        updated[idx] = { ...rep, title: e.target.value };
                        setCmsDraft({ ...cmsDraft, reports: updated });
                      }}
                      placeholder="Report Title"
                      className="md:col-span-2 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={rep.period}
                      onChange={(e) => {
                        const updated = [...cmsDraft.reports];
                        updated[idx] = { ...rep, period: e.target.value };
                        setCmsDraft({ ...cmsDraft, reports: updated });
                      }}
                      placeholder="Period (e.g. 2026)"
                      className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={rep.summary}
                    onChange={(e) => {
                      const updated = [...cmsDraft.reports];
                      updated[idx] = { ...rep, summary: e.target.value };
                      setCmsDraft({ ...cmsDraft, reports: updated });
                    }}
                    placeholder="Report Summary"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                    <input
                      type="text"
                      value={rep.status}
                      onChange={(e) => {
                        const updated = [...cmsDraft.reports];
                        updated[idx] = { ...rep, status: e.target.value };
                        setCmsDraft({ ...cmsDraft, reports: updated });
                      }}
                      placeholder="Status label"
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={rep.downloadUrl || ''}
                        onChange={(e) => {
                          const updated = [...cmsDraft.reports];
                          updated[idx] = { ...rep, downloadUrl: e.target.value };
                          setCmsDraft({ ...cmsDraft, reports: updated });
                        }}
                        placeholder="Download PDF URL (optional)"
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <label className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{uploadingKey === `rep-${rep.id}` ? '...' : 'Upload PDF'}</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf,.doc,.docx"
                          disabled={Boolean(uploadingKey)}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void handleStorageUpload(`rep-${rep.id}`, f, 'reports', 'any', (prev, url) => ({
                                ...prev,
                                reports: prev.reports.map((r, i) =>
                                  i === idx ? { ...r, downloadUrl: url } : r
                                ),
                              }));
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: SITE LOGO, CONTACT INFO & FOOTER */}
      {section === 'site_contact' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <h3 className="font-serif text-xl font-semibold text-[#0A3161]">
            Organization Logo, Contact Details &amp; Footer Text
          </h3>

          <div className="flex flex-wrap items-center gap-5 p-4 border border-slate-200 rounded-xl bg-[#F6F9FC]">
            <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
              <img
                src={site.logoUrl || ORGANIZATION_INFO.logoUrl}
                alt="Organization Logo Preview"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0A3161]">Official Website Logo</p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0A3161] hover:bg-[#114686] rounded-lg cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingKey === 'site-logo' ? 'Uploading...' : 'Upload New Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={Boolean(uploadingKey)}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void handleStorageUpload('site-logo', f, 'branding', 'image', (prev, url) => ({
                          ...prev,
                          siteSettings: { ...(prev.siteSettings || DEFAULT_CMS_STATE.siteSettings!), logoUrl: url },
                        }));
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => updateSite({ logoUrl: ORGANIZATION_INFO.logoUrl })}
                  className="text-xs text-slate-600 hover:underline"
                >
                  Reset Official Logo
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">General Contact Email</label>
              <input
                type="email"
                value={site.generalEmail}
                onChange={(e) => updateSite({ generalEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">Founder Email</label>
              <input
                type="email"
                value={site.founderEmail}
                onChange={(e) => updateSite({ founderEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">WhatsApp Number (Display)</label>
              <input
                type="text"
                value={site.whatsappDisplay}
                onChange={(e) => updateSite({ whatsappDisplay: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">WhatsApp Link (https://wa.me/...)</label>
              <input
                type="url"
                value={site.whatsappUrl}
                onChange={(e) => updateSite({ whatsappUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">Location</label>
              <input
                type="text"
                value={site.location}
                onChange={(e) => updateSite({ location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">Registration Number</label>
              <input
                type="text"
                value={site.registrationNumber}
                onChange={(e) => updateSite({ registrationNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">Footer Mission Statement</label>
              <textarea
                rows={2}
                value={site.footerMission}
                onChange={(e) => updateSite({ footerMission: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">Footer Newsletter Heading</label>
                <input
                  type="text"
                  value={site.footerNewsletterTitle}
                  onChange={(e) => updateSite({ footerNewsletterTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">Footer Newsletter Subtitle</label>
                <input
                  type="text"
                  value={site.footerNewsletterDescription}
                  onChange={(e) => updateSite({ footerNewsletterDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Save Button */}
      <div className="flex justify-end">
        <button
          type="button"
          disabled={savingCms || Boolean(uploadingKey)}
          onClick={() => void onSave(cmsDraft)}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-lg shadow-sm"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{savingCms ? 'Saving Changes...' : 'Save All Website Changes'}</span>
        </button>
      </div>
    </div>
  );
}
