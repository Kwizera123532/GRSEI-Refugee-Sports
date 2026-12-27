import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Check,
  ChevronRight,
  Flame,
  Heart,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Palette,
  Play,
  Plus,
  Radio,
  Search,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import type {
  TalentLiveRoom,
  TalentPost,
  TalentPublicProfile,
} from '../../types';
import { getYouTubeThumbnailUrl } from '../../lib/supabase';
import { ResilientImage } from '../ResilientImage';
import { TalentEmblem, formatCompactCount } from './TalentBrandMark';

type ExploreCategory = 'for-you' | 'trending' | 'art' | 'music' | 'video';

interface TalentExploreViewProps {
  myAvatarUrl?: string;
  myDisplayName: string;
  myUserId?: string;
  unreadNotifications: number;
  creators: TalentPublicProfile[];
  posts: TalentPost[];
  liveRooms: TalentLiveRoom[];
  verifiedCreatorIds: string[];
  followingMap: Record<string, string[]>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMyProfile: () => void;
  onOpenNotifications: () => void;
  onOpenCreatorProfile: (creatorId: string) => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenPost: (post: TalentPost) => void;
  onToggleLike: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onOpenLive: () => void;
  onOpenAdvertise: () => void;
  onOpenCreatePost: () => void;
}

const CATEGORIES: Array<{
  id: ExploreCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'for-you', label: 'For You', icon: Flame },
  { id: 'trending', label: 'Trending', icon: Sparkles },
  { id: 'art', label: 'Art', icon: Palette },
  { id: 'music', label: 'Music', icon: Music2 },
  { id: 'video', label: 'Video', icon: Video },
];

const RING_GRADIENTS = [
  'from-[#FF4D94] via-[#A855F7] to-[#FBBF24]',
  'from-[#EC4899] via-[#7C3AED] to-[#6366F1]',
  'from-[#38BDF8] via-[#A855F7] to-[#EC4899]',
  'from-[#FBBF24] via-[#FB7185] to-[#A855F7]',
  'from-[#C084FC] via-[#EC4899] to-[#F472B6]',
];

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'Now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function AvatarCircle({
  src,
  name,
  size,
  className = '',
}: {
  src?: string;
  name: string;
  size: number;
  className?: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover ${className}`}
      />
    );
  }
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#EC008C] flex items-center justify-center font-extrabold text-white select-none ${
        size >= 60 ? 'text-xl' : size >= 40 ? 'text-sm' : 'text-[10px]'
      } ${className}`}
    >
      {initials || 'TU'}
    </div>
  );
}

