import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Heart,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  MonitorSmartphone,
  Radio,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserCog,
} from 'lucide-react';
import { TalentEmblem } from './TalentBrandMark';

interface SettingsProps {
  displayName: string;
  handle: string;
  avatarUrl?: string;
  isSignedIn: boolean;
  onBack: () => void;
  onOpenSecurity: () => void;
  onOpenNotifications: () => void;
  onOpenHelp: () => void;
  onOpenProfileEdit: () => void;
  onSignOut: () => void;
  onRequireSignIn: () => void;
}

export function TalentSettingsView({
  displayName,
  handle,
  avatarUrl,
  isSignedIn,
  onBack,
  onOpenSecurity,
  onOpenNotifications,
  onOpenHelp,
  onOpenProfileEdit,
  onSignOut,
  onRequireSignIn,
}: SettingsProps) {
  const accountRows = [
    { label: 'Account Management', icon: UserCog, onClick: onOpenProfileEdit },
    { label: 'Privacy', icon: Lock, onClick: onOpenSecurity },
    { label: 'Security', icon: Shield, onClick: onOpenSecurity },
    { label: 'Notifications', icon: Bell, onClick: onOpenNotifications },
    { label: 'Content Preferences', icon: SlidersHorizontal, onClick: onBack },
    { label: 'Screen Time', icon: Clock, onClick: onOpenNotifications },
  ];

  const supportRows = [
    { label: 'Help Centre', icon: HelpCircle, onClick: onOpenHelp },
    { label: 'About Talent Unbound', icon: Info, onClick: onBack },
    { label: 'Report a Problem', icon: Flag, onClick: onOpenHelp },
  ];

  return (
    <div className="min-h-full bg-[#06020A] text-white pb-24">
      <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-bold">Settings &amp; Privacy</h2>
        <div className="w-8" />
      </div>

      <div className="p-4 space-y-5">
        <button
          type="button"
          onClick={isSignedIn ? onOpenProfileEdit : onRequireSignIn}
          className="w-full p-3.5 rounded-2xl bg-[#150C21] border border-white/10 flex items-center gap-3 text-left hover:border-[#7C3AED]/60 cursor-pointer"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-12 h-12 rounded-full object-cover ring-2 ring-[#EC008C]/70"
            />
          ) : (
            <TalentEmblem size={48} />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate">{displayName}</p>
            <p className="text-xs text-purple-200/70 truncate">@{handle}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-purple-200/60" />
        </button>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-purple-200/60 px-1">Account</p>
          <div className="rounded-2xl bg-[#150C21] border border-white/10 divide-y divide-white/8 overflow-hidden">
            {accountRows.map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/5 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-sm font-medium">
                    <Icon className="w-4 h-4 text-purple-200" />
                    <span>{row.label}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-purple-200/50" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-purple-200/60 px-1">Support &amp; About</p>
          <div className="rounded-2xl bg-[#150C21] border border-white/10 divide-y divide-white/8 overflow-hidden">
            {supportRows.map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/5 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-3 text-sm font-medium">
                    <Icon className="w-4 h-4 text-purple-200" />
                    <span>{row.label}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-purple-200/50" />
                </button>
              );
            })}
          </div>
        </div>

        {isSignedIn ? (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#C8185E] to-[#E11D74] hover:brightness-110 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequireSignIn}
            className="w-full py-3.5 rounded-xl bg-[#EC008C] hover:brightness-110 text-white text-sm font-bold cursor-pointer"
          >
            Sign In / Create Account
          </button>
        )}
      </div>
    </div>
  );
}

interface SecurityProps {
  lastSignIn?: string;
  authProvider?: string;
  onBack: () => void;
  onChangePassword: () => Promise<void>;
}

