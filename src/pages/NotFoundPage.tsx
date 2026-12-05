import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { ORGANIZATION_INFO } from '../data/defaults';
import { SeoHead } from '../components/SeoHead';

export function NotFoundPage() {
  return (
    <>
      <SeoHead
        title="Page Not Found | GRSEI"
        description="The page you requested could not be found on GRSEI."
      />
      <section className="py-24 sm:py-32 bg-[#050B14] min-h-[70vh] flex items-center">
        <div className="max-w-xl mx-auto px-4 text-center space-y-6 grsei-card-3d rounded-2xl p-8 sm:p-12">
          <p className="font-mono text-sm text-[#F59E0B]">404 · Page Not Found</p>
          <h1 className="font-serif text-4xl font-semibold text-white">
            We couldn&apos;t find that page
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            The link may have moved or been updated. You can return to our homepage or explore our programmes and media gallery below.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0072CE] hover:bg-[#005CA8] rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return Home</span>
            </Link>
            <Link
              to="/programmes"
              className="px-5 py-3 text-sm font-semibold text-slate-200 border border-white/15 bg-[#071122] hover:border-sky-400/50 hover:text-white rounded-lg transition-colors"
            >
              Explore Programmes
            </Link>
            <a
              href={ORGANIZATION_INFO.globalGivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
            >
              <span>Donate Now</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
