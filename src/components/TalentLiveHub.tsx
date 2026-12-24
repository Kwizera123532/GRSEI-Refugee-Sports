import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Coins,
  Flame,
  Gift,
  Radio,
  Send,
  Sparkles,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { VIRTUAL_GIFTS, getGiftById } from '../lib/talentEcosystemConfig';
import {
  endLiveRoom,
  fetchLiveEvents,
  fetchLiveRooms,
  sendLiveChat,
  sendLiveGift,
  startLiveRoom,
} from '../lib/talentSupabase';
import type { TalentLiveEvent, TalentLiveRoom } from '../types';

interface TalentLiveHubProps {
  accessToken?: string;
  myCreatorId?: string;
  myDisplayName: string;
  coinBalance: number;
  verifiedCreatorIds: string[];
  onCoinBalanceChange: (nextBalance: number) => void;
  onOpenCoinsModal: () => void;
  onRequireSignIn: () => boolean;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

const LIVE_CATEGORIES = [
  'Music & Singing',
  'Comedy & Skits',
  'Dance Battle',
  'Sports Freestyle',
  'Talk & Storytelling',
  'Community Q&A',
];

export function TalentLiveHub({
  accessToken,
  myCreatorId,
  myDisplayName,
  coinBalance,
  verifiedCreatorIds,
  onCoinBalanceChange,
  onOpenCoinsModal,
  onRequireSignIn,
  onFlash,
}: TalentLiveHubProps) {
  const [rooms, setRooms] = useState<TalentLiveRoom[]>([]);
  const [loading, setLoading] = useState(true);

  // Go Live composer
  const [showGoLive, setShowGoLive] = useState(false);
  const [liveTitle, setLiveTitle] = useState('');
  const [liveCategory, setLiveCategory] = useState(LIVE_CATEGORIES[0]);
  const [liveGoal, setLiveGoal] = useState('');
  const [starting, setStarting] = useState(false);

  // Active room viewer / broadcaster
  const [activeRoom, setActiveRoom] = useState<TalentLiveRoom | null>(null);
  const [isHosting, setIsHosting] = useState(false);
  const [events, setEvents] = useState<TalentLiveEvent[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [showGifts, setShowGifts] = useState(false);
  const [giftBusyId, setGiftBusyId] = useState<string | null>(null);
  const [floatingGift, setFloatingGift] = useState<{
    id: string;
    senderName: string;
    giftName: string;
    emoji: string;
    coins: number;
  } | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastGiftEventIdRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const loadRooms = useCallback(async () => {
    const list = await fetchLiveRooms();
    setRooms(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRooms();
    const t = window.setInterval(() => {
      void loadRooms();
    }, 6000);
    return () => window.clearInterval(t);
  }, [loadRooms]);

  // Poll events inside active room
  useEffect(() => {
    if (!activeRoom) return;
    let active = true;
    const poll = async () => {
      const data = await fetchLiveEvents(activeRoom.id);
      if (!active) return;
      if (data.room) {
        setActiveRoom(data.room);
      }
      setEvents(data.events);
      const newestGift = [...data.events].reverse().find((e) => e.type === 'gift');
      if (newestGift && newestGift.id !== lastGiftEventIdRef.current) {
        lastGiftEventIdRef.current = newestGift.id;
        const g = newestGift.giftId ? getGiftById(newestGift.giftId) : undefined;
        setFloatingGift({
          id: newestGift.id,
          senderName: newestGift.senderName,
          giftName: newestGift.giftName || g?.name || 'Gift',
          emoji: g?.emoji || '🎁',
          coins: newestGift.giftCoins || g?.coins || 0,
        });
        window.setTimeout(() => {
          setFloatingGift((prev) => (prev?.id === newestGift.id ? null : prev));
        }, 3200);
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeRoom?.id]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [events.length]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startCameraPreview = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera preview is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError('Camera access was blocked. Live chat & gifting still work.');
    }
  }, []);

  const handleGoLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRequireSignIn() || !accessToken) return;
    if (!liveTitle.trim()) {
      onFlash('err', 'Enter a title for your LIVE session.');
      return;
    }
    setStarting(true);
    const res = await startLiveRoom(accessToken, {
      title: liveTitle.trim(),
      category: liveCategory,
      goalLabel: liveGoal.trim() || undefined,
    });
    setStarting(false);
    if (!res.ok || !res.room) {
      onFlash('err', res.error || 'Could not start LIVE session.');
      return;
    }
    lastGiftEventIdRef.current = null;
    setActiveRoom(res.room);
    setIsHosting(true);
    setEvents([]);
    setShowGoLive(false);
    setLiveTitle('');
    setLiveGoal('');
    void loadRooms();
    void startCameraPreview();
    onFlash('ok', 'You are LIVE!');
  };

  const handleJoinRoom = (room: TalentLiveRoom) => {
    lastGiftEventIdRef.current = null;
    setActiveRoom(room);
    setIsHosting(Boolean(myCreatorId && room.hostId === myCreatorId));
    setEvents([]);
    setShowGifts(false);
    if (myCreatorId && room.hostId === myCreatorId) {
      void startCameraPreview();
    }
  };

  const handleLeaveOrEnd = async (endSession: boolean) => {
    stopCamera();
    if (endSession && activeRoom && accessToken) {
      await endLiveRoom(accessToken, activeRoom.id);
      onFlash('ok', 'LIVE session ended.');
      void loadRooms();
    }
    setActiveRoom(null);
    setIsHosting(false);
    setCameraError(null);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !onRequireSignIn() || !accessToken) return;
    const text = chatDraft.trim();
    if (!text) return;
    setChatBusy(true);
    setChatDraft('');
    const res = await sendLiveChat(accessToken, activeRoom.id, text, myDisplayName);
    setChatBusy(false);
    if (res.ok && res.event) {
      setEvents((prev) => [...prev, res.event!]);
    } else {
      setChatDraft(text);
      onFlash('err', res.error || 'Could not send message.');
    }
  };

