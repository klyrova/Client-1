import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ChevronDown } from 'lucide-react';
import type { FeaturedStateItem } from '../../lib/homeData';
import { FadeUp, SlideLeft } from '../motion/MotionPrimitives';

interface FeaturedStatesSectionProps {
  states: FeaturedStateItem[];
  isLoading: boolean;
  configured: boolean;
}

export function FeaturedStatesSection({
  states,
  isLoading,
  configured,
}: FeaturedStatesSectionProps) {
  const [showAll, setShowAll] = useState(false);
  const displayedStates = showAll ? states : states.slice(0, 3);

  return (
    <section
      id="choose-state"
      className="mx-auto w-full max-w-7xl scroll-mt-28 px-5 py-14 md:px-8 md:py-20"
    >
      <SlideLeft delayIndex={0}>
        <h2 className="font-display text-3xl font-bold tracking-tight text-ink">
          Choose your state
        </h2>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-ink-muted">
          Explore featured states and the colleges located across each one.
        </p>
      </SlideLeft>

      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-36 rounded-2xl" />
          ))}
        </div>
      ) : states.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-8 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {!configured
            ? 'Connect your Supabase project to load featured states.'
            : 'No states are featured yet.'}
        </FadeUp>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {displayedStates.map((state, idx) => (
              <FadeUp key={state.id} delayIndex={idx} className="flex">
                <Link
                  to={`/colleges?state=${encodeURIComponent(state.slug)}`}
                  className="ap-card-hover group flex min-h-36 w-full items-center gap-5 rounded-2xl border border-line bg-white/90 p-5 shadow-[0_12px_32px_rgba(13,27,42,0.06)] transition-all duration-300 hover:border-navy/30 hover:-translate-y-0.5 md:p-6"
                >
                  <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gold-soft text-navy transition-colors group-hover:bg-gold">
                    <Building2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-lg font-bold text-ink">
                        {state.name}
                      </h3>
                      <p className="mt-1 text-xs text-ink-muted tabular-nums">
                        {state.collegeCount} {state.collegeCount === 1 ? 'college' : 'colleges'}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </Link>
              </FadeUp>
            ))}
          </div>

          {states.length > 3 && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="ap-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-xs font-semibold text-ink transition-all hover:border-navy"
              >
                {showAll ? 'Show fewer states' : `Show all states (${states.length})`}
                <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showAll ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