export function TalentExploreView({
  myAvatarUrl,
  myDisplayName,
  myUserId,
  unreadNotifications,
  creators,
  posts,
  liveRooms,
  verifiedCreatorIds,
  followingMap,
  searchQuery,
  onSearchChange,
  onOpenMyProfile,
  onOpenNotifications,
  onOpenCreatorProfile,
  onToggleFollow,
  onOpenPost,
  onToggleLike,
  onOpenComments,
  onOpenLive,
  onOpenAdvertise,
  onOpenCreatePost,
}: TalentExploreViewProps) {
  const [category, setCategory] = useState<ExploreCategory>('for-you');
  const [showAllCreators, setShowAllCreators] = useState(false);

  const isFollowingId = (targetId: string) => {
    const found = creators.find((c) => c.id === targetId);
    if (found?.isFollowing) return true;
    if (myUserId && (followingMap[myUserId] || []).includes(targetId)) return true;
    return false;
  };

  // Real creators filtered by search & sorted by follower count
  const sortedCreators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? creators.filter(
          (c) =>
            (c.stageName || c.fullName).toLowerCase().includes(q) ||
            (c.category || '').toLowerCase().includes(q) ||
            (c.bio || '').toLowerCase().includes(q)
        )
      : creators;
    return [...list].sort(
      (a, b) => (b.followersCount || 0) - (a.followersCount || 0)
    );
  }, [creators, searchQuery]);

  const topCreator = sortedCreators[0] || null;

  // Real posts filtered by category + search
  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = posts.filter((p) => {
      if (q) {
        const hay = `${p.title} ${p.caption} ${p.creatorName} ${p.creatorCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category === 'art') {
        const cat = `${p.creatorCategory} ${p.title} ${p.caption}`.toLowerCase();
        return (
          cat.includes('art') ||
          cat.includes('paint') ||
          cat.includes('design') ||
          cat.includes('draw') ||
          cat.includes('creative') ||
          cat.includes('dance') ||
          p.mediaType === 'photo'
        );
      }
      if (category === 'music') {
        const cat = `${p.creatorCategory} ${p.title} ${p.caption}`.toLowerCase();
        return (
          cat.includes('music') ||
          cat.includes('song') ||
          cat.includes('vocal') ||
          cat.includes('sing') ||
          cat.includes('beat') ||
          cat.includes('rap')
        );
      }
      if (category === 'video') {
        return p.mediaType === 'video' || p.mediaType === 'youtube';
      }
      return true;
    });

    if (category === 'trending') {
      list = [...list].sort(
        (a, b) =>
          (b.viewsCount || 0) + (b.likesCount || 0) * 5 -
          ((a.viewsCount || 0) + (a.likesCount || 0) * 5)
      );
    }
    return list;
  }, [posts, category, searchQuery]);

  // People to follow (other real creators, excluding top spotlight if enough exist)
  const peopleToFollow = useMemo(() => {
    const others = sortedCreators.filter((c) => c.id !== myUserId);
    if (showAllCreators) return others;
    const withoutTop = topCreator && others.length > 5
      ? others.filter((c) => c.id !== topCreator.id)
      : others;
    return withoutTop.slice(0, 12);
  }, [sortedCreators, myUserId, topCreator, showAllCreators]);

  return (
    <div className="min-h-full relative overflow-hidden bg-gradient-to-b from-[#0E0526] via-[#210A47] to-[#110628] text-white pb-28">
      {/* Cosmic nebula glows & subtle starfield */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] max-w-[440px] mx-auto bg-[radial-gradient(ellipse_at_85%_8%,rgba(236,72,153,0.45)_0%,transparent_55%),radial-gradient(ellipse_at_15%_24%,rgba(124,58,237,0.42)_0%,transparent_52%),radial-gradient(ellipse_at_55%_62%,rgba(251,146,60,0.16)_0%,transparent_55%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 bg-[radial-gradient(1.5px_1.5px_at_18%_7%,#ffffff_99%,transparent),radial-gradient(1.5px_1.5px_at_72%_12%,#fbcfe8_99%,transparent),radial-gradient(1px_1px_at_36%_18%,#fde68a_99%,transparent),radial-gradient(1.5px_1.5px_at_88%_28%,#c4b5fd_99%,transparent),radial-gradient(1px_1px_at_12%_42%,#ffffff_99%,transparent),radial-gradient(1.5px_1.5px_at_64%_49%,#f9a8d4_99%,transparent),radial-gradient(1px_1px_at_28%_68%,#ddd6fe_99%,transparent),radial-gradient(1.5px_1.5px_at_81%_76%,#fde68a_99%,transparent),radial-gradient(1px_1px_at_45%_88%,#ffffff_99%,transparent)]"
      />

      <div className="relative z-10 px-4 pt-4 space-y-4">
        {/* ================= HEADER: Avatar | Explore ✨ | Bell ================= */}
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={onOpenMyProfile}
            className="relative shrink-0 mt-1 cursor-pointer group"
            aria-label="Open my profile"
          >
            <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-[#EC4899] via-[#A855F7] to-[#FBBF24] shadow-[0_0_18px_rgba(236,72,153,0.55)]">
              <div className="p-[2px] rounded-full bg-[#13072A]">
                {myAvatarUrl ? (
                  <AvatarCircle src={myAvatarUrl} name={myDisplayName} size={42} />
                ) : (
                  <TalentEmblem size={42} />
                )}
              </div>
            </div>
            <span className="w-3 h-3 rounded-full bg-[#FDE047] border-2 border-[#13072A] absolute top-0 right-0" />
          </button>

          <div className="flex-1 text-center pt-0.5 min-w-0">
            <h1 className="text-[32px] leading-none font-black tracking-tight inline-flex items-center justify-center gap-1.5">
              <span className="bg-gradient-to-r from-[#FF5EB3] via-[#F472B6] to-[#FCD34D] bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(236,72,153,0.35)]">
                Explore
              </span>
              <Sparkles className="w-6 h-6 text-[#FCD34D] drop-shadow-[0_0_10px_rgba(252,211,77,0.7)] shrink-0" />
            </h1>
            <p className="mt-1.5 text-[11px] font-medium text-purple-100/85 truncate">
              Discover creators. Get inspired. Create magic.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.28)] hover:bg-white/15 cursor-pointer shrink-0 mt-0.5"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5 text-white" />
            {unreadNotifications > 0 && (
              <span className="min-w-[19px] h-[19px] px-1 rounded-full bg-[#EC008C] text-[10px] font-extrabold text-white flex items-center justify-center border-2 border-[#1A0938] absolute -top-1 -right-1 shadow-[0_0_10px_rgba(236,0,140,0.7)]">
                {unreadNotifications > 99 ? '99+' : unreadNotifications}
              </span>
            )}
          </button>
        </div>

        {/* ================= CATEGORY FILTER PILLS ================= */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-[#1C0B38] shadow-[0_4px_18px_rgba(255,255,255,0.35)]'
                    : 'bg-[#190A35]/75 backdrop-blur-md border border-white/18 text-purple-100 hover:bg-white/15'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    active ? 'text-[#EC008C]' : 'text-purple-200/85'
                  }`}
                />
                <span>{cat.label}</span>
              </button>
            );
          })}
          {liveRooms.length > 0 && (
            <button
              type="button"
              onClick={onOpenLive}
              className="px-3.5 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 bg-gradient-to-r from-[#EC008C] to-[#F43F5E] text-white shadow-[0_0_18px_rgba(236,0,140,0.5)] cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>LIVE ({liveRooms.length})</span>
            </button>
          )}
        </div>

        {/* ================= COMPACT GLASS SEARCH + QUICK LINKS ================= */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-purple-200/65 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search creators, music, videos..."
              className="w-full pl-9 pr-8 py-2 rounded-full bg-[#15082E]/75 backdrop-blur-md border border-white/15 text-xs text-white placeholder:text-purple-200/50 focus:outline-none focus:border-[#F472B6]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="p-1 rounded-full text-purple-200/70 hover:text-white absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenLive}
            className="px-3 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/18 text-[11px] font-bold text-white inline-flex items-center gap-1 shrink-0 hover:bg-white/18 cursor-pointer"
            title="LIVE Rooms"
          >
            <Radio className="w-3.5 h-3.5 text-[#FF5EB3]" />
            <span>LIVE</span>
          </button>
          <button
            type="button"
            onClick={onOpenAdvertise}
            className="px-2.5 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/18 text-[11px] font-bold text-purple-100 inline-flex items-center shrink-0 hover:bg-white/18 cursor-pointer"
            aria-label="Advertise"
            title="Promote / Advertise"
          >
            <Megaphone className="w-3.5 h-3.5 text-[#FCD34D]" />
          </button>
        </div>

        {/* ================= FEATURED TOP CREATOR CARD ================= */}
        {topCreator && (
          <div className="relative rounded-3xl p-4 overflow-hidden bg-gradient-to-br from-[#3B1876]/85 via-[#25104F]/88 to-[#1F0B3F]/90 backdrop-blur-xl border border-[#C084FC]/45 shadow-[0_12px_40px_rgba(91,33,182,0.45),inset_0_1px_0_rgba(255,255,255,0.2)]">
            {/* Subtle cosmic planet silhouette on right */}
            <svg
              aria-hidden="true"
              viewBox="0 0 140 100"
              className="pointer-events-none absolute -right-4 top-2 w-36 h-24 opacity-30"
            >
              <circle cx="72" cy="50" r="24" fill="url(#planetGrad)" />
              <ellipse
                cx="72"
                cy="52"
                rx="54"
                ry="12"
                fill="none"
                stroke="#E879F9"
                strokeWidth="3"
                transform="rotate(-14 72 52)"
              />
              <defs>
                <radialGradient id="planetGrad" cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#F0ABFC" />
                  <stop offset="100%" stopColor="#4C1D95" />
                </radialGradient>
              </defs>
            </svg>

            <button
              type="button"
              onClick={() => onOpenCreatorProfile(topCreator.id)}
              aria-label="Creator options"
              className="absolute right-3.5 top-3 text-purple-100/75 hover:text-white cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            <div className="relative z-10 flex items-center gap-3.5">
              {/* Large Glowing Ring Avatar */}
              <button
                type="button"
                onClick={() => onOpenCreatorProfile(topCreator.id)}
                className="relative shrink-0 cursor-pointer"
              >
                <div className="p-[3px] rounded-full bg-gradient-to-tr from-[#EC4899] via-[#A855F7] to-[#FBBF24] shadow-[0_0_24px_rgba(236,72,153,0.55)]">
                  <div className="p-[2px] rounded-full bg-[#1C0B3A]">
                    <AvatarCircle
                      src={topCreator.avatarUrl}
                      name={topCreator.stageName || topCreator.fullName}
                      size={76}
                    />
                  </div>
                </div>
                <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#F97316] to-[#FDE047] text-[#1E0B3B] flex items-center justify-center border-2 border-[#1C0B3A] shadow-[0_0_12px_rgba(249,115,22,0.75)] absolute bottom-0 right-0">
                  <Flame className="w-3.5 h-3.5 fill-current" />
                </span>
              </button>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => onOpenCreatorProfile(topCreator.id)}
                  className="text-left cursor-pointer max-w-full"
                >
                  <p className="text-[17px] font-extrabold leading-tight text-white flex items-center gap-1.5 truncate">
                    <span className="truncate">
                      {topCreator.stageName || topCreator.fullName}
                    </span>
                    <Sparkles className="w-4 h-4 text-[#FCD34D] shrink-0" />
                    {verifiedCreatorIds.includes(topCreator.id) && (
                      <BadgeCheck className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    )}
                  </p>
                </button>

                <span className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#3B82F6]/85 text-[10px] font-extrabold text-white shadow-sm">
                  Top Creator
                </span>

                <p className="mt-1.5 text-[11px] leading-snug text-purple-100/85 line-clamp-2">
                  {topCreator.bio || `${topCreator.category || 'Creator'} on Talent Unbound`}
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="flex -space-x-2 shrink-0">
                      {sortedCreators.slice(0, 3).map((c) => (
                        <AvatarCircle
                          key={c.id}
                          src={c.avatarUrl}
                          name={c.stageName || c.fullName}
                          size={18}
                          className="ring-1 ring-[#1C0B3A]"
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-white/95 truncate tabular-nums">
                      {formatCompactCount(topCreator.followersCount || 0)} followers
                    </span>
                  </div>

                  {myUserId === topCreator.id ? (
                    <button
                      type="button"
                      onClick={() => onOpenCreatorProfile(topCreator.id)}
                      className="px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-extrabold text-white shrink-0 cursor-pointer"
                    >
                      Profile
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleFollow(topCreator.id)}
                      className={`px-5 py-1.5 rounded-full text-xs font-extrabold shrink-0 cursor-pointer transition-transform active:scale-95 ${
                        isFollowingId(topCreator.id)
                          ? 'bg-white/15 border border-white/25 text-white'
                          : 'bg-gradient-to-r from-[#FF4D94] via-[#FF6B8A] to-[#FFB36B] text-white shadow-[0_6px_18px_rgba(255,77,148,0.5)]'
                      }`}
                    >
                      {isFollowingId(topCreator.id) ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= 2-COLUMN COSMIC POST CARDS GRID ================= */}
        {filteredPosts.length === 0 ? (
          <div className="rounded-3xl p-8 text-center bg-[#190A35]/70 border border-white/15 backdrop-blur-md space-y-3">
            <Sparkles className="w-8 h-8 text-[#FCD34D] mx-auto" />
            <p className="text-sm font-extrabold">No posts match this filter yet</p>
            <p className="text-xs text-purple-200/75 max-w-xs mx-auto">
              Switch back to For You or share the first creation in this category.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              {category !== 'for-you' && (
                <button
                  type="button"
                  onClick={() => setCategory('for-you')}
                  className="px-4 py-2 rounded-full bg-white/12 border border-white/20 text-xs font-bold cursor-pointer"
                >
                  Show All
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCreatePost}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FF4D94] to-[#FFB36B] text-xs font-extrabold cursor-pointer"
              >
                Create Post
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredPosts.slice(0, 8).map((post, idx) => {
              const isVideo = post.mediaType === 'video' || post.mediaType === 'youtube';
              const thumbUrl =
                post.mediaType === 'youtube'
                  ? getYouTubeThumbnailUrl(post.youtubeUrl || post.mediaUrl)
                  : post.mediaType === 'photo'
                  ? post.mediaUrl
                  : '';
              const badgeIsMusic =
                (post.creatorCategory || '').toLowerCase().includes('music') ||
                (post.creatorCategory || '').toLowerCase().includes('sing');
              return (
                <div
                  key={post.id}
                  className="group relative aspect-[4/5] rounded-3xl overflow-hidden bg-[#170933] border border-white/20 shadow-[0_10px_28px_rgba(9,2,26,0.55)]"
                >
                  {/* Full-bleed media */}
                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="absolute inset-0 w-full h-full cursor-pointer text-left"
                    aria-label={post.title}
                  >
                    {post.mediaType === 'video' ? (
                      <video
                        src={post.mediaUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : thumbUrl ? (
                      <ResilientImage
                        src={thumbUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#4C1D95] via-[#BE185D] to-[#1E1B4B]" />
                    )}
                    {/* Top & bottom readability scrims */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/82" />
                  </button>

                  {/* Top overlay: creator avatar + name + time + ••• */}
                  <div className="relative z-10 px-2.5 pt-2.5 flex items-center gap-1.5 pointer-events-none">
                    <button
                      type="button"
                      onClick={() => onOpenCreatorProfile(post.creatorId)}
                      className="flex items-center gap-1.5 min-w-0 flex-1 pointer-events-auto cursor-pointer"
                    >
                      <AvatarCircle
                        src={post.creatorAvatarUrl}
                        name={post.creatorName}
                        size={26}
                        className="ring-1.5 ring-white/60 shrink-0"
                      />
                      <div className="min-w-0 text-left">
                        <p className="text-[11px] font-extrabold text-white truncate leading-tight drop-shadow">
                          {post.creatorName}
                        </p>
                        <p className="text-[9px] text-purple-100/80 leading-tight drop-shadow">
                          {formatRelativeTime(post.createdAt)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCreatorProfile(post.creatorId)}
                      className="p-1 text-white/85 hover:text-white pointer-events-auto cursor-pointer shrink-0"
                      aria-label="Open creator profile"
                    >
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Center frosted Play button for video/YouTube */}
                  {isVideo && (
                    <button
                      type="button"
                      onClick={() => onOpenPost(post)}
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-black/40 backdrop-blur-md border border-white/45 flex items-center justify-center shadow-[0_6px_22px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform cursor-pointer"
                      aria-label="Play video"
                    >
                      <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                    </button>
                  )}

                  {/* Bottom overlay: category/sound pill, title, likes, comments, circular heart */}
                  <div className="absolute inset-x-0 bottom-0 z-10 p-2.5 space-y-1.5 pointer-events-none">
                    {badgeIsMusic ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/50 backdrop-blur-md border border-white/15 max-w-full">
                        <Music2 className="w-3 h-3 text-[#C4B5FD] shrink-0" />
                        <div className="min-w-0 leading-tight">
                          <p className="text-[10px] font-bold text-white truncate">
                            {post.title}
                          </p>
                          <p className="text-[9px] text-purple-200/80 truncate">
                            by {post.creatorName}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#311761]/80 backdrop-blur-md border border-[#C084FC]/35 text-[9px] font-bold text-purple-50">
                        <Sparkles className="w-2.5 h-2.5 text-[#FCD34D]" />
                        {idx === 0 ? 'Featured' : post.creatorCategory || 'Creator'}
                      </span>
                    )}

                    {!badgeIsMusic && (
                      <p className="text-xs font-extrabold text-white leading-tight line-clamp-1 drop-shadow">
                        {post.title}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-1 pt-0.5 pointer-events-auto">
                      <div className="flex items-center gap-2.5 text-[10px] font-bold text-white/95 tabular-nums">
                        <button
                          type="button"
                          onClick={() => onToggleLike(post.id)}
                          className="inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              post.likedByMe
                                ? 'text-[#FF4D94] fill-[#FF4D94]'
                                : 'text-[#FF4D94] fill-[#FF4D94]/80'
                            }`}
                          />
                          <span>{formatCompactCount(post.likesCount || 0)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenComments(post.id)}
                          className="inline-flex items-center gap-1 text-purple-100/90 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{formatCompactCount(post.commentsCount || 0)}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        aria-label={post.likedByMe ? 'Unlike post' : 'Like post'}
                        className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-90 cursor-pointer ${
                          post.likedByMe
                            ? 'bg-gradient-to-tr from-[#EC008C] to-[#FF6B8A] text-white'
                            : 'bg-white/95 text-[#EC008C]'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            post.likedByMe ? 'fill-white text-white' : 'fill-[#EC008C]'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= PEOPLE TO FOLLOW STRIP ================= */}
        <div className="rounded-3xl p-3.5 bg-gradient-to-br from-[#2B1258]/80 to-[#180A36]/85 backdrop-blur-xl border border-white/15 shadow-[0_10px_30px_rgba(9,2,26,0.45)] space-y-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-1.5">
              <span>People to follow</span>
              <Heart className="w-3.5 h-3.5 text-[#F472B6] fill-[#F472B6]" />
            </h2>
            <button
              type="button"
              onClick={() => setShowAllCreators((v) => !v)}
              className="text-[11px] font-bold text-purple-100/85 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span>{showAllCreators ? 'Show less' : 'See all'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {peopleToFollow.length === 0 ? (
            <div className="py-4 text-center text-xs text-purple-200/70 flex items-center justify-center gap-1.5">
              <Users className="w-4 h-4 text-[#EC4899]" />
              <span>More creators will appear here as they join.</span>
            </div>
          ) : showAllCreators ? (
            <div className="space-y-2">
              {peopleToFollow.map((c, idx) => {
                const following = isFollowingId(c.id);
                return (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-2xl bg-black/25 border border-white/10 flex items-center gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenCreatorProfile(c.id)}
                      className={`p-[2px] rounded-full bg-gradient-to-tr ${
                        RING_GRADIENTS[idx % RING_GRADIENTS.length]
                      } shrink-0 cursor-pointer`}
                    >
                      <div className="p-[1.5px] rounded-full bg-[#160830]">
                        <AvatarCircle
                          src={c.avatarUrl}
                          name={c.stageName || c.fullName}
                          size={42}
                        />
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCreatorProfile(c.id)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-xs font-extrabold text-white truncate flex items-center gap-1">
                        <span className="truncate">{c.stageName || c.fullName}</span>
                        {verifiedCreatorIds.includes(c.id) && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                        )}
                      </p>
                      <p className="text-[10px] text-purple-200/75 truncate">
                        {c.category} · {formatCompactCount(c.followersCount || 0)} followers
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(c.id)}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer ${
                        following
                          ? 'bg-white/15 border border-white/20 text-white'
                          : 'bg-gradient-to-r from-[#FF4D94] to-[#FFB36B] text-white'
                      }`}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-start gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {peopleToFollow.map((c, idx) => {
                const following = isFollowingId(c.id);
                return (
                  <div
                    key={c.id}
                    className="flex flex-col items-center w-[68px] shrink-0 text-center"
                  >
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => onOpenCreatorProfile(c.id)}
                        className={`p-[2.5px] rounded-full bg-gradient-to-tr ${
                          RING_GRADIENTS[idx % RING_GRADIENTS.length]
                        } block cursor-pointer`}
                      >
                        <div className="p-[2px] rounded-full bg-[#190A36]">
                          <AvatarCircle
                            src={c.avatarUrl}
                            name={c.stageName || c.fullName}
                            size={50}
                          />
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFollow(c.id)}
                        aria-label={following ? 'Unfollow creator' : 'Follow creator'}
                        className={`w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#190A36] absolute bottom-0 right-0 cursor-pointer shadow ${
                          following
                            ? 'bg-emerald-500 text-white'
                            : 'bg-gradient-to-tr from-[#EC4899] to-[#F472B6] text-white'
                        }`}
                      >
                        {following ? (
                          <Check className="w-2.5 h-2.5" />
                        ) : (
                          <Plus className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCreatorProfile(c.id)}
                      className="mt-1.5 w-full text-[10px] font-bold text-white truncate cursor-pointer"
                    >
                      {c.stageName || c.fullName}
                    </button>
                    <p className="text-[9px] text-purple-200/75 truncate w-full tabular-nums">
                      {formatCompactCount(c.followersCount || 0)} followers
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ================= CREATE SOMETHING AMAZING CTA BANNER ================= */}
        <button
          type="button"
          onClick={onOpenCreatePost}
          className="w-full rounded-full px-5 py-3.5 bg-gradient-to-r from-[#D946EF] via-[#EC4899] to-[#FB923C] shadow-[0_10px_30px_rgba(236,72,153,0.45)] flex items-center justify-between gap-3 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Sparkles className="w-5 h-5 text-[#FDE047] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white leading-tight truncate">
                Create something amazing
              </p>
              <p className="text-[11px] text-white/90 truncate">
                Share your creativity with the world
              </p>
            </div>
          </div>
          <span className="w-9 h-9 rounded-full bg-white text-[#EC008C] flex items-center justify-center shrink-0 shadow-md">
            <ArrowRight className="w-4.5 h-4.5" />
          </span>
        </button>
      </div>
    </div>
  );
}
