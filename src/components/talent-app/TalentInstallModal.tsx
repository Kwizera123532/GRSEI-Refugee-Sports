import React, { useState } from 'react';
import { Check, Download, Share2, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../PWAInstallButton';
import { TalentEmblem } from './TalentBrandMark';

interface TalentInstallModalProps {
  open: boolean;
  onClose: () => void;
}

export function TalentInstallModal({ open, onClose }: TalentInstallModalProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const shareApp = async () => {
    const url = `${window.location.origin}/talent-unbound`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Talent Unbound',
          text: 'Get the official Talent Unbound app for short videos, music, and LIVE rooms.',
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#130A1F] border border-[#7C3AED]/45 rounded-t-3xl sm:rounded-3xl p-5 text-white space-y-4 shadow-[0_0_50px_rgba(236,0,140,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <TalentEmblem size={52} />
            <div>
              <h3 className="text-base font-extrabold leading-tight">
                Talent <span className="text-[#EC008C]">Unbound</span> App
              </h3>
              <p className="text-[11px] text-purple-200/75 mt-0.5">
                Official full-screen mobile app
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 text-purple-200 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstalled ? (
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center shrink-0">
              <Check className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-200">Already Installed</p>
              <p className="text-[11px] text-emerald-100/80">
                You are running Talent Unbound as a full-screen app.
              </p>
            </div>
          </div>
        ) : isInstallable ? (
          <div className="space-y-3">
            <p className="text-xs text-purple-100/85 leading-relaxed">
              Install Talent Unbound directly on your phone home screen. It opens full-screen with its own icon—fast, light, and ready to post.
            </p>
            <button
              type="button"
              onClick={async () => {
                const ok = await install();
                if (ok) onClose();
              }}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#EC008C] to-[#FF2E93] text-sm font-extrabold text-white shadow-[0_6px_22px_rgba(236,0,140,0.45)] flex items-center justify-center gap-2 hover:brightness-110 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install Now (1 Tap)</span>
            </button>
          </div>
        ) : isIOS ? (
          <div className="p-3.5 rounded-2xl bg-[#090412] border border-white/10 space-y-2 text-xs text-purple-100/85">
            <p className="font-bold text-white flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#EC008C]" />
              Install on iPhone / iPad
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-[11px] leading-relaxed">
              <li>
                Open this app in <strong>Safari</strong>.
              </li>
              <li>
                Tap the <strong>Share</strong> icon at the bottom.
              </li>
              <li>
                Choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
              </li>
            </ol>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-[#090412] border border-white/10 space-y-2 text-xs text-purple-100/85">
            <p className="font-bold text-white flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#EC008C]" />
              Install on Android / Desktop
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-[11px] leading-relaxed">
              <li>
                Open this link in <strong>Chrome</strong> or <strong>Edge</strong>.
              </li>
              <li>
                Tap the browser menu (<strong>⋮</strong>) and choose{' '}
                <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </li>
              <li>
                Tap <strong>Install</strong> — it launches full-screen like a native app!
              </li>
            </ol>
          </div>
        )}

        <button
          type="button"
          onClick={() => void shareApp()}
          className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{copied ? 'App Link Copied!' : 'Share App Link'}</span>
        </button>
      </div>
    </div>
  );
}
