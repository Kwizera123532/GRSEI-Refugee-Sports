import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Camera,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  HeartHandshake,
  MessageCircleQuestion,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import type { TalentCreatorStory, TalentUnboundConfig } from '../types';
import { isSafeHttpUrl } from '../lib/supabase';
import { ResilientImage } from './ResilientImage';

interface TalentUnboundHistoryProps {
  config: TalentUnboundConfig;
  onScrollToSection: (id: string) => void;
}

function getCreatorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function CreatorStoryCard({
  creator,
  prominent = false,
}: {
  creator: TalentCreatorStory;
  prominent?: boolean;
}) {
  const safeSocials = (creator.verifiedSocialLinks || []).filter((l) =>
    isSafeHttpUrl(l.url)
  );
  const initials = getCreatorInitials(creator.name);

  return (
    <article
      id={creator.id}
      className="grsei-card-editorial rounded-2xl overflow-hidden flex flex-col"
    >
      {/* Creator Photograph / Clean Portrait Frame */}
      <div className="relative aspect-[16/10] bg-gradient-to-br from-[#0A2A5E] via-[#1A4A8A] to-[#0A2A5E] border-b border-slate-200 overflow-hidden">
        {creator.photoUrl ? (
          <ResilientImage
            src={creator.photoUrl}
            alt={`${creator.name} – ${creator.programme} Creative Showcase`}
            className="w-full h-full object-cover"
            fallbackTitle={creator.name}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="w-20 h-20 rounded-2xl bg-white/10 border border-[#E67E22]/50 flex items-center justify-center shadow-sm">
              <span className="font-serif text-2xl font-bold tracking-wider text-[#E67E22]">
                {initials}
              </span>
            </div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <Camera className="w-3.5 h-3.5 text-[#E67E22]" aria-hidden="true" />
              <span>GRSEI Creative Archive Story</span>
            </p>
          </div>
        )}
      </div>

      <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
        <div className="space-y-5">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold uppercase tracking-wider">
            <span className="text-[#E67E22]">
              {creator.isPioneer ? 'PIONEERING CREATOR' : 'FEATURED VOICE'}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-[#1A4A8A]">{creator.storyLabel}</span>
            {creator.isPioneer && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#27AE60]">CREATIVE STORY</span>
              </>
            )}
          </div>

          <div className="space-y-1">
            <h3
              className={`font-serif font-semibold text-[#0A2A5E] ${
                prominent ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {creator.name}
            </h3>
            <p className="text-sm font-medium text-slate-500">{creator.programme}</p>
          </div>

          {/* Reported Milestone Figures */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {creator.reportedMilestoneLabel}
              </p>
              <p className="font-serif text-3xl sm:text-4xl font-bold text-[#E67E22] tabular-nums">
                {creator.reportedMilestoneValue}
              </p>
            </div>

            {creator.secondaryMilestoneValue && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {creator.secondaryMilestoneLabel || 'Reported Growth Context'}
                </p>
                <p className="font-serif text-xl sm:text-2xl font-semibold text-[#0A2A5E] tabular-nums">
                  {creator.secondaryMilestoneValue}
                </p>
              </div>
            )}
          </div>

          {creator.currentFollowersNote?.trim() && (
            <div className="px-4 py-2.5 rounded-lg bg-[#F8FAFC] border border-emerald-200 text-xs text-slate-700 flex items-center justify-between gap-3">
              <span className="font-medium text-[#27AE60]">Reported Audience Update:</span>
              <span className="font-mono font-semibold text-[#0A2A5E] tabular-nums">
                {creator.currentFollowersNote}
              </span>
            </div>
          )}

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            {creator.achievementSummary}
          </p>

          {creator.highlights.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Documented Highlights
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                {creator.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-[#27AE60] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-3">
          {safeSocials.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-slate-500 font-medium">Published Channels:</span>
              {safeSocials.map((link, idx) => (
                <a
                  key={`${link.url}-${idx}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#1A4A8A] hover:text-[#0A2A5E] font-semibold transition-colors"
                >
                  <span>{link.platform || 'Official Channel'}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-500">
            Figures reflect community creative milestones preserved in GRSEI&apos;s archive.
          </p>
        </div>
      </div>
    </article>
  );
}

export function TalentUnboundHistory({
  config,
  onScrollToSection,
}: TalentUnboundHistoryProps) {
  const pioneerCreators = config.creatorStories.filter((c) => c.isPioneer);
  const additionalCreators = config.creatorStories.filter(
    (c) => !c.isPioneer && c.featured !== false
  );

  const timelineSteps = [
    {
      step: '01',
      title: 'Launching Youth Creative Spaces',
      desc: 'Initiated by GRSEI in Giharo, Burundi to mentor young artists, athletes, and storytellers in safe community circles.',
    },
    {
      step: '02',
      title: 'Early Youth Milestones',
      desc: 'Young voices including Milcash (~300,000 reported milestone) and Black Comedy (150,000+ reported milestone) demonstrated what youth creativity achieves with encouragement.',
    },
    {
      step: '03',
      title: 'Community Cultural Showcases',
      desc: 'Expanding into live music, dance, drumming, and talent gatherings uniting families across Giharo.',
    },
    {
      step: '04',
      title: 'Sports & Positive Wellbeing',
      desc: 'Linking creative showcases with community football, peer mentoring, and supportive dialogue.',
    },
  ];

  const activities = [
    {
      id: 'content-creators',
      title: 'Youth Creative Storytelling',
      icon: Users,
      accent: 'text-[#1A4A8A]',
      summary:
        'Mentoring young storytellers, comedians, visual artists, and athletes so community voices are heard with dignity.',
      ctaLabel: 'Explore Talent Development',
      to: '/our-work#talent-development-creative-arts',
    },
    {
      id: 'talent-competitions',
      title: 'Community Talent Showcases',
      icon: Trophy,
      accent: 'text-[#E67E22]',
      summary:
        'Welcoming local stages where young people share dance, acoustic music, spoken word, and creative arts.',
      ctaLabel: 'Read Field Stories',
      to: '/news',
    },
    {
      id: 'talent-events',
      title: 'Cultural Gatherings',
      icon: Sparkles,
      accent: 'text-[#27AE60]',
      summary:
        'Quarterly cultural performances celebrating friendship and peaceful coexistence across refugee and host households.',
      ctaLabel: 'See Programme Impact',
      to: '/impact',
    },
    {
      id: 'question-of-the-moments',
      title: 'Question of the Moments',
      icon: MessageCircleQuestion,
      accent: 'text-[#0A2A5E]',
      summary:
        'Interactive youth circles blending football dialogue, teamwork values, confidence-building, and peer encouragement.',
      ctaLabel: 'Browse Media Gallery',
      to: '/gallery?category=Sport%20for%20Development',
    },
  ];

  return (
    <>
      {/* Sub-Navigation Jump Bar */}
      <nav
        aria-label="Creative showcase sections"
        className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-[68px] z-30"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            {[
              { id: 'content-creators', label: 'Pioneering Stories' },
              { id: 'about-talent-unbound', label: 'Our Creative Journey' },
              { id: 'talent-activities', label: 'Programme Activities' },
              { id: 'creator-showcase', label: 'Media Showcase' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onScrollToSection(item.id)}
                className="px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#0A2A5E] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* SECTION 1: PIONEERING CREATIVE STORIES */}
      <section
        id="content-creators"
        className="scroll-mt-36 py-16 sm:py-24 bg-[#F8FAFC] border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E67E22]">
                Talent Development &amp; Creative Arts
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#0A2A5E]">
                {config.journeyHeading}
              </h2>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {config.journeySubtitle}
              </p>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-2 shadow-xs">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1A4A8A]">
                <Globe className="w-4 h-4 text-[#E67E22]" aria-hidden="true" />
                <span>GRSEI Creative Theme</span>
              </p>
              <p className="font-serif text-xl sm:text-2xl font-bold tracking-wide text-[#0A2A5E]">
                {config.slogan}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {config.sloganSupportingText}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {pioneerCreators.map((creator) => (
              <CreatorStoryCard key={creator.id} creator={creator} prominent />
            ))}
          </div>

          {additionalCreators.length > 0 && (
            <div className="space-y-6 pt-6 border-t border-slate-200">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#27AE60]">
                  Growing Youth Creative Community
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2A5E]">
                  More Featured Creative Voices
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                {additionalCreators.map((creator) => (
                  <CreatorStoryCard key={creator.id} creator={creator} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: HOW OUR CREATIVE JOURNEY BEGAN */}
      <section
        id="about-talent-unbound"
        className="scroll-mt-36 py-16 sm:py-24 bg-white border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="rounded-2xl bg-[#0A2A5E] text-white p-8 sm:p-10 lg:p-12 text-center space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E67E22]">
              Talent Development &amp; Creative Arts · GRSEI
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              {config.slogan}
            </h2>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-3xl mx-auto">
              {config.sloganSupportingText}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A4A8A]">
                  Programme Narrative
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0A2A5E]">
                  {config.aboutHeading}
                </h3>
              </div>

              <div className="space-y-4 text-base text-slate-700 leading-relaxed max-w-2xl">
                {config.aboutStoryParagraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className={
                      index === 0
                        ? 'first-letter:text-4xl first-letter:font-serif first-letter:font-bold first-letter:text-[#E67E22] first-letter:float-left first-letter:mr-3 first-letter:leading-none'
                        : ''
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
                <Compass className="w-5 h-5 text-[#E67E22]" aria-hidden="true" />
                <h4 className="font-serif text-xl font-semibold text-[#0A2A5E]">
                  Creative Programme Milestones
                </h4>
              </div>

              <ol className="space-y-5">
                {timelineSteps.map((item) => (
                  <li key={item.step} className="flex items-start gap-4">
                    <span className="font-mono text-xs font-bold text-[#0A2A5E] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shrink-0 tabular-nums">
                      {item.step}
                    </span>
                    <div className="space-y-1">
                      <p className="font-serif text-base font-semibold text-[#0A2A5E]">
                        {item.title}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-[#0A2A5E]">
                  Giharo Refugee Sports &amp; Entertainment Initiative (GRSEI)
                </p>
                <p>Giharo, Burundi · Building Opportunities Through Talent, Creativity, Sports &amp; Community.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: CONNECTED ACTIVITIES */}
      <section
        id="talent-activities"
        className="scroll-mt-36 py-16 sm:py-24 grsei-wash-warm border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#27AE60]">
              Connected Programme Activities
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A2A5E]">
              How Creative Expression Connects With Community Life
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Creative workshops work alongside football leagues, traditional dance, and youth dialogue circles across Giharo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {activities.map((act) => {
              const Icon = act.icon;
              return (
                <div
                  key={act.id}
                  id={act.id}
                  className="grsei-card-editorial rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center shrink-0">
                        <Icon className={`w-5 h-5 ${act.accent}`} aria-hidden="true" />
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#0A2A5E]">
                        {act.title}
                      </h3>
                    </div>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {act.summary}
                    </p>
                  </div>

                  <div className="pt-2">
                    <Link
                      to={act.to}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#1A4A8A] hover:text-[#0A2A5E] transition-colors"
                    >
                      <span>{act.ctaLabel}</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <HeartHandshake className="w-5 h-5 text-[#27AE60] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1 text-xs sm:text-sm text-slate-600">
                <p className="font-semibold text-[#0A2A5E]">
                  Sport, Confidence &amp; Positive Wellbeing Dialogue
                </p>
                <p>
                  Through friendly dialogue and youth-led gatherings, children build social confidence, teamwork, and mutual encouragement.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E67E22] shrink-0">
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>TALENT HAS NO BORDERS.</span>
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
