import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ChevronDown } from 'lucide-react';
import type { FeaturedCityItem } from '../../lib/homeData';
import { FallbackImage } from '../FallbackImage';
import { FadeUp, SlideLeft } from '../motion/MotionPrimitives';

interface FeaturedCitiesSectionProps {
  cities: FeaturedCityItem[];
  isLoading: boolean;
  configured: boolean;
}

export function FeaturedCitiesSection({
  cities,
  isLoading,
  configured,
}: FeaturedCitiesSectionProps) {
  const [showAll, setShowAll] = useState(false);
  const displayedCities = showAll ? cities : cities.slice(0, 3);

  return (
    <section
      id="choose-city"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <SlideLeft delayIndex={0}>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
          Choose your city
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Explore India's major education hubs by campus ecosystem, living costs, and verified college count.
        </p>
      </SlideLeft>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-20 rounded-xl md:h-60 md:rounded-2xl" />
          ))}
        </div>
      ) : cities.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-6 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {!configured
            ? 'Connect your Supabase project to load featured cities.'
            : 'No featured cities are available yet.'}
        </FadeUp>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
            {displayedCities.map((city, idx) => (
              <FadeUp key={city.id} delayIndex={idx} className="flex">
                <Link
                  to={`/colleges?city=${encodeURIComponent(city.slug)}`}
                  className="ap-card-hover group flex h-20 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-xs transition-all duration-300 md:h-auto md:flex-col md:rounded-2xl hover:border-navy/30 md:hover:-translate-y-1"
                >
                  <div className="h-20 w-32 shrink-0 overflow-hidden bg-canvas md:h-40 md:w-full">
                    <FallbackImage
                      src={city.imageUrl}
                      alt={city.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-canvas text-ink-muted">
                          <Building2 className="h-6 w-6" aria-hidden="true" />
                        </div>
                      }
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-2 md:px-4 md:py-3.5">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-[13px] font-bold text-ink md:text-base">
                        {city.name}
                      </h3>
                      <p className="mt-0.5 text-[10px] text-ink-muted tabular-nums md:text-xs">
                        {city.collegeCount ? `${city.collegeCount} colleges` : 'Explore hub'}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </Link>
              </FadeUp>
            ))}
          </div>

          {cities.length > 3 && (
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="ap-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-xs font-semibold text-ink transition-all hover:border-navy"
              >
                {showAll ? 'Show fewer cities' : `Show all cities (${cities.length})`}
                <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showAll ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
