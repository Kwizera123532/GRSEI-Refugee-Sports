import React from 'react';
import {
  Activity,
  Award,
  Bookmark,
  ChevronRight,
  Clock,
  Coins,
  Download,
  Flag,
  Gift,
  GraduationCap,
  Heart,
  HelpCircle,
  History,
  Info,
  LogOut,
  Megaphone,
  QrCode,
  Radio,
  Receipt,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  UserCog,
  Wallet,
  X,
} from 'lucide-react';
import { TalentEmblem } from './TalentBrandMark';

export type ProfileMenuAction =
  | 'wallet'
  | 'gifts'
  | 'earnings'
  | 'transactions'
  | 'withdrawals'
  | 'activity'
  | 'watch_history'
  | 'offline_videos'
  | 'saved_videos'
  | 'favorites'
  | 'qr_code'
  | 'share_profile'
  | 'studio'
  | 'academy'
  | 'live_centre'
  | 'promote'
  | 'account_check'
  | 'creator_benefits'
  | 'edit_profile'
  | 'settings'
  | 'help'
  | 'about'
  | 'logout';

interface TalentProfileMenuDrawerProps {
  open: boolean;
  displayName: string;
  handle: string;
  avatarUrl?: string;
  onClose: () => void;
  onSelect: (action: ProfileMenuAction) => void;
}

interface MenuItemDef {
  id: ProfileMenuAction;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: string;
  danger?: boolean;
}

const SECTIONS: Array<{ title: string; items: MenuItemDef[] }> = [
  {
    title: 'Assets',
    items: [
      { id: 'wallet', label: 'My Balance', icon: Wallet, accent: 'text-[#EC008C]' },
      { id: 'gifts', label: 'Gifts and Diamonds', icon: Gift, accent: 'text-amber-300' },
      { id: 'earnings', label: 'Earnings', icon: Coins, accent: 'text-emerald-400' },
      { id: 'transactions', label: 'Transaction History', icon: Receipt, accent: 'text-purple-300' },
      { id: 'withdrawals', label: 'Withdrawals', icon: Flag, accent: 'text-fuchsia-300' },
    ],
  },
  {
    title: 'Personal Tools',
    items: [
      { id: 'activity', label: 'Activity Centre', icon: Activity, accent: 'text-purple-300' },
      { id: 'watch_history', label: 'Watch History', icon: History, accent: 'text-purple-300' },
      { id: 'offline_videos', label: 'Offline Videos', icon: Download, accent: 'text-purple-300' },
      { id: 'saved_videos', label: 'Saved Videos', icon: Bookmark, accent: 'text-[#EC008C]' },
      { id: 'favorites', label: 'Favorites', icon: Heart, accent: 'text-rose-400' },
      { id: 'qr_code', label: 'Your QR Code', icon: QrCode, accent: 'text-white' },
      { id: 'share_profile', label: 'Share Profile', icon: Share2, accent: 'text-purple-300' },
    ],
  },
  {
    title: 'Creation & Business Tools',
    items: [
      { id: 'studio', label: 'Talent Unbound Creator Studio', icon: Sparkles, accent: 'text-[#EC008C]' },
      { id: 'academy', label: 'Creator Academy', icon: GraduationCap, accent: 'text-purple-300' },
      { id: 'live_centre', label: 'LIVE Centre', icon: Radio, accent: 'text-rose-400' },
      { id: 'promote', label: 'Promote Your Content', icon: Megaphone, accent: 'text-[#EC008C]' },
      { id: 'account_check', label: 'Account Check', icon: ShieldCheck, accent: 'text-emerald-400' },
      { id: 'creator_benefits', label: 'Creator Benefits', icon: Award, accent: 'text-amber-300' },
    ],
  },
  {
    title: 'Account',
    items: [
      { id: 'edit_profile', label: 'Edit Profile', icon: UserCog, accent: 'text-purple-300' },
      { id: 'settings', label: 'Settings and Privacy', icon: Settings, accent: 'text-white' },
      { id: 'help', label: 'Help Centre', icon: HelpCircle, accent: 'text-purple-300' },
      { id: 'about', label: 'About Talent Unbound', icon: Info, accent: 'text-purple-300' },
      { id: 'logout', label: 'Log Out', icon: LogOut, danger: true },
    ],
  },
];

export function TalentProfileMenuDrawer({
  open,
  displayName,
  handle,
  avatarUrl,
  onClose,
  onSelect,
}: TalentProfileMenuDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[320px] h-full bg-[#090312] border-l border-[#7C3AED]/35 text-white flex flex-col shadow-[0_0_40px_rgba(124,58,237,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2 bg-gradient-to-r from-[#1A082D] to-[#0E051A]">
          <div className="flex items-center gap-2.5 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-[#EC008C]"
              />
            ) : (
              <TalentEmblem size={40} />
            )}
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">{displayName}</p>
              <p className="text-[11px] text-purple-200/65 truncate">@{handle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer hover:bg-white/20"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 pb-8">
          {SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              <p className="px-2.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-300/65">
                {section.title}
              </p>
              <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_18px_rgba(124,58,237,0.08)] divide-y divide-white/8 overflow-hidden">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelect(item.id);
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold hover:bg-white/8 transition-colors cursor-pointer ${
                        item.danger ? 'text-rose-400' : 'text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${item.danger ? 'text-rose-400' : item.accent || 'text-purple-300'}`} />
                        <span>{item.label}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-purple-200/40" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <p className="px-2 text-[10px] text-center text-purple-200/45 flex items-center justify-center gap-1">
            <Clock className="w-3 h-3" />
            Talent Unbound · Worldwide Creator Platform
          </p>
        </div>
      </div>
    </div>
  );
}
