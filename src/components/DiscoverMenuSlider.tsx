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
      className="relative py-16 sm:py-24 bg-gradient-to-b from-white via-[#FAF8F5] to-white overflow-hidden border-b border-slate-200/80"
      aria-label="Discover More Menu Slider"
    >
      {/* Ambient soft warm lighting behind the 3D stage */}
      <div
        className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-amber-300/12 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-emerald-400/10 blur-3xl"
        aria-hidden="true"
      />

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

      {/* Stable responsive card grid — no automatic horizontal movement */}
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
                  {/* High-Resolution 3D Media Header */}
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

                  {/* Crisp Card Copy */}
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
        </div>
      </div>
    </section>
  );
}