  const handleSendGift = async (giftId: string) => {
    if (!activeRoom || !onRequireSignIn() || !accessToken) return;
    const gift = getGiftById(giftId);
    if (!gift) return;
    if (coinBalance < gift.coins) {
      onFlash('err', `Need ${gift.coins} coins for ${gift.name}. Top up your balance.`);
      onOpenCoinsModal();
      return;
    }
    setGiftBusyId(giftId);
    const res = await sendLiveGift(accessToken, activeRoom.id, giftId, myDisplayName);
    setGiftBusyId(null);
    if (res.ok) {
      if (typeof res.coinBalance === 'number') {
        onCoinBalanceChange(res.coinBalance);
      }
      if (typeof res.giftsReceivedCoins === 'number') {
        setActiveRoom((prev) =>
          prev ? { ...prev, giftsReceivedCoins: res.giftsReceivedCoins! } : prev
        );
      }
      if (res.event) {
        lastGiftEventIdRef.current = res.event.id;
        setEvents((prev) => [...prev, res.event!]);
      }
      setFloatingGift({
        id: res.event?.id || String(Date.now()),
        senderName: myDisplayName,
        giftName: gift.name,
        emoji: gift.emoji,
        coins: gift.coins,
      });
      setShowGifts(false);
      window.setTimeout(() => setFloatingGift(null), 3200);
    } else {
      onFlash('err', res.error || 'Could not send gift.');
    }
  };

