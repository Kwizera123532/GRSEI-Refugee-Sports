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
  UserPlus,
  Users,
} from 'lucide-react';
import type { TalentCreatorStory, TalentUnboundConfig } from '../types';
import { isSafeHttpUrl } from '../lib/supabase';
import { ResilientImage } from './ResilientImage';

interface TalentUnboundHistoryProps {
  config: TalentUnboundConfig;
  onJoinClick: () => void;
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
      className="grsei-card-3d rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 motion-safe:hover:-translate-y-1"
    >
      {/* Dedicated Creator Photograph / Clean Placeholder Frame */}
      <div className="relative aspect-[16/10] bg-gradient-to-br from-[#07162E] via-[#0A1F3F] to-[#050D1C] border-b border-white/10 overflow-hidden">
        {creator.photoUrl ? (
          <ResilientImage
            src={creator.photoUrl}
            alt={`${creator.name} – ${creator.programme} Content Creator`}
            className="w-full h-full object-cover"
            fallbackTitle={creator.name}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="w-20 h-20 rounded-2xl bg-[#050B14]/85 border border-[#F59E0B]/40 flex items-center justify-center shadow-lg">
              <span className="font-serif text-2xl font-bold tracking-wider text-[#F59E0B]">
                {initials}
              </span>
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Camera className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>Dedicated Creator Photograph Frame</span>
              </p>
              <p className="text-[11px] text-slate-400">
                Awaiting verified creator photograph (editable by authorized GRSEI Admin).
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
        <div className="space-y-5">
          {/* Unboxed Metadata Line (Permanent Label) */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold uppercase tracking-wider">
            <span className="text-[#F59E0B]">
              {creator.isPioneer ? 'PIONEERING CREATOR' : 'FEATURED CREATOR'}
            </span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="text-[#38BDF8]">{creator.storyLabel}</span>
            {creator.isPioneer && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-emerald-400">FOUNDING CREATOR STORY</span>
              </>
            )}
          </div>

          {/* Creator Identity */}
          <div className="space-y-1">
            <h3
              className={`font-serif font-semibold text-white ${
                prominent ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {creator.name}
            </h3>
            <p className="text-sm font-medium text-slate-400">{creator.programme}</p>
          </div>

          {/* Large Readable Reported Milestone Figures */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-4 rounded-xl bg-[#050B14] border border-white/10 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {creator.reportedMilestoneLabel}
              </p>
              <p className="font-serif text-3xl sm:text-4xl font-bold text-[#F59E0B] tabular-nums">
                {creator.reportedMilestoneValue}
              </p>
            </div>

            {creator.secondaryMilestoneValue && (
              <div className="p-4 rounded-xl bg-[#050B14] border border-white/10 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {creator.secondaryMilestoneLabel || 'Reported Growth Context'}
                </p>
                <p className="font-serif text-xl sm:text-2xl font-semibold text-[#38BDF8] tabular-nums">
                  {creator.secondaryMilestoneValue}
                </p>
              </div>
            )}
          </div>

          {/* Optional Admin-Updated Current Follower Count (Strictly Separate from Historical Milestone) */}
          {creator.currentFollowersNote?.trim() && (
            <div className="px-4 py-2.5 rounded-lg bg-[#071122] border border-emerald-500/25 text-xs text-slate-200 flex items-center justify-between gap-3">
              <span className="font-medium text-emerald-300">
                Current Reported Audience Update:
              </span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {creator.currentFollowersNote}
              </span>
            </div>
          )}

          {/* Achievement Narrative */}
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            {creator.achievementSummary}
          </p>

          {/* Achievement Highlights */}
          {creator.highlights.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Documented Milestone Highlights
              </p>
              <ul className="space-y-2 text-sm text-slate-200">
                {creator.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer: Verified Links (Only if Admin Added) + Milestone Record Note */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          {safeSocials.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-slate-400 font-medium">Verified Channels:</span>
              {safeSocials.map((link, idx) => (
                <a
                  key={`${link.url}-${idx}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#38BDF8] hover:text-white font-medium transition-colors"
                >
                  <span>{link.platform || 'Official Channel'}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
          <p className="text-[11px] text-slate-400">
            Figures shown reflect reported programme milestones preserved in the permanent Talent Unbound archive.
          </p>
        </div>
      </div>
    </article>
  );
}

export function TalentUnboundHistory({
  config,
  onJoinClick,
  onScrollToSection,
}: TalentUnboundHistoryProps) {
  const pioneerCreators = config.creatorStories.filter((c) => c.isPioneer);
  const additionalCreators = config.creatorStories.filter(
    (c) => !c.isPioneer && c.featured !== false
  );

  const timelineSteps = [
    {
      step: '01',
      title: 'Establishing Talent Unbound',
      desc: 'Founded by GRSEI in Giharo, Burundi to discover, mentor, and create visibility for talented young people.',
    },
    {
      step: '02',
      title: 'Pioneering Digital Creators',
      desc: 'Early creators including Milcash (~300,000 reported milestone) and Black Comedy (150,000+ reported milestone) proved what youth talent achieves with opportunity.',
    },
    {
      step: '03',
      title: 'Talent Unbound Events & Competitions',
      desc: 'Expanding into live community showcases, including the second edition of Talent Unbound talent competitions.',
    },
    {
      step: '04',
      title: 'Connecting Youth Across Borders',
      desc: 'Growing an inclusive digital and community network linking creators, athletes, and audiences worldwide.',
    },
  ];

  const activities = [
    {
      id: 'content-creators',
      title: 'Content Creators',
      icon: Users,
      accent: 'text-[#38BDF8]',
      summary:
        'Discovering, mentoring, and promoting young digital creators so their stories, comedy, art, and athletic creativity reach audiences beyond borders.',
      ctaLabel: 'View Creator Journey',
      action: () => onScrollToSection('content-creators'),
    },
    {
      id: 'talent-competitions',
      title: 'Talent Competitions',
      icon: Trophy,
      accent: 'text-[#F59E0B]',
      summary:
        'Giving young people structured, welcoming platforms to demonstrate their creative, musical, sporting, and storytelling abilities.',
      ctaLabel: 'Apply as a Creator',
      action: onJoinClick,
    },
    {
      id: 'talent-events',
      title: 'Talent Unbound Events',
      icon: Sparkles,
      accent: 'text-emerald-400',
      summary:
        'Organizing community talent events and showcases, including our second edition of talent competitions bringing youth and families together.',
      ctaLabel: 'Read Programme Updates',
      to: '/news',
    },
    {
      id: 'question-of-the-moments',
      title: 'Question of the Moments',
      icon: MessageCircleQuestion,
      accent: 'text-sky-300',
      summary:
        'An engaging community activity combining football questions, player knowledge, peer interaction, confidence-building, and positive mental health awareness.',
      ctaLabel: 'Explore Sports & Media',
      to: '/gallery?category=Sport%20for%20Development',
    },
  ];

  return (
    <>
      {/* Sub-Navigation Jump Bar */}
      <nav
        aria-label="Talent Unbound sections"
        className="bg-[#071122] border-b border-white/10 sticky top-16 z-30"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            {[
              { id: 'about-talent-unbound', label: 'About Talent Unbound' },
              { id: 'content-creators', label: 'Content Creators' },
              { id: 'talent-activities', label: 'Programme Activities' },
              { id: 'creator-portal', label: 'Creator Portal' },
              { id: 'creator-showcase', label: 'Showcase Gallery' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onScrollToSection(item.id)}
                className="px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-200 bg-[#0B172C] hover:bg-[#132646] hover:text-white border border-white/12 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* SECTION 1: CONTENT CREATORS HISTORY — PERMANENT FEATURE */}
      <section
        id="content-creators"
        className="scroll-mt-32 py-16 sm:py-24 bg-[#050B14] border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Header + Official Slogan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                Talent Unbound · Content Creators
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white">
                {config.journeyHeading}
              </h2>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                {config.journeySubtitle}
              </p>
            </div>

            {/* Official Slogan Identity Card inside Content Creators */}
            <div className="lg:col-span-5 grsei-card-3d rounded-2xl p-6 space-y-2 border border-[#F59E0B]/30">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                <Globe className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>Official Talent Unbound Identity</span>
              </p>
              <p className="font-serif text-xl sm:text-2xl font-bold tracking-wide text-white">
                {config.slogan}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {config.sloganSupportingText}
              </p>
            </div>
          </div>

          {/* Permanent Pioneering Creator Cards (Equal Visual Weight) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {pioneerCreators.map((creator) => (
              <CreatorStoryCard key={creator.id} creator={creator} prominent />
            ))}
          </div>

          {/* Additional Featured Content Creators Added Over Time (Never Replacing Pioneers) */}
          {additionalCreators.length > 0 && (
            <div className="space-y-6 pt-6 border-t border-white/10">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Growing Talent Unbound Community
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                  Featured Content Creators Alongside Our Pioneers
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                {additionalCreators.map((creator) => (
                  <CreatorStoryCard key={creator.id} creator={creator} />
                ))}
              </div>
            </div>
          )}

          {/* Invitation Strip */}
          <div className="grsei-card-3d rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                A Living Programme History
              </p>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                New Creators Join Alongside Our Founding Stories
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Milcash and Black Comedy remain permanently recognized as pioneering Talent Unbound creators while new emerging voices join the community every week.
              </p>
            </div>
            <button
              type="button"
              onClick={onJoinClick}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Join Talent Unbound</span>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: ABOUT TALENT UNBOUND — HOW OUR JOURNEY BEGAN + OFFICIAL SLOGAN */}
      <section
        id="about-talent-unbound"
        className="scroll-mt-32 py-16 sm:py-24 bg-[#060E1C] border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Prominent Official Slogan Banner */}
          <div className="rounded-2xl border border-white/15 bg-gradient-to-br from-[#0D1E3A] via-[#09162B] to-[#071122] p-8 sm:p-10 lg:p-12 text-center space-y-4 shadow-[0_24px_60px_-15px_rgba(2,6,16,0.8)]">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F59E0B]">
              About Talent Unbound · GRSEI Talent Development Programme
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              {config.slogan}
            </h2>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-3xl mx-auto">
              {config.sloganSupportingText}
            </p>
          </div>

          {/* HOW OUR JOURNEY BEGAN + Storytelling Timeline */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                  Official Programme Story
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                  {config.aboutHeading}
                </h3>
              </div>

              <div className="space-y-4 text-base text-slate-200 leading-relaxed max-w-2xl">
                {config.aboutStoryParagraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className={
                      index === 0
                        ? 'first-letter:text-4xl first-letter:font-serif first-letter:font-bold first-letter:text-[#F59E0B] first-letter:float-left first-letter:mr-3 first-letter:leading-none'
                        : ''
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            {/* Development Timeline */}
            <div className="lg:col-span-5 grsei-card-3d rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
                <Compass className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                <h4 className="font-serif text-xl font-semibold text-white">
                  Early Programme Development
                </h4>
              </div>

              <ol className="space-y-5">
                {timelineSteps.map((item) => (
                  <li key={item.step} className="flex items-start gap-4">
                    <span className="font-mono text-xs font-bold text-[#38BDF8] bg-[#050B14] border border-white/15 rounded-lg px-2.5 py-1.5 shrink-0 tabular-nums">
                      {item.step}
                    </span>
                    <div className="space-y-1">
                      <p className="font-serif text-base font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="pt-4 border-t border-white/10 text-xs text-slate-300 space-y-1">
                <p className="font-semibold text-white">
                  Giharo Refugee Sports &amp; Entertainment Initiative (GRSEI)
                </p>
                <p className="text-slate-400">
                  Burundi 🇧🇮 | Building Opportunities Through Talent, Creativity, Sports, and Community.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: CONNECTED TALENT UNBOUND ACTIVITIES */}
      <section
        id="talent-activities"
        className="scroll-mt-32 py-16 sm:py-24 bg-[#071122] border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Connected Programme Pillars
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
              How Creator Stories Connect With Talent Unbound Activities
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Digital content creation works hand in hand with live community competitions, events, and youth engagement across GRSEI.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {activities.map((act) => {
              const Icon = act.icon;
              return (
                <div
                  key={act.id}
                  id={act.id}
                  className="grsei-card-3d rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5 transition-transform duration-200 motion-safe:hover:-translate-y-0.5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#050B14] border border-white/15 flex items-center justify-center shrink-0">
                        <Icon className={`w-5 h-5 ${act.accent}`} aria-hidden="true" />
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                        {act.title}
                      </h3>
                    </div>
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                      {act.summary}
                    </p>
                  </div>

                  <div className="pt-2">
                    {act.to ? (
                      <Link
                        to={act.to}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:text-white transition-colors"
                      >
                        <span>{act.ctaLabel}</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={act.action}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:text-white transition-colors cursor-pointer"
                      >
                        <span>{act.ctaLabel}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Positive Wellbeing & Football Dialogue Note */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#050B14] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <HeartHandshake className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1 text-xs sm:text-sm text-slate-300">
                <p className="font-semibold text-white">
                  Question of the Moments · Sport, Confidence &amp; Positive Mental Health Awareness
                </p>
                <p>
                  Through interactive football questions, player knowledge, and friendly dialogue, young people strengthen social confidence, connection, and positive wellbeing in a supportive community atmosphere.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B] shrink-0">
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>TALENT HAS NO BORDERS.</span>
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
