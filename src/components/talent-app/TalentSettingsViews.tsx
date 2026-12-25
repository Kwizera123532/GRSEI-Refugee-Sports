import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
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
  onOpenInstall: () => void;
  onSignOut: () => void;
  onRequireSignIn: () => void;
  emailVerified?: boolean;
  onSendEmailCode?: () => Promise<{ ok: boolean; message?: string; error?: string }>;
  onConfirmEmailCode?: (code: string) => Promise<{ ok: boolean; error?: string }>;
}

type SettingsSubPage = 'root' | 'privacy' | 'preferences' | 'screentime' | 'about' | 'verify_email' | 'support';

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
  onOpenInstall,
  onSignOut,
  onRequireSignIn,
  emailVerified,
  onSendEmailCode,
  onConfirmEmailCode,
}: SettingsProps) {
  const [sub, setSub] = useState<SettingsSubPage>('root');
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // TikTok-style local preferences
  const [privateAccount, setPrivateAccount] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('tu_private_account') === 'true';
    } catch {
      return false;
    }
  });
  const [whoMessage, setWhoMessage] = useState<'everyone' | 'followers' | 'no-one'>(() => {
    try {
      return (
        (window.localStorage.getItem('tu_who_message') as
          | 'everyone'
          | 'followers'
          | 'no-one') || 'everyone'
      );
    } catch {
      return 'everyone';
    }
  });
  const [whoComment, setWhoComment] = useState<'everyone' | 'followers' | 'no-one'>(() => {
    try {
      return (
        (window.localStorage.getItem('tu_who_comment') as
          | 'everyone'
          | 'followers'
          | 'no-one') || 'everyone'
      );
    } catch {
      return 'everyone';
    }
  });
  const [screenTimeOn, setScreenTimeOn] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('tu_screentime_on') === 'true';
    } catch {
      return false;
    }
  });
  const [screenTimeMins, setScreenTimeMins] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem('tu_screentime_mins')) || 60;
    } catch {
      return 60;
    }
  });
  const [prefResetDone, setPrefResetDone] = useState(false);

  const togglePref = (key: string, next: boolean | string | number) => {
    try {
      window.localStorage.setItem(key, String(next));
    } catch {
      // ignore
    }
  };

  /* Sub-page: Privacy */
  if (sub === 'privacy') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSub('root')}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold">Privacy</h2>
          <div className="w-8" />
        </div>
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[#150C21] border border-white/10 divide-y divide-white/8 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Private Account</p>
                <p className="text-[11px] text-purple-200/65">
                  Only approved followers see your videos
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={privateAccount}
                onClick={() => {
                  const next = !privateAccount;
                  setPrivateAccount(next);
                  togglePref('tu_private_account', next);
                }}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  privateAccount ? 'bg-[#EC008C]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    privateAccount ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Direct Messages</span>
              <select
                value={whoMessage}
                onChange={(e) => {
                  const val = e.target.value as 'everyone' | 'followers' | 'no-one';
                  setWhoMessage(val);
                  togglePref('tu_who_message', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers</option>
                <option value="no-one">No one</option>
              </select>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Comments</span>
              <select
                value={whoComment}
                onChange={(e) => {
                  const val = e.target.value as 'everyone' | 'followers' | 'no-one';
                  setWhoComment(val);
                  togglePref('tu_who_comment', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers</option>
                <option value="no-one">No one</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Sub-page: Content Preferences */
  if (sub === 'preferences') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSub('root')}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold">Content Preferences</h2>
          <div className="w-8" />
        </div>
        <div className="p-4 space-y-4">
          <div className="p-4 rounded-2xl bg-[#150C21] border border-white/10 space-y-3">
            <p className="text-sm font-bold">Refresh Your For You Feed</p>
            <p className="text-xs text-purple-200/70">
              Start fresh with trending creators and new Shorts across Talent Unbound.
            </p>
            <button
              type="button"
              onClick={() => {
                setPrefResetDone(true);
                window.setTimeout(() => setPrefResetDone(false), 2600);
              }}
              className="w-full py-2.5 rounded-xl bg-[#EC008C] text-xs font-bold cursor-pointer"
            >
              {prefResetDone ? 'For You Feed Refreshed!' : 'Refresh Feed'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* Sub-page: Screen Time */
  if (sub === 'screentime') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSub('root')}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold">Screen Time</h2>
          <div className="w-8" />
        </div>
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[#150C21] border border-white/10 divide-y divide-white/8 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Daily Break Reminder</p>
                <p className="text-[11px] text-purple-200/65">
                  Remind me when I reach my limit
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={screenTimeOn}
                onClick={() => {
                  const next = !screenTimeOn;
                  setScreenTimeOn(next);
                  togglePref('tu_screentime_on', next);
                }}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  screenTimeOn ? 'bg-[#EC008C]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    screenTimeOn ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="text-sm font-medium">Daily Limit</span>
              <select
                value={screenTimeMins}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setScreenTimeMins(val);
                  togglePref('tu_screentime_mins', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value={40}>40 min</option>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
                <option value={120}>120 min</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Sub-page: About Talent Unbound */
  if (sub === 'about') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSub('root')}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold">About Talent Unbound</h2>
          <div className="w-8" />
        </div>
        <div className="p-5 text-center space-y-4">
          <TalentEmblem size={76} className="mx-auto" />
          <div>
            <h3 className="text-xl font-extrabold">
              Talent <span className="text-[#EC008C]">Unbound</span>
            </h3>
            <p className="text-xs text-purple-200/70 mt-1">
              Official Creator App · Youth Empowerment &amp; Creative Arts
            </p>
          </div>
          <p className="text-xs text-purple-100/80 leading-relaxed max-w-xs mx-auto">
            A global stage for short videos, music sounds, comedy, dance, LIVE streams, and creator growth powered by GRSEI.
          </p>
          <div className="pt-2 space-y-2 max-w-xs mx-auto">
            <button
              type="button"
              onClick={onOpenInstall}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Install App on Home Screen
            </button>
            <Link
              to="/"
              className="w-full py-2.5 rounded-xl bg-white/8 border border-white/15 text-xs font-semibold text-purple-100 hover:text-white flex items-center justify-center gap-1.5"
            >
              <span>Visit GRSEI Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* Sub-page: Email Verification Code */
  if (sub === 'verify_email') {
    return (
      <div className="min-h-full bg-[#0D0414] text-white pb-24">
        <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#12051B]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSub('root')}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold">Verify Email Code</h2>
          <div className="w-8" />
        </div>
        <div className="p-4 space-y-4">
          <div className="p-5 rounded-3xl bg-white/[0.06] border border-white/12 space-y-4 text-center">
            <TalentEmblem size={60} className="mx-auto" />
            <div>
              <h3 className="text-base font-extrabold text-white">
                {emailVerified ? 'Email Verified ✓' : 'Confirm Your Email'}
              </h3>
              <p className="text-xs text-purple-200/75 mt-1">
                {emailVerified
                  ? 'Your Talent Unbound account email is verified.'
                  : 'We send a 6-digit code from TALENT UNBOUND (noreply@talentunbound.com / noreply@grseirefugeesports.org).'}
              </p>
            </div>
            {!emailVerified && isSignedIn && (
              <>
                <button
                  type="button"
                  disabled={verifyBusy || !onSendEmailCode}
                  onClick={async () => {
                    if (!onSendEmailCode) return;
                    setVerifyBusy(true);
                    setVerifyFeedback(null);
                    const res = await onSendEmailCode();
                    setVerifyBusy(false);
                    setVerifyFeedback({
                      type: res.ok ? 'ok' : 'err',
                      text: res.ok ? res.message || 'Code sent to your email!' : res.error || 'Could not send code.',
                    });
                  }}
                  className="w-full py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {verifyBusy ? 'Sending...' : 'Send 6-Digit Code to My Email'}
                </button>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={verifyCodeInput}
                    onChange={(e) => setVerifyCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="flex-1 px-4 py-2.5 rounded-full bg-black/45 border border-white/15 text-center tracking-[0.3em] font-bold text-sm text-white focus:outline-none focus:border-[#EC008C]"
                  />
                  <button
                    type="button"
                    disabled={verifyBusy || verifyCodeInput.length !== 6 || !onConfirmEmailCode}
                    onClick={async () => {
                      if (!onConfirmEmailCode) return;
                      setVerifyBusy(true);
                      setVerifyFeedback(null);
                      const res = await onConfirmEmailCode(verifyCodeInput);
                      setVerifyBusy(false);
                      setVerifyFeedback({
                        type: res.ok ? 'ok' : 'err',
                        text: res.ok ? 'Email verified successfully!' : res.error || 'Invalid code.',
                      });
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#EC008C] text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    Verify
                  </button>
                </div>
              </>
            )}
            {verifyFeedback && (
              <p
                className={`text-xs font-semibold ${
                  verifyFeedback.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {verifyFeedback.text}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* Sub-page: Live Support & Contact Team */
  if (sub === 'support') {
    return (
      <div className="min-h-full bg-[#0D0414] text-white pb-24">
        <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#12051B]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSub('root')}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold">Support &amp; Live Chat</h2>
          <div className="w-8" />
        </div>
        <div className="p-4 space-y-4">
          <div className="p-5 rounded-3xl bg-gradient-to-br from-[#3B1063]/80 via-[#1C0B30] to-[#0E0718] border border-[#EC008C]/35 space-y-3">
            <div className="flex items-center gap-3">
              <TalentEmblem size={44} />
              <div>
                <p className="text-sm font-extrabold text-white">GRSEI Support Team</p>
                <p className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Online · Replies in App &amp; Email
                </p>
              </div>
            </div>
            <p className="text-xs text-purple-100/80 leading-relaxed">
              Need help with your account, verification, Sponsored Ads, or collaboration? Start a live chat right here and our team will also receive an immediate alert in our GRSEI inbox.
            </p>
            <button
              type="button"
              onClick={onOpenHelp}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-extrabold cursor-pointer shadow-[0_6px_22px_rgba(236,0,140,0.45)]"
            >
              Open Live Chat With GRSEI Team
            </button>
          </div>
          <div className="rounded-3xl bg-white/[0.05] border border-white/10 divide-y divide-white/10 overflow-hidden text-xs">
            <a
              href="mailto:contact@grseirefugeesports.org"
              className="px-4 py-3.5 flex items-center justify-between hover:bg-white/5"
            >
              <span className="text-purple-200/80">Official Email</span>
              <span className="font-semibold text-white">contact@grseirefugeesports.org</span>
            </a>
            <a
              href="mailto:info@grseirefugeesports.org"
              className="px-4 py-3.5 flex items-center justify-between hover:bg-white/5"
            >
              <span className="text-purple-200/80">Team &amp; Ads Email</span>
              <span className="font-semibold text-white">info@grseirefugeesports.org</span>
            </a>
            <a
              href="https://wa.me/25761825838"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3.5 flex items-center justify-between hover:bg-white/5"
            >
              <span className="text-purple-200/80">WhatsApp Support</span>
              <span className="font-semibold text-emerald-300">+257 61 82 58 38</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  /* Root Settings & Privacy (sleek purple-glass layout) */
  const accountRows = [
    { label: 'Account Management', icon: UserCog, onClick: onOpenProfileEdit },
    {
      label: emailVerified ? 'Email Verified ✓' : 'Verify Email Code',
      icon: CheckCircle2,
      onClick: () => setSub('verify_email'),
    },
    { label: 'Privacy', icon: Lock, onClick: () => setSub('privacy') },
    { label: 'Security', icon: Shield, onClick: onOpenSecurity },
    { label: 'Notifications', icon: Bell, onClick: onOpenNotifications },
    { label: 'Content Preferences', icon: SlidersHorizontal, onClick: () => setSub('preferences') },
    { label: 'Screen Time', icon: Clock, onClick: () => setSub('screentime') },
    { label: 'Install Official App', icon: Download, onClick: onOpenInstall },
  ];

  const supportRows = [
    { label: 'Live Chat & Team Support', icon: MessageCircle, onClick: () => setSub('support') },
    { label: 'Help Centre', icon: HelpCircle, onClick: onOpenHelp },
    { label: 'About Talent Unbound', icon: Info, onClick: () => setSub('about') },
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
                    <Icon
                      className={`w-4 h-4 ${
                        row.label === 'Install Official App'
                          ? 'text-[#EC008C]'
                          : 'text-purple-200'
                      }`}
                    />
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
  const checkedText = lastSignIn ? new Date(lastSignIn).toLocaleString() : 'Today';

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
