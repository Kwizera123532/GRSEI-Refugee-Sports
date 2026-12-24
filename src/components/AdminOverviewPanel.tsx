import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Eye,
  Handshake,
  Heart,
  Home,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Users,
} from 'lucide-react';
import {
  fetchAdminChatThreads,
  fetchTalentSocialState,
} from '../lib/talentSupabase';

interface AdminOverviewPanelProps {
  accessToken: string;
  homeUpdatesCount: number;
  partnersCount: number;
  creatorsCount: number;
  postsCount: number;
  unreadInboxCount: number;
  subscribersCount: number;
  onNavigate: (
    tab:
      | 'home_updates'
      | 'partners'
      | 'talent'
      | 'ecosystem'
      | 'chat'
      | 'submissions'
      | 'newsletter'
      | 'media'
      | 'content'
  ) => void;
}

export function AdminOverviewPanel({
  accessToken,
  homeUpdatesCount,
  partnersCount,
  creatorsCount,
  postsCount,
  unreadInboxCount,
  subscribersCount,
  onNavigate,
}: AdminOverviewPanelProps) {
  const [liveStats, setLiveStats] = useState({
    views: 0,
    likes: 0,
    comments: 0,
    teamThreads: 0,
    unreadTeam: 0,
    peerThreads: 0,
    flaggedMessages: 0,
  });

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchTalentSocialState(accessToken),
      fetchAdminChatThreads(accessToken),
    ]).then(([social, chats]) => {
      if (!active) return;
      let views = 0;
      let likes = 0;
      let comments = 0;
      for (const s of Object.values(social.postStats)) {
        views += s.viewsCount || 0;
        likes += s.likesCount || 0;
        comments += s.commentsCount || 0;
      }
      const unreadTeam = chats.teamThreads.reduce(
        (acc, t) => acc + (t.unreadCount || 0),
        0
      );
      const flaggedMessages = chats.peerThreads.reduce(
        (acc, t) => acc + (t.flaggedCount || 0),
        0
      );
      setLiveStats({
        views,
        likes,
        comments,
        teamThreads: chats.teamThreads.length,
        unreadTeam,
        peerThreads: chats.peerThreads.length,
        flaggedMessages,
      });
    });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const cards = [
    {
      label: 'Talent Creators',
      value: creatorsCount,
      icon: Users,
      tone: 'bg-[#0A2240]/5 text-[#0A2240]',
      target: 'talent' as const,
    },
    {
      label: 'Creator Posts',
      value: postsCount,
      icon: Award,
      tone: 'bg-emerald-50 text-[#15803D]',
      target: 'talent' as const,
    },
    {
      label: 'Total Post Views',
      value: liveStats.views,
      icon: Eye,
      tone: 'bg-sky-50 text-[#0072CE]',
      target: 'talent' as const,
    },
    {
      label: 'Total Likes',
      value: liveStats.likes,
      icon: Heart,
      tone: 'bg-rose-50 text-rose-600',
      target: 'talent' as const,
    },
    {
      label: 'Post Comments',
      value: liveStats.comments,
      icon: MessageCircle,
      tone: 'bg-indigo-50 text-indigo-700',
      target: 'talent' as const,
    },
    {
      label: 'Home Updates',
      value: homeUpdatesCount,
      icon: Home,
      tone: 'bg-amber-50 text-amber-700',
      target: 'home_updates' as const,
    },
    {
      label: 'Partners',
      value: partnersCount,
      icon: Handshake,
      tone: 'bg-emerald-50 text-emerald-700',
      target: 'partners' as const,
    },
    {
      label: 'Unread Inbox',
      value: unreadInboxCount,
      icon: Inbox,
      tone: 'bg-slate-100 text-slate-800',
      target: 'submissions' as const,
    },
    {
      label: 'Newsletter Active',
      value: subscribersCount,
      icon: Mail,
      tone: 'bg-blue-50 text-blue-700',
      target: 'newsletter' as const,
    },
    {
      label: 'Support Chats',
      value: liveStats.teamThreads,
      sub: liveStats.unreadTeam > 0 ? `${liveStats.unreadTeam} unread` : undefined,
      icon: MessageSquare,
      tone: 'bg-teal-50 text-teal-700',
      target: 'chat' as const,
    },
    {
      label: 'Member Chats',
      value: liveStats.peerThreads,
      sub:
        liveStats.flaggedMessages > 0
          ? `${liveStats.flaggedMessages} flagged`
          : undefined,
      icon: AlertTriangle,
      tone:
        liveStats.flaggedMessages > 0
          ? 'bg-amber-50 text-amber-700'
          : 'bg-slate-100 text-slate-700',
      target: 'chat' as const,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0072CE]">
          Control Center
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2240] mt-1">
          Dashboard Overview
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Live snapshot of your website content, Talent Unbound community activity, and private chat monitoring.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className="bg-white border border-slate-200 hover:border-[#0A2240]/30 rounded-2xl p-5 text-left transition-all shadow-xs hover:shadow-sm cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.tone}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#0A2240] transition-colors" />
              </div>
              <p className="mt-4 text-2xl font-bold text-[#0A2240] tabular-nums">
                {card.value.toLocaleString()}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-0.5">
                {card.label}
              </p>
              {card.sub && (
                <p className="text-[11px] font-semibold text-amber-700 mt-1">
                  {card.sub}
                </p>
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#0A2240]">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              { label: 'Post Home Update', tab: 'home_updates' as const },
              { label: 'Manage Partners', tab: 'partners' as const },
              { label: 'Review Chats & Spam', tab: 'chat' as const },
              { label: 'Manage Creators', tab: 'talent' as const },
            ]
          ).map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => onNavigate(a.tab)}
              className="px-4 py-3 text-sm font-semibold text-[#0A2240] bg-slate-50 hover:bg-[#0A2240] hover:text-white border border-slate-200 rounded-xl transition-colors text-left flex items-center justify-between cursor-pointer"
            >
              <span>{a.label}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
