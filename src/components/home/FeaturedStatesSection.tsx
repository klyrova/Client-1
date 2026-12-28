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
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold tracking-[0.2em] text-[#C05833] uppercase">
            Regional directory
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Choose your state
          </h2>
          <p className="mt-2 font-sans text-base leading-relaxed text-[#404947]">
            Explore featured states and the colleges located across each one.
          </p>
        </div>
      </SlideLeft>

      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-40 rounded-2xl" />
          ))}
        </div>
      ) : states.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-8 rounded-2xl border border-[#DBE5E2] bg-surface px-6 py-12 text-center text-sm text-[#707977]">
          {!configured
            ? 'Connect your Supabase project to load featured states.'
            : 'No states are featured yet.'}
        </FadeUp>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {displayedStates.map((state, idx) => (
              <FadeUp key={state.id} delayIndex={idx} className="flex">
                <Link
                  to={`/colleges?state=${encodeURIComponent(state.slug)}`}
                  className="ap-card-hover group flex min-h-40 w-full items-center gap-5 rounded-2xl border border-[#DBE5E2] bg-white p-6 shadow-[0_12px_32px_rgba(15,76,69,0.06)] transition-all duration-300 hover:border-[#0F4C45] hover:shadow-[0_16px_40px_rgba(15,76,69,0.12)] hover:-translate-y-1"
                >
                  <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#FFEDE8] text-[#C05833] transition-colors group-hover:bg-[#C05833] group-hover:text-white">
                    <Building2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-lg font-bold text-ink group-hover:text-[#0F4C45] transition-colors">
                        {state.name}
                      </h3>
                      <p className="mt-1 font-mono text-xs text-[#707977] tabular-nums">
                        {state.collegeCount} {state.collegeCount === 1 ? 'college' : 'colleges'}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-[#C05833] transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
                  </div>
                </Link>
              </FadeUp>
            ))}
          </div>

          {states.length > 3 && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="ap-btn inline-flex min-h-[48px] items-center gap-2.5 rounded-full border border-[#DBE5E2] bg-white px-7 py-3 font-sans text-xs font-semibold text-ink shadow-sm transition-all hover:border-[#0F4C45] hover:bg-[#F7FAF9]"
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