  return (
    <div className="space-y-6">
      {/* LIVE Header Bar */}
      <div className="bg-gradient-to-r from-[#06152B] via-[#0A2240] to-[#1A103D] text-white rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border border-white/10 shadow-md">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span>Talent Unbound LIVE</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
            Live Rooms &amp; Virtual Gifts
          </h2>
          <p className="text-sm text-slate-300">
            Watch live talent, chat in real time, and support creators with coins &amp; gifts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (onRequireSignIn()) onOpenCoinsModal();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/20 border border-amber-300/40 text-amber-200 cursor-pointer"
          >
            <Coins className="w-4 h-4 text-amber-300" />
            <span className="tabular-nums">{coinBalance} Coins</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onRequireSignIn()) setShowGoLive(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-sm cursor-pointer"
          >
            <Radio className="w-4 h-4" />
            <span>Go LIVE</span>
          </button>
        </div>
      </div>

      {/* Active Rooms Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-56 bg-white border border-slate-200 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
            <Radio className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-[#0A2240]">No creators are LIVE right now</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Start a live session to sing, perform comedy, share dance moves, chat with fans, and receive gifts.
          </p>
          <button
            type="button"
            onClick={() => {
              if (onRequireSignIn()) setShowGoLive(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl cursor-pointer"
          >
            <Video className="w-4 h-4" />
            <span>Start First LIVE</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room) => {
            const isVerified = room.hostVerified || verifiedCreatorIds.includes(room.hostId);
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => handleJoinRoom(room)}
                className="group text-left bg-[#06152B] text-white rounded-2xl overflow-hidden border border-slate-800 hover:border-rose-500/70 transition-all shadow-sm cursor-pointer flex flex-col"
              >
                <div className="relative h-40 bg-gradient-to-br from-[#0A2240] via-[#1B2A59] to-[#4C1D4F] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rounded-lg bg-rose-600 text-white">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      LIVE
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg bg-black/50 text-white tabular-nums">
                      <Users className="w-3.5 h-3.5" />
                      {room.viewersCount || 1}
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-amber-200 font-medium">{room.category}</p>
                      <h3 className="font-semibold text-base leading-snug line-clamp-2">
                        {room.title}
                      </h3>
                    </div>
                  </div>
                </div>
                <div className="p-3.5 bg-[#0A182D] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {room.hostAvatarUrl ? (
                      <img
                        src={room.hostAvatarUrl}
                        alt={room.hostName}
                        className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#15803D] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {(room.hostName || 'C').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <span className="text-sm font-semibold truncate flex items-center gap-1">
                      <span className="truncate">{room.hostName}</span>
                      {isVerified && (
                        <BadgeCheck
                          className="w-4 h-4 text-[#38BDF8] shrink-0"
                          aria-label="Verified Creator"
                        />
                      )}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 tabular-nums shrink-0">
                    <Gift className="w-3.5 h-3.5" />
                    {room.giftsReceivedCoins || 0}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Go Live Setup Modal */}
      {showGoLive && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGoLive(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#0A2240]">Go LIVE</h3>
              <button
                type="button"
                onClick={() => setShowGoLive(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleGoLive} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  LIVE Title
                </label>
                <input
                  type="text"
                  required
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Friday Acoustic Session from Giharo"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Category
                </label>
                <select
                  value={liveCategory}
                  onChange={(e) => setLiveCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:border-[#0A2240] focus:outline-none"
                >
                  {LIVE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Gift Goal (Optional)
                </label>
                <input
                  type="text"
                  value={liveGoal}
                  onChange={(e) => setLiveGoal(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. 500 coins for new studio mic"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2240] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={starting}
                className="w-full py-3 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 rounded-xl cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Radio className="w-4 h-4" />
                <span>{starting ? 'Starting LIVE...' : 'Start LIVE Now'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Active LIVE Room Stage Modal */}
      {activeRoom && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-5xl bg-[#07111F] text-white rounded-2xl overflow-hidden border border-white/15 shadow-2xl grid grid-cols-1 lg:grid-cols-12 max-h-[92vh]">
            {/* Video Stage */}
            <div className="lg:col-span-7 relative min-h-[300px] sm:min-h-[460px] bg-gradient-to-br from-[#0A2240] via-[#1C2147] to-[#3B173D] flex flex-col justify-between p-4">
              {isHosting && (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 bg-black/50 backdrop-blur-xs rounded-xl px-3 py-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold flex items-center gap-1 truncate">
                      <span className="truncate">{activeRoom.hostName}</span>
                      {(activeRoom.hostVerified ||
                        verifiedCreatorIds.includes(activeRoom.hostId)) && (
                        <BadgeCheck className="w-4 h-4 text-[#38BDF8] shrink-0" />
                      )}
                    </p>
                    <p className="text-[11px] text-amber-200 truncate">{activeRoom.title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-black/50 tabular-nums">
                    <Gift className="w-3.5 h-3.5 text-amber-300" />
                    {activeRoom.giftsReceivedCoins || 0}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleLeaveOrEnd(false)}
                    className="p-2 rounded-lg bg-black/50 hover:bg-black/75 text-white cursor-pointer"
                    aria-label="Close live room"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Center status for viewers or camera blocked */}
              {(!isHosting || cameraError) && (
                <div className="relative z-10 my-auto text-center space-y-2 px-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                    {cameraError ? (
                      <VideoOff className="w-7 h-7 text-rose-300" />
                    ) : (
                      <Flame className="w-8 h-8 text-amber-300" />
                    )}
                  </div>
                  <p className="text-base font-semibold">{activeRoom.title}</p>
                  <p className="text-xs text-slate-300 max-w-sm mx-auto">
                    {cameraError ||
                      'Interactive LIVE room connected. Chat below or send a virtual gift to support the creator.'}
                  </p>
                </div>
              )}

              {/* Floating Gift Burst */}
              {floatingGift && (
                <div className="relative z-20 mx-auto my-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/95 via-rose-500/95 to-purple-600/95 text-white shadow-lg inline-flex items-center gap-2 animate-bounce">
                  <span className="text-xl">{floatingGift.emoji}</span>
                  <span className="text-xs font-bold">
                    {floatingGift.senderName} sent {floatingGift.giftName} (+{floatingGift.coins})
                  </span>
                </div>
              )}

              {/* Bottom Stage Controls */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                {activeRoom.goalLabel ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-black/55 rounded-lg text-amber-200">
                    <Sparkles className="w-3.5 h-3.5" />
                    {activeRoom.goalLabel}
                  </span>
                ) : (
                  <span className="text-xs text-slate-200 bg-black/45 px-2.5 py-1 rounded-lg">
                    {activeRoom.category}
                  </span>
                )}

                {isHosting ? (
                  <button
                    type="button"
                    onClick={() => void handleLeaveOrEnd(true)}
                    className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 rounded-xl cursor-pointer"
                  >
                    End LIVE
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (onRequireSignIn()) setShowGifts((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-gradient-to-r from-amber-400 to-amber-600 text-[#06152B] rounded-xl cursor-pointer"
                  >
                    <Gift className="w-4 h-4" />
                    <span>Send Gift</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Chat & Gift Panel */}
            <div className="lg:col-span-5 flex flex-col border-t lg:border-t-0 lg:border-l border-white/10 max-h-[420px] lg:max-h-[540px]">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Live Chat
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (onRequireSignIn()) onOpenCoinsModal();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline cursor-pointer tabular-nums"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>{coinBalance} coins</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-sm">
                {events.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">
                    Welcome to the live room. Say hello!
                  </p>
                ) : (
                  events.map((ev) => {
                    const g = ev.giftId ? getGiftById(ev.giftId) : undefined;
                    if (ev.type === 'gift') {
                      return (
                        <div
                          key={ev.id}
                          className="rounded-xl px-3 py-2 bg-gradient-to-r from-amber-500/20 to-rose-500/20 border border-amber-400/30 text-xs flex items-center gap-2"
                        >
                          <span className="text-lg">{g?.emoji || '🎁'}</span>
                          <span>
                            <strong className="text-amber-200">{ev.senderName}</strong>{' '}
                            <span className="text-white">sent {ev.giftName}</span>{' '}
                            <span className="text-amber-300 font-semibold">
                              ({ev.giftCoins} coins)
                            </span>
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div key={ev.id} className="text-xs leading-relaxed">
                        <span className="font-semibold text-sky-300 mr-1.5">
                          {ev.senderName}:
                        </span>
                        <span className="text-slate-100 break-words">{ev.message}</span>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Virtual Gift Tray */}
              {showGifts && (
                <div className="p-3 bg-[#0D1E36] border-t border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-200">Pick a Virtual Gift</span>
                    <button
                      type="button"
                      onClick={() => setShowGifts(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {VIRTUAL_GIFTS.map((gift) => (
                      <button
                        key={gift.id}
                        type="button"
                        disabled={giftBusyId === gift.id}
                        onClick={() => void handleSendGift(gift.id)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-center transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <div className="text-xl">{gift.emoji}</div>
                        <div className="text-[11px] font-semibold text-white truncate">
                          {gift.name}
                        </div>
                        <div className="text-[10px] font-bold text-amber-300 tabular-nums">
                          {gift.coins} coins
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleSendChat}
                className="p-3 border-t border-white/10 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  maxLength={240}
                  placeholder="Say something nice..."
                  className="flex-1 px-3 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300"
                />
                {!isHosting && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onRequireSignIn()) setShowGifts((v) => !v);
                    }}
                    className="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 cursor-pointer"
                    aria-label="Open gifts"
                  >
                    <Gift className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={chatBusy || !chatDraft.trim()}
                  className="p-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white cursor-pointer"
                  aria-label="Send chat"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
