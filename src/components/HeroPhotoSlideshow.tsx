import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

interface HeroActivitySlide {
  src: string;
  alt: string;
  objectClass: string;
  trimEdges?: boolean;
}

const HERO_ACTIVITY_PHOTOS: HeroActivitySlide[] = [
  {
    src: '/assets/aistudio/Jeunes_unis_par_le_sport_et_la_paix_181f0512.png',
    alt: 'GRSEI youth sitting together on a football pitch around GRSEI banners in unity and peace',
    objectClass: 'object-[50%_45%]',
  },
  {
    src: '/assets/aistudio/IMG-20261005-WA3375_-_Copy_d57c0d86.jpg',
    alt: 'GRSEI Football Academy coach leading an educational workshop session for youth',
    objectClass: 'object-[50%_22%]',
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_171658_8941dbe5.jpg',
    alt: 'Girls participating in a GRSEI youth football match on the community pitch',
    objectClass: 'object-[50%_22%]',
  },
  {
    src: '/assets/aistudio/Distribution_de_gobelets_dans_une_salle_communautaire_144e1bc3.png',
    alt: 'GRSEI team distributing refreshments to children during a community gathering',
    objectClass: 'object-[50%_22%]',
  },
  {
    src: '/assets/aistudio/IMG-20261005-WA2894_66261d8a.jpg',
    alt: 'Youth players sharing a meal together at the GRSEI Academy Dining Hall',
    objectClass: 'object-[50%_25%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_17893371061391128__1__2bc2e3a1.jpg',
    alt: 'Children and GRSEI mentors smiling with newly distributed school notebooks',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_022755_6e37e754.jpg',
    alt: 'GRSEI youth team in a pre-match huddle with their coach on the field',
    objectClass: 'object-[50%_22%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_17893370745628091_d1c255b5.jpg',
    alt: 'Young women performing a cultural dance during a GRSEI youth arts event',
    objectClass: 'object-[50%_18%]',
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_022440_810fd39b.jpg',
    alt: 'Women learning tailoring and sewing skills through GRSEI livelihood support',
    objectClass: 'object-[50%_20%]',
    trimEdges: true,
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_232028_903defa9.jpg',
    alt: 'Coach mentoring young players gathered in a circle on the training pitch',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_17913088894597424_0edeff84.jpg',
    alt: 'Coach explaining tactical drills on a board to young GRSEI football players',
    objectClass: 'object-[50%_18%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_17893371004364343_32686299.jpg',
    alt: 'GRSEI youth footballers competing during an organized community match',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_17913088985807481_ccaf930e.jpg',
    alt: 'GRSEI organizer preparing new football jerseys and match balls for youth teams',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/1776298463118_0aee0957.jpg',
    alt: 'Students engaged inside a GRSEI classroom learning and mentorship session',
    objectClass: 'object-[50%_25%]',
  },
  {
    src: '/assets/aistudio/1776298455882_01d2cfc8.jpg',
    alt: 'Youth taking part in a GRSEI community education workshop',
    objectClass: 'object-[50%_22%]',
  },
  {
    src: '/assets/aistudio/coach_cb964f46.jfif',
    alt: 'GRSEI coach guiding football training with a whistle on the community field',
    objectClass: 'object-[50%_18%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_1791931508967__1__33495e41.jpg',
    alt: 'GRSEI programme coordinator coordinating community activities and documentation',
    objectClass: 'object-[50%_18%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_1791931479595_aa45c03b.jpg',
    alt: 'Coach speaking with young athletes in GRSEI jerseys on the pitch',
    objectClass: 'object-[50%_16%]',
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_022505_ae406210.jpg',
    alt: 'Women entrepreneur smiling at a local market supported by community livelihood initiatives',
    objectClass: 'object-[50%_20%]',
    trimEdges: true,
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_171750_9290d6dd.jpg',
    alt: 'Children cheering together during a GRSEI youth celebration indoors',
    objectClass: 'object-[50%_25%]',
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_022725_1d841ba3.jpg',
    alt: 'Youth reading and reviewing study notebooks together inside a classroom',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_17893371179720528_a060f21b.jpg',
    alt: 'Children holding school books alongside GRSEI staff members',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/D_ballage_de_maillots_sportifs_en_famille_ea45477c.png',
    alt: 'Young players unpacking newly delivered GRSEI football kits',
    objectClass: 'object-[50%_22%]',
  },
  {
    src: '/assets/aistudio/Maillots_de_sport_emball_s_sous_les_projecteurs_7fd13861.png',
    alt: 'Prepared sets of blue and red sports jerseys for GRSEI youth teams',
    objectClass: 'object-center',
  },
  {
    src: '/assets/aistudio/FB_IMG_1791931535015_c94dff67.jpg',
    alt: 'GRSEI football squad conducting agility warm-ups in white and blue kits',
    objectClass: 'object-[50%_25%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_1791931542869_6061e952.jpg',
    alt: 'Football training cones, hurdles, and agility rings used in youth sessions',
    objectClass: 'object-center',
  },
  {
    src: '/assets/aistudio/Screenshot_2026-12-03_022630_818a70fb.jpg',
    alt: 'Children playing a collaborative circle game outdoors',
    objectClass: 'object-center',
    trimEdges: true,
  },
  {
    src: '/assets/aistudio/1776298452368_c445111c.jpg',
    alt: 'Coach supervising youth drills on the Giharo training pitch',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/FB_IMG_17893371099919303_1a4e9837.jpg',
    alt: 'Youth coach leading players during a GRSEI training drill',
    objectClass: 'object-[50%_18%]',
  },
  {
    src: '/assets/aistudio/902825605_17888894439623294_3351785885152523301_n_e782cedb.jpg',
    alt: 'GRSEI team members carrying new sports kits and footballs for youth programmes',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/902825493_17888894376623294_3177512920854099890_n__1__04d08a5b.jpg',
    alt: 'GRSEI staff acquiring team uniforms and equipment at a local sports supplier',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/902825545_17888894379623294_483496601250855035_n_6dd31b5e.jpg',
    alt: 'Staff holding bundled football jerseys and balls for community distribution',
    objectClass: 'object-[50%_20%]',
  },
  {
    src: '/assets/aistudio/902825762_17888894361623294_6888604477020722411_n__1__7c2e87d7.jpg',
    alt: 'GRSEI representative selecting quality match footballs for youth training',
    objectClass: 'object-[50%_18%]',
  },
];

