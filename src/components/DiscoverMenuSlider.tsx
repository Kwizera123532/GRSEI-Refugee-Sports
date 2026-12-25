import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  Handshake,
  HeartHandshake,
  Image as ImageIcon,
  Sparkles,
  Newspaper,
} from 'lucide-react';
import { GENERATED_IMAGES } from '../data/defaults';
import { ResilientImage } from './ResilientImage';

const SLIDE_ITEMS = [
  {
    index: '01',
    title: 'Our Work',
    subtitle: 'Six core pillars spanning youth sport, education, creative arts, digital skills, livelihoods, and peacebuilding.',
    to: '/our-work',
    cta: 'Open Our Work',
    image: GENERATED_IMAGES.sportTraining,
    icon: Compass,
  },
  {
    index: '02',
    title: 'Talent Unbound',
    subtitle: 'Celebrating young creators, dance, storytelling, and inspiring community journeys in Giharo.',
    to: '/talent-unbound',
    cta: 'Explore Talent Unbound',
    image: GENERATED_IMAGES.culturalDance,
    icon: Sparkles,
  },
  {
    index: '03',
    title: 'Impact & Reports',
    subtitle: 'Verified community reach, quarterly milestones, and clear accountability documentation.',
    to: '/impact',
    cta: 'View Impact',
    image: GENERATED_IMAGES.childrenNotebooks,
    icon: BarChart3,
  },
  {
    index: '04',
    title: 'Christmas Meal Appeal',
    subtitle: 'Help vulnerable children share a warm, nourishing meal this Noël and Bonne Année.',
    to: '/donate',
    cta: 'Give a Meal',
    image: GENERATED_IMAGES.academyCare,
    icon: HeartHandshake,
  },
  {
    index: '05',
    title: 'News & Stories',
    subtitle: 'Dispatches, youth achievements, and field updates directly from Giharo, Burundi.',
    to: '/news',
    cta: 'Read Stories',
    image: GENERATED_IMAGES.communityGathering,
    icon: Newspaper,
  },
  {
    index: '06',
    title: 'Partners & Grants',
    subtitle: 'Institutional alliances, transparent stewardship, and ways to collaborate with GRSEI.',
    to: '/partners',
    cta: 'Partner With Us',
    image: GENERATED_IMAGES.womensLivelihoods,
    icon: Handshake,
  },
  {
    index: '07',
    title: 'About Our Mission',
    subtitle: 'Meet our leadership and discover how GRSEI began serving refugee and host-community youth.',
    to: '/about',
    cta: 'Read Our Story',
    image: GENERATED_IMAGES.educationLeadership,
    icon: BookOpen,
  },
  {
    index: '08',
    title: 'Media Gallery',
    subtitle: 'Explore authentic photographs and documentary videos from community sessions.',
    to: '/gallery',
    cta: 'Browse Gallery',
    image: GENERATED_IMAGES.sportAction,
    icon: ImageIcon,
  },
];

export function DiscoverMenuSlider() {

  return (
    <section
      className="relative isolate py-16 sm:py-24 overflow-hidden border-y border-white/15 bg-[#123b28]"
      aria-label="Discover More sections"
    >
      {/* Subtle football-pitch turf backdrop, limited to this section only */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,38,25,0.82),rgba(17,82,48,0.72),rgba(8,38,25,0.84))]" />
        <div className="absolute inset-0 opacity-35 bg-[repeating-linear-gradient(90deg,rgba(120,190,115,0.16)_0px,rgba(120,190,115,0.16)_90px,rgba(3,42,25,0.12)_90px,rgba(3,42,25,0.12)_180px)]" />
        <div className="absolute inset-5 sm:inset-8 rounded-[28px] border border-white/20" />
        <div className="absolute left-1/2 top-1/2 h-48 w-48 sm:h-64 sm:w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20" />
        <div className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white/15" />
        <div className="absolute left-5 right-5 sm:left-8 sm:right-8 top-1/2 h-px bg-white/10" />
        <div className="absolute -left-24 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-emerald-300/10 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-lime-300/10 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#061b12]/25 via-transparent to-[#061b12]/40" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#15803D]">
            Discover More
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-[#0A2240] leading-tight">
            Explore Our Full Work Through the Menu
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Select any card to explore that section of GRSEI.
          </p>
        </div>
      </div>

      {/* Stable responsive card grid — cards stay in place */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SLIDE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="grsei-slider-3d-card group min-w-0 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Card image */}
                  <div className="relative h-44 sm:h-48 overflow-hidden bg-[#06152B]">
                    <ResilientImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      fallbackTitle={item.title}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041022]/85 via-[#041022]/20 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#041022]/75 backdrop-blur-md border border-amber-200/35 text-[#FDE68A] shadow-md">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold tracking-wider text-white/90 bg-[#041022]/60 backdrop-blur-sm px-2 py-0.5 rounded-md border border-white/15 tabular-nums">
                        {item.index}
                      </span>
                    </div>
                  </div>

                  {/* Section description */}
                  <div className="p-6 space-y-2.5">
                    <h3 className="font-serif text-xl sm:text-[1.35rem] font-semibold text-[#0A2240] group-hover:text-[#15803D] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#15803D] group-hover:text-[#0A2240] transition-colors">
                    {item.cta}
                  </span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-[#0A2240] group-hover:bg-[#15803D] group-hover:text-white transition-colors">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
