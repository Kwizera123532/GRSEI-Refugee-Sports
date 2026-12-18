import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, HeartHandshake } from 'lucide-react';
import { ORGANIZATION_INFO } from '../data/defaults';
import { useCms } from '../context/CmsContext';
import { trackDonationCheckoutInitiated } from '../lib/googleAds';

const WIDGET_SRC_DOC = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body {
        margin: 0;
        padding: 4px;
        display: flex;
        justify-content: center;
        background: transparent;
        font-family: sans-serif;
      }
    </style>
  </head>
  <body>
    <script
      type="text/javascript"
      src="https://www.globalgiving.org/javascript/widget/widget.js"
      onerror="window.parent && window.parent.postMessage({ type: 'grsei-gg-widget', status: 'blocked' }, '*')"
    >
    { "projectids" : "80457" }
    </script>
    <script>
      (function () {
        var notified = false;
        function notify(status) {
          if (notified) return;
          notified = true;
          try {
            window.parent.postMessage({ type: 'grsei-gg-widget', status: status }, '*');
          } catch (e) {}
        }
        var observer = new MutationObserver(function () {
          var preview = document.getElementById('widget-preview');
          if (preview && preview.querySelector('a, img, li')) {
            notify('loaded');
            observer.disconnect();
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        setTimeout(function () {
          var preview = document.getElementById('widget-preview');
          if (preview && preview.querySelector('a, img, li')) {
            notify('loaded');
          } else {
            notify('blocked');
          }
          observer.disconnect();
        }, 5000);
      })();
    </script>
  </body>
</html>`;

export function GlobalGivingWidget() {
  const { cms } = useCms();
  const [widgetStatus, setWidgetStatus] = useState<'loading' | 'loaded' | 'blocked'>('loading');

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        event.data &&
        typeof event.data === 'object' &&
        event.data.type === 'grsei-gg-widget'
      ) {
        if (event.data.status === 'loaded') {
          setWidgetStatus('loaded');
        } else if (event.data.status === 'blocked') {
          setWidgetStatus('blocked');
        }
      }
    };

    window.addEventListener('message', handleMessage);
    const fallbackTimer = window.setTimeout(() => {
      setWidgetStatus((prev) => (prev === 'loading' ? 'blocked' : prev));
    }, 6000);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <div className="space-y-4">
      {widgetStatus !== 'blocked' && (
        <div className="flex flex-col items-center justify-center rounded-xl bg-[#F8FAFC] border border-slate-200 p-4">
          <div className="rounded-lg bg-white p-2 border border-slate-100">
            <iframe
              title="Official GlobalGiving Project Widget – Project ID 80457"
              srcDoc={WIDGET_SRC_DOC}
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
              className="w-[215px] h-[340px] border-0 bg-transparent mx-auto"
            />
          </div>
          {widgetStatus === 'loading' && (
            <p className="text-xs text-slate-500 mt-2">
              Loading official GlobalGiving widget (#{ORGANIZATION_INFO.globalGivingProjectId})...
            </p>
          )}
        </div>
      )}

      {widgetStatus === 'blocked' && (
        <div className="p-5 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-sans text-sm font-semibold text-[#0A2240] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              <span>GlobalGiving Project #{ORGANIZATION_INFO.globalGivingProjectId}</span>
            </span>
            <span className="text-xs font-mono font-medium text-[#D97706]">
              Direct Link Active
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            The embedded widget preview could not load in your browser environment, but the donation form and direct GlobalGiving project links remain active.
          </p>
          <a
            href={ORGANIZATION_INFO.globalGivingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackDonationCheckoutInitiated(cms.googleAds, { source: 'globalgiving_widget_fallback' })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
          >
            <HeartHandshake className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open {ORGANIZATION_INFO.globalGivingProjectName}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