const AUTO_ADVANCE_MS = 4600;
const TRANSITION_MS = 850;

export function HeroPhotoSlideshow() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [transitionId, setTransitionId] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const clearPrevTimeoutRef = useRef<number | null>(null);

  const totalSlides = HERO_ACTIVITY_PHOTOS.length;

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener('change', updatePreference);
    return () => mediaQuery.removeEventListener('change', updatePreference);
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number, dir: 'ltr' | 'rtl' = 'ltr') => {
      setActiveIndex((current) => {
        const normalized = ((nextIndex % totalSlides) + totalSlides) % totalSlides;
        if (normalized === current) return current;
        setPreviousIndex(current);
        setDirection(dir);
        setTransitionId((id) => id + 1);
        return normalized;
      });
    },
    [totalSlides]
  );

  const goNext = useCallback(() => {
    goToSlide(activeIndex + 1, 'ltr');
  }, [activeIndex, goToSlide]);

  const goPrev = useCallback(() => {
    goToSlide(activeIndex - 1, 'rtl');
  }, [activeIndex, goToSlide]);

  useEffect(() => {
    if (previousIndex === null) return;
    if (clearPrevTimeoutRef.current !== null) {
      window.clearTimeout(clearPrevTimeoutRef.current);
    }
    clearPrevTimeoutRef.current = window.setTimeout(() => {
      setPreviousIndex(null);
    }, TRANSITION_MS + 40);

    return () => {
      if (clearPrevTimeoutRef.current !== null) {
        window.clearTimeout(clearPrevTimeoutRef.current);
      }
    };
  }, [previousIndex, transitionId]);

  useEffect(() => {
    const indicesToPreload = [
      (activeIndex + 1) % totalSlides,
      (activeIndex + 2) % totalSlides,
    ];
    indicesToPreload.forEach((idx) => {
      const img = new Image();
      img.src = HERO_ACTIVITY_PHOTOS[idx].src;
    });
  }, [activeIndex, totalSlides]);

  const isAutoPaused = userPaused || isHovered || isFocused || prefersReducedMotion;

  useEffect(() => {
    if (isAutoPaused) return;
    const timer = window.setInterval(() => {
      goToSlide(activeIndex + 1, 'ltr');
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [activeIndex, isAutoPaused, goToSlide]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    const dy = e.changedTouches[0].clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  const currentPhoto = HERO_ACTIVITY_PHOTOS[activeIndex];
  const prevPhoto = previousIndex !== null ? HERO_ACTIVITY_PHOTOS[previousIndex] : null;
  const progressPercent = ((activeIndex + 1) / totalSlides) * 100;

  return (
    <div
      className="group relative w-full h-[360px] sm:h-[430px] lg:h-[490px] rounded-2xl overflow-hidden border border-white/12 bg-[#050D1C] shadow-[0_24px_70px_-15px_rgba(0,114,206,0.35)] select-none touch-pan-y"
      role="region"
      aria-roledescription="carousel"
      aria-label="GRSEI community programmes and youth activities photo slideshow"
      tabIndex={0}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
    >
      {/* Outgoing slide */}
      {prevPhoto && previousIndex !== null && (
        <div
          key={`exit-${previousIndex}-${transitionId}`}
          className={`absolute inset-0 bg-[#050D1C] ${
            prefersReducedMotion
              ? 'opacity-0'
              : direction === 'ltr'
              ? 'grsei-hero-exit-ltr'
              : 'grsei-hero-exit-rtl'
          }`}
          aria-hidden="true"
        >
          {!failedSlides[previousIndex] && (
            <img
              src={prevPhoto.src}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className={`w-full h-full object-cover ${prevPhoto.objectClass} ${
                prevPhoto.trimEdges ? 'scale-[1.03]' : ''
              }`}
            />
          )}
        </div>
      )}

      {/* Incoming / Active slide */}
      <div
        key={`active-${activeIndex}-${transitionId}`}
        className={`absolute inset-0 bg-[#050D1C] ${
          previousIndex !== null && !prefersReducedMotion
            ? direction === 'ltr'
              ? 'grsei-hero-enter-ltr'
              : 'grsei-hero-enter-rtl'
            : ''
        }`}
      >
        {failedSlides[activeIndex] ? (
          <div className="w-full h-full flex items-center justify-center bg-[#08152B] text-slate-300 text-sm px-6 text-center">
            {currentPhoto.alt}
          </div>
        ) : (
          <img
            src={currentPhoto.src}
            alt={currentPhoto.alt}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() =>
              setFailedSlides((prev) => ({ ...prev, [activeIndex]: true }))
            }
            className={`w-full h-full object-cover ${currentPhoto.objectClass} ${
              currentPhoto.trimEdges ? 'scale-[1.03]' : ''
            }`}
          />
        )}
      </div>

      {/* Subtle bottom edge gradient strictly for control visibility */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#040914]/75 via-[#040914]/25 to-transparent"
        aria-hidden="true"
      />

      {/* Minimal Left / Right navigation arrows */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous GRSEI activity photograph"
        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center bg-[#040914]/65 hover:bg-[#0072CE] text-white border border-white/20 transition-all duration-200 opacity-80 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
      >
        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Next GRSEI activity photograph"
        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center bg-[#040914]/65 hover:bg-[#0072CE] text-white border border-white/20 transition-all duration-200 opacity-80 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
      >
        <ChevronRight className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Discreet bottom-right playback & counter controls */}
      <div className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#040914]/75 border border-white/15 text-xs text-slate-200">
        <span className="font-mono tabular-nums" aria-live="polite">
          {String(activeIndex + 1).padStart(2, '0')} / {totalSlides}
        </span>
        <span className="text-white/25" aria-hidden="true">
          |
        </span>
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? 'Resume slideshow' : 'Pause slideshow'}
          className="inline-flex items-center justify-center w-6 h-6 rounded hover:bg-white/10 text-white transition-colors"
        >
          {userPaused ? (
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Slim bottom progress track */}
      <div
        className="absolute inset-x-0 bottom-0 h-1 bg-white/15 z-10"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#F59E0B] transition-all duration-500 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
}
