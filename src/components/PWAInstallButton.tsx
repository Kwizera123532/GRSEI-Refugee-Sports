import React, { useEffect, useState } from 'react';
import { Download, Share2, Smartphone, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function PWAInstallButton({
  variant = 'primary',
}: {
  variant?: 'primary' | 'compact';
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareAppLink = async () => {
    const url = `${window.location.origin}/talent-unbound`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Talent Unbound App — GRSEI',
          text: 'Install Talent Unbound by GRSEI — short videos, sounds, live sessions, and youth creators!',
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
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  if (isInstalled) {
    return (
      <button
        type="button"
        onClick={() => void shareAppLink()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A2A5E] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>{copied ? 'Copied!' : 'Share App'}</span>
      </button>
    );
  }

  return (
    <>
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowGuide(true);
            }
          }}
          className={
            variant === 'compact'
              ? 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A2A5E] bg-gradient-to-r from-[#FFD700] to-[#E67E22] hover:brightness-105 rounded-xl shadow-sm cursor-pointer'
              : 'inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A2A5E] bg-gradient-to-r from-[#FFD700] via-[#E67E22] to-[#E67E22] hover:brightness-105 rounded-xl shadow-sm cursor-pointer'
          }
        >
          <Download className="w-4 h-4" />
          <span>Install App</span>
        </button>

        {variant === 'primary' && (
          <button
            type="button"
            onClick={() => void shareAppLink()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl cursor-pointer"
            title="Share app link"
          >
            <Share2 className="w-4 h-4" />
            <span>{copied ? 'Copied!' : 'Share'}</span>
          </button>
        )}
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2A5E]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden text-[#0A2A5E]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#0A2A5E] to-[#0A2A5E] p-5 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/talent-unbound-icon.png"
                  alt="Talent Unbound"
                  className="w-12 h-12 rounded-xl shadow border border-white/20"
                />
                <div>
                  <h3 className="font-serif text-lg font-semibold leading-tight">
                    Install Talent Unbound
                  </h3>
                  <p className="text-xs text-[#FFD700]">
                    Android · iPhone · Tablet · Desktop
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-white/70 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700">
              {isIOS ? (
                <div className="space-y-2">
                  <p className="font-semibold text-[#0A2A5E] flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#1A4A8A]" />
                    <span>iPhone / iPad (Safari)</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                    <li>
                      Tap the <strong>Share</strong> icon in Safari toolbar.
                    </li>
                    <li>
                      Scroll down and choose <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> — Talent Unbound appears with its own icon!
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="font-semibold text-[#0A2A5E] flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#27AE60]" />
                    <span>Android, Tablet &amp; Desktop</span>
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                    <li>
                      Open this page in <strong>Chrome</strong> or <strong>Edge</strong>.
                    </li>
                    <li>
                      Tap the browser menu (<strong>⋮</strong>) and choose{' '}
                      <strong>Install app</strong> / <strong>Add to Home screen</strong>.
                    </li>
                    <li>
                      Launch Talent Unbound full-screen right from your home screen.
                    </li>
                  </ol>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void shareAppLink()}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-white bg-[#27AE60] hover:bg-[#219150] rounded-xl cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{copied ? 'App Link Copied!' : 'Share App Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline — Cached mode</span>
    </div>
  );
}
