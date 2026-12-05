import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { ORGANIZATION_INFO } from '../data/defaults';
import { ResilientImage } from './ResilientImage';

interface GlobalGivingBadgesShowcaseProps {
  variant: 'home' | 'founder';
  founderName?: string;
  projectUrl?: string;
}

export function GlobalGivingBadgesShowcase({
  variant,
  founderName = ORGANIZATION_INFO.founder,
  projectUrl = ORGANIZATION_INFO.globalGivingUrl,
}: GlobalGivingBadgesShowcaseProps) {
  const badgesSrc = ORGANIZATION_INFO.globalGivingBadgesImageUrl;
  const badgesAlt =
    'GlobalGiving 2026 Recognition Badges: Top-Ranked Organization, Vetted Organization, and Effective Organization';

  if (variant === 'founder') {
    return (
      <div className="pt-6 mt-2 border-t border-slate-200 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              GlobalGiving 2026 Recognition · Project #{ORGANIZATION_INFO.globalGivingProjectId}
            </p>
            <h3 className="font-serif text-lg font-semibold text-[#0A3161]">
              Top-Ranked, Vetted &amp; Effective Organization Badges
            </h3>
          </div>
          <a
            href={projectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0072CE] hover:text-[#0A3161] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View on GlobalGiving</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        <a
          href={projectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block py-2 transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0072CE]"
          aria-label="Verify GRSEI 2026 GlobalGiving recognition badges on GlobalGiving"
        >
          <ResilientImage
            src={badgesSrc}
            alt={badgesAlt}
            className="w-full h-auto max-w-[914px] mx-auto block object-contain"
            fallbackTitle="GlobalGiving 2026: Top-Ranked, Vetted & Effective"
          />
        </a>

        <p className="text-xs text-slate-500 leading-relaxed">
          Top-Ranked Organization <span aria-hidden="true">·</span> Vetted Organization{' '}
          <span aria-hidden="true">·</span> Effective Organization{' '}
          <span aria-hidden="true">·</span> GlobalGiving 2026 (
          <em>{ORGANIZATION_INFO.globalGivingProjectName}</em>)
        </p>
      </div>
    );
  }

  return (
    <section
      className="py-12 sm:py-16 bg-white border-b border-slate-200"
      aria-label="GlobalGiving 2026 Recognition Badges"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              GlobalGiving 2026 Recognition · Project #{ORGANIZATION_INFO.globalGivingProjectId}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A3161] leading-tight tracking-tight [text-wrap:balance]">
              Top-Ranked, Vetted &amp; Effective on GlobalGiving
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Led by Founder &amp; Executive Director{' '}
              <strong className="font-semibold text-[#0A3161]">{founderName}</strong>, our
              official GlobalGiving fundraising presence (
              <em>{ORGANIZATION_INFO.globalGivingProjectName}</em>) holds three 2026 badges
              recognizing transparency, vetting, and measurable grassroots effectiveness.
            </p>
            <p className="text-xs font-medium text-slate-500">
              Top-Ranked Organization <span aria-hidden="true">·</span> Vetted Organization{' '}
              <span aria-hidden="true">·</span> Effective Organization{' '}
              <span aria-hidden="true">·</span> 2026
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-5">
              <a
                href={projectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Verify on GlobalGiving</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <Link
                to="/about#founder"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3161] hover:text-[#0072CE] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Founder&apos;s Note &amp; Leadership</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <a
              href={projectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-white border border-slate-200 rounded-2xl p-4 sm:p-7 hover:border-[#0072CE]/50 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0072CE]"
              aria-label="Open GRSEI project on GlobalGiving to verify 2026 badges"
            >
              <ResilientImage
                src={badgesSrc}
                alt={badgesAlt}
                className="w-full h-auto max-w-[914px] mx-auto block object-contain"
                fallbackTitle="GlobalGiving 2026: Top-Ranked, Vetted & Effective"
              />
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>Has earned these 2026 badges on GlobalGiving</span>
                <span className="font-mono text-[#0A3161] tabular-nums">
                  Project ID: {ORGANIZATION_INFO.globalGivingProjectId}
                </span>
              </div>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
