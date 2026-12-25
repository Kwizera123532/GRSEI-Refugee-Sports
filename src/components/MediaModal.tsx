import React, { useEffect } from 'react';
import { X, Calendar, FolderOpen, ExternalLink } from 'lucide-react';
import type { GrseiMedia } from '../types';
import {
  getMediaPublicUrl,
  getYouTubeEmbedUrl,
  normalizeMediaType,
  isSafeHttpUrl,
} from '../lib/supabase';
import { trackGoogleAdsConversion } from '../lib/googleAds';
import { useCms } from '../context/CmsContext';
import { ResilientImage } from './ResilientImage';

interface MediaModalProps {
  item: GrseiMedia | null;
  onClose: () => void;
}

export function MediaModal({ item, onClose }: MediaModalProps) {
  const { cms } = useCms();

  useEffect(() => {
    if (!item) return;
    trackGoogleAdsConversion(cms.googleAds, 'engagement');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose, cms.googleAds]);

  if (!item) return null;

  const kind = normalizeMediaType(item);
  const publicUrl = getMediaPublicUrl(item.file_path);
  const embedUrl = getYouTubeEmbedUrl(item.youtube_url);
  const formattedDate = item.created_at
    ? new Date(item.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0A2A5E]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-[#F8FAFC]">
          <div className="min-w-0">
            <h2
              id="media-modal-title"
              className="font-serif text-lg sm:text-xl font-semibold text-[#0A2A5E] truncate"
            >
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:text-[#0A2A5E] hover:bg-slate-200/70 transition-colors shrink-0 cursor-pointer"
            aria-label="Close media viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-950 flex items-center justify-center overflow-hidden">
          {kind === 'youtube' && embedUrl ? (
            <div className="w-full aspect-video">
              <iframe
                src={embedUrl}
                title={item.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : kind === 'video' && publicUrl ? (
            <video
              src={publicUrl}
              controls
              playsInline
              className="w-full max-h-[62vh] bg-black"
            />
          ) : (
            <div className="w-full max-h-[62vh] flex items-center justify-center bg-slate-950">
              <ResilientImage
                src={publicUrl}
                alt={item.title}
                className="max-h-[62vh] w-auto max-w-full object-contain"
                fallbackTitle={item.title}
              />
            </div>
          )}
        </div>

        <div className="p-6 bg-white space-y-3 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            {item.category && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A2A5E]">
                <FolderOpen className="w-3.5 h-3.5 text-[#E67E22]" aria-hidden="true" />
                {item.category}
              </span>
            )}
            {item.category && formattedDate && <span aria-hidden="true">·</span>}
            {formattedDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                {formattedDate}
              </span>
            )}
            {kind === 'youtube' && item.youtube_url && isSafeHttpUrl(item.youtube_url) && (
              <>
                <span aria-hidden="true">·</span>
                <a
                  href={item.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#27AE60] hover:underline font-semibold"
                >
                  <span>Watch on YouTube</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </>
            )}
          </div>

          {item.description && (
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {item.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