export function TalentSecurityView({
  lastSignIn,
  authProvider = 'email',
  onBack,
  onChangePassword,
}: SecurityProps) {
  const [changing, setChanging] = useState(false);
  const checkedText = lastSignIn
    ? new Date(lastSignIn).toLocaleString()
    : 'Today';

  return (
    <div className="min-h-full bg-[#06020A] text-white pb-24">
      <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-bold">Security</h2>
        <div className="w-8" />
      </div>

      <div className="p-4 space-y-4">
        <div className="rounded-2xl bg-[#150C21] border border-white/10 divide-y divide-white/8 overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between">
            <span className="text-sm font-medium">Password</span>
            <button
              type="button"
              disabled={changing}
              onClick={async () => {
                setChanging(true);
                await onChangePassword();
                setChanging(false);
              }}
              className="text-xs font-semibold text-purple-200 hover:text-white cursor-pointer disabled:opacity-50"
            >
              {changing ? 'Sending...' : 'Change'}
            </button>
          </div>
          <div className="px-4 py-3.5 flex items-center justify-between">
            <span className="flex items-center gap-3 text-sm font-medium">
              <KeyRound className="w-4 h-4 text-purple-300" />
              <span>Two-Step Verification</span>
            </span>
            <span className="text-xs text-purple-200/60">Coming soon</span>
          </div>
          <div className="px-4 py-3.5 flex items-center justify-between">
            <span className="flex items-center gap-3 text-sm font-medium">
              <Shield className="w-4 h-4 text-purple-300" />
              <span>Login Activity</span>
            </span>
            <span className="text-[11px] text-purple-200/60 capitalize">{authProvider}</span>
          </div>
          <div className="px-4 py-3.5 flex items-center justify-between">
            <span className="flex items-center gap-3 text-sm font-medium">
              <MonitorSmartphone className="w-4 h-4 text-purple-300" />
              <span>Device Management</span>
            </span>
            <span className="text-[11px] text-emerald-400 font-semibold">This device</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#150C21] border border-white/10 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Security Checkup</p>
            <p className="text-xs text-purple-200/70">Keep your account safe</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#3B1868] to-[#5B21B6] border border-[#A855F7]/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Your account is secure</p>
              <p className="text-[11px] text-purple-100/80">Last checked: {checkedText}</p>
            </div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
        </div>
      </div>
    </div>
  );
}

interface NotificationsProps {
  onBack: () => void;
  onSelectCategory: (cat: string) => void;
}

const NOTIF_ROWS = [
  { id: 'likes', label: 'Likes', icon: Heart, bg: 'from-rose-500 to-[#EC008C]' },
  { id: 'comments', label: 'Comments', icon: MessageCircle, bg: 'from-[#EC008C] to-fuchsia-500' },
  { id: 'followers', label: 'New Followers', icon: UserCheck, bg: 'from-[#7C3AED] to-[#A855F7]' },
  { id: 'messages', label: 'Messages', icon: MessageCircle, bg: 'from-indigo-500 to-[#7C3AED]' },
  { id: 'live', label: 'LIVE', icon: Radio, bg: 'from-pink-600 to-rose-500' },
  { id: 'system', label: 'System Updates', icon: Bell, bg: 'from-blue-500 to-indigo-600' },
  { id: 'promotions', label: 'Promotions', icon: Megaphone, bg: 'from-purple-500 to-fuchsia-600' },
];

export function TalentNotificationsView({ onBack, onSelectCategory }: NotificationsProps) {
  const [pushOn, setPushOn] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('tu_push_enabled') !== 'false';
    } catch {
      return true;
    }
  });

  const togglePush = () => {
    const next = !pushOn;
    setPushOn(next);
    try {
      window.localStorage.setItem('tu_push_enabled', String(next));
    } catch {
      // ignore storage errors
    }
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void Notification.requestPermission().catch(() => null);
    }
  };

  return (
    <div className="min-h-full bg-[#06020A] text-white pb-24">
      <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-bold">Notifications</h2>
        <div className="w-8" />
      </div>

      <div className="p-4 space-y-4">
        <div className="p-4 rounded-2xl bg-[#150C21] border border-white/10 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-white">Push Notifications</p>
            <p className="text-xs text-purple-200/70">
              Get notified about activity, messages and more
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pushOn}
            onClick={togglePush}
            className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
              pushOn ? 'bg-[#EC008C]' : 'bg-white/20'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                pushOn ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="rounded-2xl bg-[#150C21] border border-white/10 divide-y divide-white/8 overflow-hidden">
          {NOTIF_ROWS.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => onSelectCategory(row.id)}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/5 text-left cursor-pointer"
              >
                <span className="flex items-center gap-3 text-sm font-medium">
                  <span
                    className={`w-8 h-8 rounded-lg bg-gradient-to-br ${row.bg} flex items-center justify-center`}
                  >
                    <Icon className="w-4 h-4 text-white" />
                  </span>
                  <span>{row.label}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-purple-200/50" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
