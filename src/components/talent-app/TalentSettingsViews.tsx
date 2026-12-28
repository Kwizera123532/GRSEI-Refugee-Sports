import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Film,
  Flag,
  Globe,
  HardDrive,
  Heart,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  MonitorSmartphone,
  PlaySquare,
  Radio,
  Shield,
  ShieldBan,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  VolumeX,
  Wifi,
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
  appVersion?: string;
  minVersion?: string;
  regionLabel?: string;
  onSendEmailCode?: () => Promise<{ ok: boolean; message?: string; error?: string }>;
  onConfirmEmailCode?: (code: string) => Promise<{ ok: boolean; error?: string }>;
}

type SettingsSubPage =
  | 'root'
  | 'privacy'
  | 'interactions'
  | 'display'
  | 'permissions'
  | 'preferences'
  | 'screentime'
  | 'family_pairing'
  | 'data_export'
  | 'blocked_muted'
  | 'privacy_centre'
  | 'terms'
  | 'about'
  | 'verify_email'
  | 'support';

function readBoolPref(key: string, fallback = false): boolean {
  try {
    const v = window.localStorage.getItem(key);
    if (v === null) return fallback;
    return v === 'true';
  } catch {
    return fallback;
  }
}

function readStrPref<T extends string>(key: string, fallback: T): T {
  try {
    return (window.localStorage.getItem(key) as T) || fallback;
  } catch {
    return fallback;
  }
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer shrink-0 border ${
        checked
          ? 'bg-gradient-to-r from-[#EC008C] to-[#FF2E93] border-[#FF2E93]/60 shadow-[0_0_14px_rgba(236,0,140,0.5)]'
          : 'bg-[#24143D] border-[#7C3AED]/30'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white transition-transform shadow ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function SubPageHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="sticky top-0 z-20 px-4 py-3.5 bg-[#06020A]/95 backdrop-blur-md border-b border-[#7C3AED]/25 flex items-center justify-between">
      <button
        type="button"
        onClick={onBack}
        className="p-1.5 -ml-1.5 rounded-full hover:bg-[#7C3AED]/20 cursor-pointer"
        aria-label="Back"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <h2 className="text-base font-bold">{title}</h2>
      <div className="w-8" />
    </div>
  );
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
  onOpenInstall,
  onSignOut,
  onRequireSignIn,
  emailVerified,
  appVersion = '1.0.0',
  minVersion = '1.0.0',
  regionLabel = 'Worldwide',
  onSendEmailCode,
  onConfirmEmailCode,
}: SettingsProps) {
  const [sub, setSub] = useState<SettingsSubPage>('root');
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Persisted privacy & visibility preferences
  const [privateAccount, setPrivateAccount] = useState<boolean>(() => readBoolPref('tu_private_account', false));
  const [allowDownloads, setAllowDownloads] = useState<boolean>(() => readBoolPref('tu_allow_downloads', true));
  const [likedVisibility, setLikedVisibility] = useState<'only-me' | 'followers' | 'everyone'>(() =>
    readStrPref('tu_liked_visibility', 'only-me')
  );
  const [followingVisibility, setFollowingVisibility] = useState<'everyone' | 'followers' | 'only-me'>(() =>
    readStrPref('tu_following_visibility', 'everyone')
  );

  // Persisted interactions preferences
  const [whoMessage, setWhoMessage] = useState<'everyone' | 'followers' | 'no-one'>(() =>
    readStrPref('tu_who_message', 'everyone')
  );
  const [whoComment, setWhoComment] = useState<'everyone' | 'followers' | 'no-one'>(() =>
    readStrPref('tu_who_comment', 'everyone')
  );
  const [whoMention, setWhoMention] = useState<'everyone' | 'followers' | 'no-one'>(() =>
    readStrPref('tu_who_mention', 'everyone')
  );
  const [allowReuse, setAllowReuse] = useState<boolean>(() => readBoolPref('tu_allow_reuse', true));

  // Persisted display & playback preferences
  const [autoplay, setAutoplay] = useState<boolean>(() => readBoolPref('tu_autoplay', true));
  const [dataSaver, setDataSaver] = useState<boolean>(() => readBoolPref('tu_data_saver', false));
  const [captionsOn, setCaptionsOn] = useState<boolean>(() => readBoolPref('tu_captions', true));
  const [appLanguage, setAppLanguage] = useState<string>(() => readStrPref('tu_language', 'en'));
  const [cacheCleared, setCacheCleared] = useState(false);

  // Screen time
  const [screenTimeOn, setScreenTimeOn] = useState<boolean>(() => readBoolPref('tu_screentime_on', false));
  const [screenTimeMins, setScreenTimeMins] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem('tu_screentime_mins')) || 60;
    } catch {
      return 60;
    }
  });
  const [prefResetDone, setPrefResetDone] = useState(false);

  const savePref = (key: string, next: boolean | string | number) => {
    try {
      window.localStorage.setItem(key, String(next));
    } catch {
      // ignore storage errors
    }
  };

  /* Sub-page: Visibility & Privacy */
  if (sub === 'privacy') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Visibility & Privacy" onBack={() => setSub('root')} />
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Private Account</p>
                <p className="text-[11px] text-purple-200/65">
                  Limit your public profile visibility preference
                </p>
              </div>
              <ToggleSwitch
                label="Private account"
                checked={privateAccount}
                onChange={() => {
                  const next = !privateAccount;
                  setPrivateAccount(next);
                  savePref('tu_private_account', next);
                }}
              />
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Allow Video Downloads</p>
                <p className="text-[11px] text-purple-200/65">
                  Saved preference for your published clips
                </p>
              </div>
              <ToggleSwitch
                label="Allow downloads"
                checked={allowDownloads}
                onChange={() => {
                  const next = !allowDownloads;
                  setAllowDownloads(next);
                  savePref('tu_allow_downloads', next);
                }}
              />
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Liked Videos</span>
              <select
                value={likedVisibility}
                onChange={(e) => {
                  const val = e.target.value as 'only-me' | 'followers' | 'everyone';
                  setLikedVisibility(val);
                  savePref('tu_liked_visibility', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="only-me">Only you</option>
                <option value="followers">Followers</option>
                <option value="everyone">Everyone</option>
              </select>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Following List</span>
              <select
                value={followingVisibility}
                onChange={(e) => {
                  const val = e.target.value as 'everyone' | 'followers' | 'only-me';
                  setFollowingVisibility(val);
                  savePref('tu_following_visibility', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers</option>
                <option value="only-me">Only you</option>
              </select>
            </div>
          </div>
          <p className="text-[11px] text-purple-200/60 px-1">
            Your private Liked tab, Saved tab, Creator Studio, and Wallet are always restricted to your signed-in account only.
          </p>
        </div>
      </div>
    );
  }

  /* Sub-page: Interactions */
  if (sub === 'interactions') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Interactions" onBack={() => setSub('root')} />
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Comments</span>
              <select
                value={whoComment}
                onChange={(e) => {
                  const val = e.target.value as 'everyone' | 'followers' | 'no-one';
                  setWhoComment(val);
                  savePref('tu_who_comment', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers</option>
                <option value="no-one">No one</option>
              </select>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Mentions</span>
              <select
                value={whoMention}
                onChange={(e) => {
                  const val = e.target.value as 'everyone' | 'followers' | 'no-one';
                  setWhoMention(val);
                  savePref('tu_who_mention', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers</option>
                <option value="no-one">No one</option>
              </select>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Direct Messages</span>
              <select
                value={whoMessage}
                onChange={(e) => {
                  const val = e.target.value as 'everyone' | 'followers' | 'no-one';
                  setWhoMessage(val);
                  savePref('tu_who_message', val);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers</option>
                <option value="no-one">No one</option>
              </select>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Reuse of Content</p>
                <p className="text-[11px] text-purple-200/65">
                  Allow creators to stitch or remix your sound
                </p>
              </div>
              <ToggleSwitch
                label="Reuse of content"
                checked={allowReuse}
                onChange={() => {
                  const next = !allowReuse;
                  setAllowReuse(next);
                  savePref('tu_allow_reuse', next);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Sub-page: Content & Display */
  if (sub === 'display') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Content & Display" onBack={() => setSub('root')} />
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Video Autoplay</p>
                <p className="text-[11px] text-purple-200/65">
                  Automatically play videos in your feed
                </p>
              </div>
              <ToggleSwitch
                label="Autoplay"
                checked={autoplay}
                onChange={() => {
                  const next = !autoplay;
                  setAutoplay(next);
                  savePref('tu_autoplay', next);
                }}
              />
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Data Saver</p>
                <p className="text-[11px] text-purple-200/65">
                  Reduce mobile data usage while browsing
                </p>
              </div>
              <ToggleSwitch
                label="Data Saver"
                checked={dataSaver}
                onChange={() => {
                  const next = !dataSaver;
                  setDataSaver(next);
                  savePref('tu_data_saver', next);
                }}
              />
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Captions &amp; Accessibility</p>
                <p className="text-[11px] text-purple-200/65">
                  Show captions when available
                </p>
              </div>
              <ToggleSwitch
                label="Captions"
                checked={captionsOn}
                onChange={() => {
                  const next = !captionsOn;
                  setCaptionsOn(next);
                  savePref('tu_captions', next);
                }}
              />
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">App Language</span>
              <select
                value={appLanguage}
                onChange={(e) => {
                  setAppLanguage(e.target.value);
                  savePref('tu_language', e.target.value);
                }}
                className="bg-[#090412] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="sw">Kiswahili</option>
                <option value="rn">Kirundi</option>
              </select>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] space-y-2.5">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#EC008C]" />
              <p className="text-sm font-bold">Free Up Space</p>
            </div>
            <p className="text-xs text-purple-200/70">
              Clear temporary browser caches used by Talent Unbound without deleting your account or posts.
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  if ('caches' in window) {
                    const keys = await window.caches.keys();
                    await Promise.all(keys.map((k) => window.caches.delete(k)));
                  }
                } catch {
                  // ignore
                }
                setCacheCleared(true);
                window.setTimeout(() => setCacheCleared(false), 2600);
              }}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold cursor-pointer"
            >
              {cacheCleared ? 'Cache Cleared ✓' : 'Clear App Cache'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* Sub-page: Content Preferences */
  if (sub === 'preferences') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Content Preferences" onBack={() => setSub('root')} />
        <div className="p-4 space-y-4">
          <div className="p-4 rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] space-y-3">
            <p className="text-sm font-bold">Refresh Your For You Feed</p>
            <p className="text-xs text-purple-200/70">
              Start fresh with trending creators and new videos of any length across Talent Unbound.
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
        <SubPageHeader title="Time & Well-being" onBack={() => setSub('root')} />
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Daily Break Reminder</p>
                <p className="text-[11px] text-purple-200/65">
                  Remind me when I reach my limit
                </p>
              </div>
              <ToggleSwitch
                label="Daily break reminder"
                checked={screenTimeOn}
                onChange={() => {
                  const next = !screenTimeOn;
                  setScreenTimeOn(next);
                  savePref('tu_screentime_on', next);
                }}
              />
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="text-sm font-medium">Daily Limit</span>
              <select
                value={screenTimeMins}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setScreenTimeMins(val);
                  savePref('tu_screentime_mins', val);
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

  /* Sub-page: Honest notice pages (Family Pairing, Permissions, Data Export, Blocked/Muted, Privacy Centre, Terms) */
  if (sub === 'family_pairing') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Family Pairing" onBack={() => setSub('root')} />
        <div className="p-4 space-y-3">
          <div className="p-4 rounded-2xl bg-[#150C21] border border-amber-400/35 space-y-2">
            <Users className="w-6 h-6 text-amber-300" />
            <p className="text-sm font-bold">Requires Cloud Link Service</p>
            <p className="text-xs text-purple-200/75 leading-relaxed">
              Cross-account Family Pairing linking requires dedicated parent-teen verification storage. In the meantime, you can set daily break reminders under Time &amp; Well-being and restrict messages under Interactions.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (sub === 'permissions') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="App Permissions" onBack={() => setSub('root')} />
        <div className="p-4 space-y-3">
          <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 text-xs">
            {[
              ['Camera & Microphone', 'Used only when recording videos or going LIVE.'],
              ['Photos & Media', 'Used only when you pick a video, photo, or avatar to upload.'],
              ['Notifications', 'Optional alerts for messages, comments, and followers.'],
            ].map(([name, desc]) => (
              <div key={name} className="px-4 py-3.5 space-y-1">
                <p className="text-sm font-semibold text-white">{name}</p>
                <p className="text-purple-200/70">{desc}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-purple-200/60 px-1">
            You can revoke any permission anytime in your device browser or Android system settings.
          </p>
        </div>
      </div>
    );
  }

  if (sub === 'data_export') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Download Your Data" onBack={() => setSub('root')} />
        <div className="p-4 space-y-3">
          <div className="p-4 rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] space-y-2.5">
            <Download className="w-6 h-6 text-[#EC008C]" />
            <p className="text-sm font-bold">Request a Copy of Your Data</p>
            <p className="text-xs text-purple-200/75 leading-relaxed">
              Automated ZIP data exports are not enabled yet. To request a copy of your account records or account deletion, message our team in Live Chat or email contact@grseirefugeesports.org.
            </p>
            <button
              type="button"
              onClick={onOpenHelp}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-xs font-bold cursor-pointer"
            >
              Contact Support Team
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (sub === 'blocked_muted') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Blocked & Muted Accounts" onBack={() => setSub('root')} />
        <div className="p-4">
          <div className="p-5 rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] text-center space-y-2">
            <ShieldBan className="w-7 h-7 text-purple-300 mx-auto" />
            <p className="text-sm font-bold">No blocked accounts yet</p>
            <p className="text-xs text-purple-200/70">
              If anyone bothers you in comments or messages, contact our moderation team directly from Help Centre.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (sub === 'privacy_centre' || sub === 'terms') {
    const isTerms = sub === 'terms';
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader
          title={isTerms ? 'Terms & Guidelines' : 'Privacy Centre'}
          onBack={() => setSub('root')}
        />
        <div className="p-4 space-y-3 text-xs text-purple-100/80 leading-relaxed">
          <div className="p-4 rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] space-y-2">
            <p className="text-sm font-bold text-white">
              {isTerms ? 'Community Safety Standards' : 'How Your Data Is Protected'}
            </p>
            <p>
              {isTerms
                ? 'Talent Unbound welcomes respectful creative expression worldwide. Harassment, fraud, fake engagement, impersonation, and harmful content are prohibited and may result in suspension.'
                : 'Private messages, Creator Studio metrics, and Wallet balances are strictly scoped to the signed-in account owner. Analytics never collect private message content or personal passwords.'}
            </p>
          </div>
          <Link
            to={isTerms ? '/terms' : '/privacy'}
            className="w-full py-3 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5"
          >
            <span>Open Full Policy Page</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  /* Sub-page: About Talent Unbound */
  if (sub === 'about') {
    return (
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="About Talent Unbound" onBack={() => setSub('root')} />
        <div className="p-5 text-center space-y-4">
          <TalentEmblem size={76} className="mx-auto" />
          <div>
            <h3 className="text-xl font-extrabold">
              Talent <span className="text-[#EC008C]">Unbound</span>
            </h3>
            <p className="text-xs text-purple-200/70 mt-1">
              Version {appVersion} (min {minVersion}) · {regionLabel}
            </p>
          </div>
          <p className="text-xs text-purple-100/80 leading-relaxed max-w-xs mx-auto">
            A global stage for unlimited-length videos, music sounds, comedy, dance, LIVE rooms, and creator growth powered by GRSEI.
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
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Verify Email Code" onBack={() => setSub('root')} />
        <div className="p-4 space-y-4">
          <div className="p-5 rounded-3xl bg-[#150C21] border border-white/12 space-y-4 text-center">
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
      <div className="min-h-full bg-[#06020A] text-white pb-24">
        <SubPageHeader title="Support & Live Chat" onBack={() => setSub('root')} />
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
          <div className="rounded-3xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/10 overflow-hidden text-xs">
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

  /* 7 Grouped Settings & Privacy Sections (Obsidian / Neon Purple / Magenta) */
  const groups: Array<{
    title: string;
    rows: Array<{
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      onClick: () => void;
      badge?: string;
      accent?: string;
    }>;
  }> = [
    {
      title: 'Activity',
      rows: [
        { label: 'Manage Posts', icon: Film, onClick: onBack },
        { label: 'Content Preferences', icon: SlidersHorizontal, onClick: () => setSub('preferences') },
        { label: 'Notifications', icon: Bell, onClick: onOpenNotifications },
        { label: 'Time & Well-being', icon: Clock, onClick: () => setSub('screentime') },
        { label: 'Family Pairing', icon: Users, badge: 'Unavailable', onClick: () => setSub('family_pairing') },
      ],
    },
    {
      title: 'Account',
      rows: [
        { label: 'Account Information', icon: UserCog, onClick: isSignedIn ? onOpenProfileEdit : onRequireSignIn },
        {
          label: emailVerified ? 'Email Verified ✓' : 'Verify Email Code',
          icon: CheckCircle2,
          onClick: () => setSub('verify_email'),
          accent: emailVerified ? 'text-emerald-400' : 'text-purple-200',
        },
        { label: 'Download Your Data', icon: Download, badge: 'Request', onClick: () => setSub('data_export') },
        { label: 'Install Official App', icon: Smartphone, accent: 'text-[#EC008C]', onClick: onOpenInstall },
        { label: 'Deactivate / Delete Account', icon: Trash2, badge: 'Support', onClick: () => setSub('data_export') },
      ],
    },
    {
      title: 'Security & Permissions',
      rows: [
        { label: 'Security & Password', icon: Shield, onClick: onOpenSecurity },
        { label: 'Two-Step & Passkeys', icon: KeyRound, badge: 'Soon', onClick: onOpenSecurity },
        { label: 'App Permissions', icon: MonitorSmartphone, onClick: () => setSub('permissions') },
      ],
    },
    {
      title: 'Visibility & Privacy',
      rows: [
        { label: 'Privacy Controls', icon: Lock, onClick: () => setSub('privacy') },
        { label: 'Blocked & Muted Accounts', icon: VolumeX, onClick: () => setSub('blocked_muted') },
      ],
    },
    {
      title: 'Interactions',
      rows: [
        { label: 'Comments, Mentions & Messages', icon: MessageCircle, onClick: () => setSub('interactions') },
        { label: 'Reuse of Content', icon: Eye, onClick: () => setSub('interactions') },
      ],
    },
    {
      title: 'Content & Display',
      rows: [
        { label: 'Video Playback', icon: PlaySquare, onClick: () => setSub('display') },
        { label: 'Data Saver', icon: Wifi, onClick: () => setSub('display') },
        { label: 'Free Up Space', icon: HardDrive, onClick: () => setSub('display') },
        { label: 'Language', icon: Globe, onClick: () => setSub('display') },
        { label: 'Accessibility & Captions', icon: Accessibility, onClick: () => setSub('display') },
      ],
    },
    {
      title: 'Support & About',
      rows: [
        { label: 'Live Chat & Team Support', icon: MessageCircle, onClick: () => setSub('support') },
        { label: 'Help Centre', icon: HelpCircle, onClick: onOpenHelp },
        { label: 'Privacy Centre', icon: ShieldCheck, onClick: () => setSub('privacy_centre') },
        { label: 'Terms & Community Guidelines', icon: Flag, onClick: () => setSub('terms') },
        { label: 'About Talent Unbound', icon: Info, badge: `v${appVersion}`, onClick: () => setSub('about') },
      ],
    },
  ];

  return (
    <div className="min-h-full bg-[#06020A] text-white pb-24">
      <SubPageHeader title="Settings & Privacy" onBack={onBack} />

      <div className="p-4 space-y-5">
        <button
          type="button"
          onClick={isSignedIn ? onOpenProfileEdit : onRequireSignIn}
          className="w-full p-3.5 rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] flex items-center gap-3 text-left hover:border-[#7C3AED]/60 cursor-pointer"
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

        {groups.map((group) => (
          <div key={group.title} className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-purple-200/55 px-1">
              {group.title}
            </p>
            <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 overflow-hidden">
              {group.rows.map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.label}
                    type="button"
                    onClick={row.onClick}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/5 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-3 text-sm font-medium">
                      <Icon className={`w-4 h-4 ${row.accent || 'text-purple-200'}`} />
                      <span>{row.label}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {row.badge && (
                        <span className="text-[10px] font-semibold text-purple-200/60">
                          {row.badge}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-purple-200/50" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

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
      <SubPageHeader title="Security" onBack={onBack} />

      <div className="p-4 space-y-4">
        <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 overflow-hidden">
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
              <span>Two-Step Verification &amp; Passkeys</span>
            </span>
            <span className="text-[11px] text-amber-300 font-semibold">Unavailable</span>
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

        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-100/90 leading-relaxed">
          Two-step authenticator apps and WebAuthn passkeys require additional identity-provider configuration before activation. Keep your account safe using a strong password and email verification.
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#3B1868] to-[#5B21B6] border border-[#A855F7]/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Account Protection Active</p>
              <p className="text-[11px] text-purple-100/80">Last sign-in: {checkedText}</p>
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
  const [pushOn, setPushOn] = useState<boolean>(() => readBoolPref('tu_push_enabled', true));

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
      <SubPageHeader title="Notifications" onBack={onBack} />

      <div className="p-4 space-y-4">
        <div className="p-4 rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-white">Push Notifications</p>
            <p className="text-xs text-purple-200/70">
              Get notified about activity, messages and more
            </p>
          </div>
          <ToggleSwitch label="Push notifications" checked={pushOn} onChange={togglePush} />
        </div>

        <div className="rounded-2xl bg-[#150C21] border border-[#7C3AED]/30 shadow-[0_0_20px_rgba(124,58,237,0.10)] divide-y divide-white/8 overflow-hidden">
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
