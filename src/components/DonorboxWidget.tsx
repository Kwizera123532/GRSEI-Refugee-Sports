import React, { useEffect } from 'react';

const DONORBOX_SCRIPT_SRC = 'https://donorbox.org/widgets.js';
const DONORBOX_CAMPAIGN_URL = 'https://donorbox.org/empowering-young-lives-building-peace';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'dbox-widget': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          campaign?: string;
          type?: string;
          'button-label'?: string;
          'button-type'?: string;
          'button-color'?: string;
          'button-size'?: string;
          'regular-position'?: string;
          'show-icon'?: string;
        },
        HTMLElement
      >;
    }
  }
}

interface DonorboxWidgetProps {
  className?: string;
}

export function DonorboxWidget({ className = '' }: DonorboxWidgetProps) {
  useEffect(() => {
    const existing = document.querySelector(`script[src="${DONORBOX_SCRIPT_SRC}"]`);
    if (!existing) {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = DONORBOX_SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <a
        className="dbox-donation-page-button inline-flex items-center gap-2 w-fit bg-[#AC15D5] hover:bg-[#9311B7] text-white no-underline text-base font-medium rounded-[5px] leading-6 px-6 py-2 transition-colors shadow-sm"
        href={DONORBOX_CAMPAIGN_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          role="presentation"
          src="https://donorbox.org/images/white_logo.svg"
          alt=""
          className="w-5 h-5 shrink-0"
        />
        <span>Donate</span>
      </a>

      <dbox-widget
        campaign="empowering-young-lives-building-peace"
        type="popup"
        button-label="Popup Donate"
        button-type="regular"
        button-color="#0F77CC"
        button-size="medium"
        regular-position="left"
        show-icon=""
      />
    </div>
  );
}
