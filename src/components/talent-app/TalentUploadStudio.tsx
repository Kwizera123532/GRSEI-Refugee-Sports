import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Globe,
  Hash,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  Music2,
  RefreshCcw,
  Repeat2,
  Square,
  Timer,
  Upload,
  Users,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '../../lib/supabase';
import type { TalentSound } from '../../types';

interface TalentUploadStudioProps {
  isSignedIn: boolean;
  sounds: TalentSound[];
  initialSoundId?: string;
  onRequireSignIn: () => void;
  onClose: () => void;
  onPublish: (payload: {
    mediaType: 'video' | 'photo' | 'youtube';
    title: string;
    caption: string;
    youtubeUrl?: string;
    file?: File | null;
    durationSeconds?: number | null;
    soundId?: string;
  }) => Promise<string | null>;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

type CaptureMode = 'unlimited' | '15s' | '30s' | '60s' | 'photo' | 'youtube';

const QUICK_HASHTAGS = [
  '#TalentUnbound',
  '#GRSEI',
  '#Peace',
  '#DreamBig',
  '#AfricaTalent',
  '#Dance',
  '#Music',
];

function getVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const dur = video.duration;
      URL.revokeObjectURL(url);
      if (!Number.isFinite(dur)) reject(new Error('Could not read video duration.'));
      else resolve(dur);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Invalid video file.'));
    };
    video.src = url;
  });
}

