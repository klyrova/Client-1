import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import type { StripCollegeItem } from '../../lib/homeData';
import { FallbackImage } from '../FallbackImage';
import { Reveal } from '../motion/MotionPrimitives';

interface CollegeLogoMarqueeProps {
  colleges: StripCollegeItem[];
  isLoading: boolean;
  configured: boolean;
}

export function CollegeLogoMarquee({
  colleges,
  isLoading,
  configured,
}: CollegeLogoMarqueeProps) {
  const [isTouchPaused, setIsTouchPaused] = useState(false);

  const repeatedColleges =
    colleges.length === 0
      ? []
      : Array.from(
          { length: Math.max(1, Math.ceil(6 / colleges.length)) },
          (_, copyIdx) => colleges.map((college) => ({ college, copyIdx })),
        ).flat();

  const renderChip = (
    college: StripCollegeItem,
    keyPrefix: string,
    isDuplicate: boolean,
  ) => (
    <Link
      key={`${keyPrefix}-${college.id}`}
      to={`/colleges/${encodeURIComponent(college.slug)}`}
      tabIndex={isDuplicate ? -1 : undefined}
      className="ap-card-hover ap-btn mx-2 inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink shadow-xs hover:border-navy/30 md:mx-2.5 md:min-h-0 md:px-4 md:py-2.5"
    >
      <FallbackImage
        src={college.logoUrl}
        alt={`${college.name} logo`}
        className="h-5 w-5 rounded object-contain"
        fallback={
          <GraduationCap className="h-4 w-4 shrink-0 text-navy/70" aria-hidden="true" />
        }
      />
      <span className="whitespace-nowrap">{college.name}</span>
    </Link>
  );

  return (
    <section
      aria-label="Featured college logos"
      className="mx-auto w-full max-w-6xl px-5 pb-12 pt-6 md:px-6 md:pb-16 md:pt-8 lg:pb-20"
    >
      <Reveal as="div" delayIndex={0} className="border-t border-line pt-8 md:pt-10">
        <p className="text-center text-[11px] font-semibold tracking-widest text-ink-subtle uppercase">
          Guidance across India&apos;s premier universities &amp; institutes
        </p>

        <div
          data-paused={isTouchPaused ? 'true' : undefined}
          onTouchStart={() => setIsTouchPaused(true)}
          onTouchEnd={() => setIsTouchPaused(false)}
          onTouchCancel={() => setIsTouchPaused(false)}
          onPointerDown={() => setIsTouchPaused(true)}
          onPointerUp={() => setIsTouchPaused(false)}
          onPointerCancel={() => setIsTouchPaused(false)}
          onPointerLeave={() => setIsTouchPaused(false)}
          className="ap-marquee-group mt-5 overflow-hidden rounded-2xl border border-line bg-surface/60 py-3.5 md:mt-6 md:py-4"
        >
          {isLoading ? (
            <div className="flex items-center justify-center gap-4 px-4">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="ap-skeleton h-10 w-36 rounded-xl border border-line bg-surface"
                />
              ))}
            </div>
          ) : colleges.length === 0 ? (
            <p className="px-4 py-2 text-center text-xs text-ink-muted">
              {!configured
                ? 'Connect your Supabase project to display featured college logos.'
                : 'No colleges are marked for the logo strip yet.'}
            </p>
          ) : (
            <div className="ap-marquee-track ap-marquee-track-slow items-center">
              <div className="flex shrink-0 flex-nowrap items-center">
                {repeatedColleges.map(({ college, copyIdx }) =>
                  renderChip(college, `a-${copyIdx}`, copyIdx > 0),
                )}
              </div>
              <div
                className="flex shrink-0 flex-nowrap items-center"
                aria-hidden="true"
              >
                {repeatedColleges.map(({ college, copyIdx }) =>
                  renderChip(college, `b-${copyIdx}`, true),
                )}
              </div>
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
