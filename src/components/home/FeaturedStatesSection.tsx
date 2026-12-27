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
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <SlideLeft delayIndex={0}>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
          Choose your state
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Explore featured states and the colleges located across each one.
        </p>
      </SlideLeft>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-28 rounded-xl md:h-32 md:rounded-2xl" />
          ))}
        </div>
      ) : states.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-6 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {!configured
            ? 'Connect your Supabase project to load featured states.'
            : 'No states are featured yet.'}
        </FadeUp>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
            {displayedStates.map((state, idx) => (
              <FadeUp key={state.id} delayIndex={idx} className="flex">
                <Link
                  to={`/colleges?state=${encodeURIComponent(state.slug)}`}
                  className="ap-card-hover group flex min-h-28 w-full items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-xs transition-all duration-300 hover:border-navy/30 hover:-translate-y-0.5 md:min-h-32 md:rounded-2xl md:p-5"
                >
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-gold-soft text-navy transition-colors group-hover:bg-gold md:size-14">
                    <Building2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-[13px] font-bold text-ink md:text-base">
                        {state.name}
                      </h3>
                      <p className="mt-0.5 text-[10px] text-ink-muted tabular-nums md:text-xs">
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
            <div className="mt-5 text-center">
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