export function TalentUploadStudio({
  isSignedIn,
  sounds,
  initialSoundId = '',
  onRequireSignIn,
  onClose,
  onPublish,
  onFlash,
}: TalentUploadStudioProps) {
  const [step, setStep] = useState<'capture' | 'details'>('capture');
  const [mode, setMode] = useState<CaptureMode>('unlimited');
  const [selectedSoundId, setSelectedSoundId] = useState(initialSoundId);
  const [showSoundsSheet, setShowSoundsSheet] = useState(false);

  // Camera state
  const [cameraOn, setCameraOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [timerSetting, setTimerSetting] = useState<0 | 3 | 10>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Post Details state
  const [mediaType, setMediaType] = useState<'video' | 'photo' | 'youtube'>('video');
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [durationSec, setDurationSec] = useState<number | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<'everyone' | 'followers' | 'only-me'>('everyone');
  const [allowComments, setAllowComments] = useState(true);
  const [allowDuet, setAllowDuet] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const selectedSound = sounds.find((s) => s.id === selectedSoundId) || null;

  const stopCamera = useCallback(() => {
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
    setRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [stopCamera, previewUrl]);

  const startCamera = useCallback(
    async (facing: 'user' | 'environment' = facingMode) => {
      setCameraError('');
      try {
        stopCamera();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: true,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => null);
        }
        setCameraOn(true);
      } catch {
        setCameraError('Camera unavailable — tap Upload to pick from your gallery.');
        setCameraOn(false);
      }
    },
    [facingMode, stopCamera]
  );

  const flipCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (cameraOn) void startCamera(next);
  };

  const maxLimitSeconds =
    mode === '15s' ? 15 : mode === '30s' ? 30 : mode === '60s' ? 60 : null;

  const beginRecording = () => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    setRecordSeconds(0);
    setErr('');

    let mimeType = '';
    if (typeof MediaRecorder !== 'undefined') {
      if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
        mimeType = 'video/webm;codecs=vp9,opus';
      } else if (MediaRecorder.isTypeSupported('video/webm')) {
        mimeType = 'video/webm';
      } else if (MediaRecorder.isTypeSupported('video/mp4')) {
        mimeType = 'video/mp4';
      }
    }

    try {
      const rec = mimeType
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);
      recorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        const ext = (mimeType || '').includes('mp4') ? 'mp4' : 'webm';
        const file = new File([blob], `talent-short-${Date.now()}.${ext}`, {
          type: blob.type,
        });
        const url = URL.createObjectURL(file);
        setPickedFile(file);
        setPreviewUrl(url);
        setMediaType('video');
        setDurationSec(Math.max(1, recordSeconds));
        stopCamera();
        setStep('details');
      };
      rec.start();
      setRecording(true);
      let elapsed = 0;
      timerIntervalRef.current = window.setInterval(() => {
        elapsed += 1;
        setRecordSeconds(elapsed);
        if (maxLimitSeconds !== null && elapsed >= maxLimitSeconds) {
          if (recorderRef.current && recorderRef.current.state !== 'inactive') {
            recorderRef.current.stop();
          }
          if (timerIntervalRef.current) {
            window.clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
          }
        }
      }, 1000);
    } catch {
      setCameraError('Recording is not supported here — please upload from gallery.');
    }
  };

  const handleShutterTap = () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    if (mode === 'youtube') {
      setMediaType('youtube');
      setPickedFile(null);
      setStep('details');
      return;
    }
    if (mode === 'photo') {
      galleryInputRef.current?.click();
      return;
    }
    if (recording) {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      if (timerIntervalRef.current) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      return;
    }
    if (!cameraOn) {
      void startCamera();
      return;
    }
    if (timerSetting > 0) {
      let c = timerSetting;
      setCountdown(c);
      const t = window.setInterval(() => {
        c -= 1;
        if (c <= 0) {
          window.clearInterval(t);
          setCountdown(null);
          beginRecording();
        } else {
          setCountdown(c);
        }
      }, 1000);
    } else {
      beginRecording();
    }
  };

  const handleGalleryFile = async (file: File | null) => {
    if (!file) return;
    setErr('');
    if (file.type.startsWith('image/')) {
      setMediaType('photo');
      setPickedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setDurationSec(null);
      stopCamera();
      setStep('details');
      return;
    }
    if (file.type.startsWith('video/')) {
      try {
        const dur = await getVideoDurationSeconds(file);
        setDurationSec(Math.max(1, Math.round(dur)));
      } catch {
        setDurationSec(null);
      }
      setMediaType('video');
      setPickedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      stopCamera();
      setStep('details');
      return;
    }
    onFlash('err', 'Please choose a video or photo.');
  };

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setErr('');
    if (!title.trim()) {
      setErr('Add a short title before posting.');
      return;
    }
    if (mediaType === 'youtube' && !getYouTubeEmbedUrl(youtubeUrl.trim())) {
      setErr('Enter a valid YouTube link.');
      return;
    }
    if (mediaType !== 'youtube' && !pickedFile) {
      setErr('Pick a video or photo first.');
      return;
    }

    setBusy(true);
    const fullCaption = caption.trim();
    const errorMsg = await onPublish({
      mediaType,
      title: title.trim(),
      caption: fullCaption,
      youtubeUrl: mediaType === 'youtube' ? youtubeUrl.trim() : undefined,
      file: pickedFile,
      durationSeconds: durationSec,
      soundId: selectedSoundId || undefined,
    });
    setBusy(false);
    if (errorMsg) {
      setErr(errorMsg);
    }
  };

  const saveDraft = () => {
    try {
      window.localStorage.setItem(
        'tu_upload_draft',
        JSON.stringify({ title, caption, soundId: selectedSoundId, youtubeUrl, mode })
      );
      onFlash('ok', 'Saved to Drafts');
    } catch {
      onFlash('err', 'Could not save draft.');
    }
  };

  /* ================= STEP 1: TIKTOK CAMERA & CAPTURE STAGE ================= */
  if (step === 'capture') {
    return (
      <div className="relative h-full w-full bg-[#06020A] text-white flex flex-col overflow-hidden select-none">
        {/* Background Live Camera or Sleek Obsidian Stage */}
        <video
          ref={videoRef}
          muted
          playsInline
          className={`absolute inset-0 w-full h-full object-cover ${
            cameraOn ? 'opacity-100' : 'opacity-0 pointer-events-none'
          } ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
        />

        {!cameraOn && (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(124,58,237,0.34)_0%,rgba(236,0,140,0.16)_38%,#06020A_78%)] flex flex-col items-center justify-center px-6 text-center">
            <div className="w-20 h-20 rounded-3xl bg-white/8 border border-white/15 flex items-center justify-center mb-4 shadow-[0_0_40px_rgba(236,0,140,0.3)]">
              <Video className="w-9 h-9 text-[#EC008C]" />
            </div>
            <h3 className="text-lg font-extrabold tracking-tight">Create a Short</h3>
            <p className="mt-1.5 text-xs text-purple-200/75 max-w-[240px] leading-relaxed">
              Record with your camera, upload a video of any length or photo, or share a YouTube link.
            </p>
            {cameraError && (
              <p className="mt-3 text-[11px] font-semibold text-amber-300 max-w-xs">
                {cameraError}
              </p>
            )}
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void startCamera()}
                className="px-4 py-2.5 rounded-full bg-white/12 border border-white/20 text-xs font-bold flex items-center gap-1.5 hover:bg-white/20 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Open Camera
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold flex items-center gap-1.5 shadow-[0_0_18px_rgba(236,0,140,0.45)] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload File
              </button>
            </div>
          </div>
        )}

        {/* Top Bar: Close + Add Sound Pill */}
        <div className="relative z-20 px-4 pt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center cursor-pointer"
            aria-label="Close camera"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowSoundsSheet(true)}
            className="px-4 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-xs font-bold flex items-center gap-1.5 hover:border-[#EC008C] cursor-pointer max-w-[60%]"
          >
            <Music2 className="w-3.5 h-3.5 text-[#EC008C] shrink-0" />
            <span className="truncate">
              {selectedSound ? selectedSound.title : 'Add sound'}
            </span>
          </button>

          <div className="w-9" />
        </div>

        {/* Recording Progress Bar */}
        {recording && (
          <div className="relative z-20 mx-4 mt-3 h-1.5 rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#7C3AED] to-[#EC008C] transition-all duration-1000 linear"
              style={{
                width: `${maxLimitSeconds ? Math.min(100, (recordSeconds / maxLimitSeconds) * 100) : 100}%`,
              }}
            />
          </div>
        )}

        {/* Timer Countdown Overlay */}
        {countdown !== null && (
          <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
            <span className="text-8xl font-black text-white drop-shadow-[0_0_24px_rgba(236,0,140,0.85)]">
              {countdown}
            </span>
          </div>
        )}

        {/* Right Camera Tools Rail (exact TikTok style) */}
        <div className="absolute right-3 top-24 z-20 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={flipCamera}
            className="flex flex-col items-center gap-1 text-[10px] font-bold text-white/90 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center border border-white/15">
              <RefreshCcw className="w-4.5 h-4.5" />
            </span>
            <span>Flip</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setTimerSetting((prev) => (prev === 0 ? 3 : prev === 3 ? 10 : 0))
            }
            className="flex flex-col items-center gap-1 text-[10px] font-bold text-white/90 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center border border-white/15">
              <Timer className="w-4.5 h-4.5" />
            </span>
            <span>{timerSetting > 0 ? `${timerSetting}s` : 'Timer'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSoundsSheet(true)}
            className="flex flex-col items-center gap-1 text-[10px] font-bold text-white/90 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center border border-white/15">
              <Disc3 className="w-4.5 h-4.5 text-[#EC008C]" />
            </span>
            <span>Sounds</span>
          </button>
        </div>

        {/* Bottom Mode Switcher & Shutter Controls */}
        <div className="mt-auto relative z-20 pb-6 pt-8 px-4 bg-gradient-to-t from-black via-black/75 to-transparent space-y-5">
          {/* Duration / Media Mode Pills */}
          <div className="flex items-center justify-center gap-2.5 overflow-x-auto scrollbar-none">
            {(['unlimited', '15s', '30s', '60s', 'photo', 'youtube'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize transition-all cursor-pointer shrink-0 ${
                  mode === m
                    ? 'bg-white text-[#06020A]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {m === 'youtube' ? 'YouTube' : m === 'unlimited' ? 'Unlimited' : m}
              </button>
            ))}
          </div>

          {/* Recording Timer Badge */}
          {recording && (
            <p className="text-center text-xs font-extrabold text-[#FF2E93] tabular-nums">
              ● {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, '0')}
              {maxLimitSeconds !== null ? ` / ${maxLimitSeconds}s` : ' · Unlimited'}
            </p>
          )}

          {/* Bottom 3-Slot Action Row */}
          <div className="grid grid-cols-3 items-center max-w-xs mx-auto">
            {/* Effects / YouTube Shortcut */}
            <button
              type="button"
              onClick={() => {
                setMediaType('youtube');
                stopCamera();
                setStep('details');
              }}
              className="flex flex-col items-center gap-1 text-[10px] font-bold text-white/85 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center">
                <Youtube className="w-5 h-5 text-[#EC008C]" />
              </span>
              <span>YouTube</span>
            </button>

            {/* Iconic Magenta Record / Shutter Button */}
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={handleShutterTap}
                aria-label={recording ? 'Stop recording' : 'Record or capture'}
                className="w-[74px] h-[74px] rounded-full p-1 border-4 border-[#EC008C]/90 shadow-[0_0_26px_rgba(236,0,140,0.55)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                {recording ? (
                  <span className="w-7 h-7 rounded-md bg-[#EC008C] flex items-center justify-center">
                    <Square className="w-3.5 h-3.5 fill-white text-white" />
                  </span>
                ) : (
                  <span className="w-full h-full rounded-full bg-gradient-to-tr from-[#EC008C] to-[#FF2E93] flex items-center justify-center">
                    {mode === 'youtube' ? (
                      <Youtube className="w-6 h-6 text-white" />
                    ) : mode === 'photo' ? (
                      <ImageIcon className="w-6 h-6 text-white" />
                    ) : null}
                  </span>
                )}
              </button>
            </div>

            {/* Gallery Upload */}
            <button
              type="button"
              onClick={() => {
                if (!isSignedIn) {
                  onRequireSignIn();
                  return;
                }
                galleryInputRef.current?.click();
              }}
              className="flex flex-col items-center gap-1 text-[10px] font-bold text-white/85 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center">
                <Upload className="w-4.5 h-4.5 text-white" />
              </span>
              <span>Upload</span>
            </button>
          </div>

          <input
            ref={galleryInputRef}
            type="file"
            accept={mode === 'photo' ? 'image/*' : 'video/*,image/*'}
            className="hidden"
            onChange={(e) => void handleGalleryFile(e.target.files?.[0] || null)}
          />
        </div>

        {/* Sounds Bottom Sheet */}
        {showSoundsSheet && (
          <div
            className="absolute inset-0 z-40 bg-black/75 flex items-end"
            onClick={() => setShowSoundsSheet(false)}
          >
            <div
              className="w-full max-h-[65%] bg-[#130A1F] border-t border-[#7C3AED]/45 rounded-t-3xl p-4 flex flex-col space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <h3 className="text-sm font-bold flex items-center gap-1.5">
                  <Music2 className="w-4 h-4 text-[#EC008C]" />
                  Add Sound · Work With Artists
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSoundsSheet(false)}
                  className="p-1 text-purple-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2">
                {sounds.length === 0 ? (
                  <p className="text-xs text-purple-200/60 text-center py-6">
                    No artist sounds added yet. Original sound will be used.
                  </p>
                ) : (
                  sounds.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedSoundId(s.id);
                        setShowSoundsSheet(false);
                      }}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left cursor-pointer ${
                        selectedSoundId === s.id
                          ? 'bg-[#EC008C]/20 border-[#EC008C]'
                          : 'bg-[#090412] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#EC008C] flex items-center justify-center shrink-0">
                          <Disc3 className="w-4 h-4 text-white" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{s.title}</p>
                          <p className="text-[11px] text-purple-200/70 truncate">
                            {s.artistName} · {s.usesCount || 0} uses
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#EC008C]">Use</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ================= STEP 2: TIKTOK POST DETAILS SCREEN ================= */
  return (
    <div className="min-h-full bg-[#06020A] text-white flex flex-col">
      <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep('capture')}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-bold">Post</h2>
        <div className="w-8" />
      </div>

      <form onSubmit={handleSubmitPost} className="flex-1 p-4 space-y-4 pb-24">
        {/* Top Split Row: Caption + Right Cover Thumbnail */}
        <div className="flex gap-3">
          <div className="flex-1 space-y-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add a catchy title..."
              className="w-full px-3 py-2 rounded-xl bg-[#150C21] border border-white/10 text-xs font-bold text-white placeholder:text-purple-200/45 focus:border-[#EC008C] focus:outline-none"
            />
            <textarea
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Describe your post, add #hashtags..."
              className="w-full px-3 py-2 rounded-xl bg-[#150C21] border border-white/10 text-xs text-white placeholder:text-purple-200/45 focus:border-[#EC008C] focus:outline-none resize-none"
            />
          </div>

          <div className="w-24 h-32 rounded-xl overflow-hidden bg-[#150C21] border border-white/15 relative shrink-0 flex items-center justify-center">
            {mediaType === 'youtube' ? (
              youtubeUrl && getYouTubeThumbnailUrl(youtubeUrl) ? (
                <img
                  src={getYouTubeThumbnailUrl(youtubeUrl) || ''}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Youtube className="w-8 h-8 text-[#EC008C]" />
              )
            ) : mediaType === 'video' && previewUrl ? (
              <video
                src={previewUrl}
                className="w-full h-full object-cover"
                muted
                playsInline
              />
            ) : previewUrl ? (
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-6 h-6 text-purple-200/40" />
            )}
            <span className="absolute bottom-0 inset-x-0 py-0.5 text-[9px] font-bold text-center bg-black/65">
              {durationSec
                ? durationSec >= 60
                  ? `${Math.floor(durationSec / 60)}:${String(durationSec % 60).padStart(2, '0')}`
                  : `${durationSec}s`
                : 'Cover'}
            </span>
          </div>
        </div>

        {/* YouTube URL Field if selected */}
        {mediaType === 'youtube' && (
          <input
            type="url"
            required
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://youtube.com/watch?v=..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#150C21] border border-[#EC008C]/40 text-xs text-white focus:outline-none"
          />
        )}

        {/* Hashtag Quick Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          <Hash className="w-3.5 h-3.5 text-[#EC008C] shrink-0" />
          {QUICK_HASHTAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() =>
                setCaption((prev) =>
                  prev.includes(tag) ? prev : `${prev}${prev ? ' ' : ''}${tag}`
                )
              }
              className="px-2.5 py-1 rounded-full bg-[#150C21] border border-white/10 text-[11px] font-semibold text-purple-100 hover:border-[#EC008C] shrink-0 cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Official Neon Option Rows */}
        <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/35 shadow-[0_0_22px_rgba(124,58,237,0.12)] divide-y divide-white/8 overflow-hidden">
          <button
            type="button"
            onClick={() => setStep('capture')}
            className="w-full px-4 py-3.5 flex items-center justify-between text-xs cursor-pointer hover:bg-white/5"
          >
            <span className="flex items-center gap-2.5 font-semibold">
              <Music2 className="w-4 h-4 text-[#EC008C]" />
              Sound
            </span>
            <span className="flex items-center gap-1 text-purple-200/70">
              {selectedSound ? selectedSound.title : 'Original Sound'}
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          <div className="px-4 py-3.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-2.5 font-semibold">
              {visibility === 'everyone' ? (
                <Globe className="w-4 h-4 text-purple-300" />
              ) : visibility === 'followers' ? (
                <Users className="w-4 h-4 text-purple-300" />
              ) : (
                <Lock className="w-4 h-4 text-purple-300" />
              )}
              Who can watch this post
            </span>
            <select
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as 'everyone' | 'followers' | 'only-me')
              }
              className="bg-[#090412] border border-[#7C3AED]/35 rounded-lg px-2 py-1 text-[11px] text-white"
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers</option>
              <option value="only-me">Only me</option>
            </select>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-2.5 font-semibold">
              <MessageCircle className="w-4 h-4 text-purple-300" />
              Allow comments
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={allowComments}
              onClick={() => setAllowComments((v) => !v)}
              className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer border ${
                allowComments
                  ? 'bg-gradient-to-r from-[#EC008C] to-[#FF2E93] border-[#FF2E93]/60 shadow-[0_0_12px_rgba(236,0,140,0.48)]'
                  : 'bg-[#24143D] border-[#7C3AED]/30'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform shadow ${
                  allowComments ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-2.5 font-semibold">
              <Repeat2 className="w-4 h-4 text-purple-300" />
              Allow Duet &amp; Stitch
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={allowDuet}
              onClick={() => setAllowDuet((v) => !v)}
              className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer border ${
                allowDuet
                  ? 'bg-gradient-to-r from-[#EC008C] to-[#FF2E93] border-[#FF2E93]/60 shadow-[0_0_12px_rgba(236,0,140,0.48)]'
                  : 'bg-[#24143D] border-[#7C3AED]/30'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform shadow ${
                  allowDuet ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {err && <p className="text-xs font-semibold text-rose-400">{err}</p>}

        {/* Bottom Sticky Drafts + Post Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={saveDraft}
            className="py-3 rounded-xl bg-[#1A0E29] border border-[#7C3AED]/35 text-sm font-bold text-white cursor-pointer hover:bg-[#241338]"
          >
            Drafts
          </button>
          <button
            type="submit"
            disabled={busy}
            className="py-3 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-sm font-extrabold text-white shadow-[0_6px_26px_rgba(236,0,140,0.52)] hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Publishing...' : 'Publish'}
          </button>
        </div>
      </form>
    </div>
  );
}
