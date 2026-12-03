import React, { useEffect, useRef } from 'react';
import { useCms } from '../context/CmsContext';
import { trackGoogleAdsConversion } from '../lib/googleAds';

const DONORBOX_SCRIPT_SRC = 'https://donorbox.org/widgets.js';
const DONORBOX_CAMPAIGN_URL = 'https://donorbox.org/empowering-young-lives-building-peace';

interface DonorboxWidgetProps {
  className?: string;
}

export function DonorboxWidget({ className = '' }: DonorboxWidgetProps) {
  const { cms } = useCms();
  const widgetHostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const existing = document.querySelector(`script[src="${DONORBOX_SCRIPT_SRC}"]`);
    if (!existing) {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = DONORBOX_SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }

    const mountPopupWidget = () => {
      if (cancelled || !widgetHostRef.current) return;
      try {
        // Use HTML fragment parsing instead of React document.createElement so Donorbox's
        // custom-element constructor sees pre-parsed attributes (modal="false", type="popup")
        // and avoids both NotSupportedError and attributeChangedCallback null errors.
        widgetHostRef.current.innerHTML =
          '<dbox-widget campaign="empowering-young-lives-building-peace" type="popup" button-label="Popup Donate" button-type="regular" button-color="#0F77CC" button-size="medium" regular-position="left" modal="false" tabindex="0" aria-busy="true"></dbox-widget>';
      } catch {
        if (widgetHostRef.current) {
          widgetHostRef.current.innerHTML = '';
        }
      }
    };

    if (typeof window !== 'undefined' && 'customElements' in window) {
      if (window.customElements.get('dbox-widget')) {
        mountPopupWidget();
      } else {
        window.customElements
          .whenDefined('dbox-widget')
          .then(() => {
            mountPopupWidget();
          })
          .catch(() => {
            // Primary Donorbox anchor button remains functional if external script is blocked
          });
      }
    }

    return () => {
      cancelled = true;
      if (widgetHostRef.current) {
        widgetHostRef.current.innerHTML = '';
      }
    };
  }, []);

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <a
        className="dbox-donation-page-button inline-flex items-center gap-2 w-fit bg-[#AC15D5] hover:bg-[#9311B7] text-white no-underline text-base font-medium rounded-[5px] leading-6 px-6 py-2 transition-colors shadow-sm"
        href={DONORBOX_CAMPAIGN_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackGoogleAdsConversion(cms.googleAds, 'donation', { value: 25 })}
      >
        <img
          role="presentation"
          src="https://donorbox.org/images/white_logo.svg"
          alt=""
          className="w-5 h-5 shrink-0"
        />
        <span>Donate</span>
      </a>

      <div
        ref={widgetHostRef}
        onClick={() => trackGoogleAdsConversion(cms.googleAds, 'donation', { value: 25 })}
        className="inline-flex items-center min-h-[40px]"
      />
    </div>
  );
}
