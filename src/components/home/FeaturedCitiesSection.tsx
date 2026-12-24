import { Link } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import type { FeaturedCityItem } from '../../lib/homeData';
import { FallbackImage } from '../FallbackImage';
import { Reveal } from '../motion/MotionPrimitives';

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
  return (
    <section
      id="choose-city"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <Reveal as="div" delayIndex={0}>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
          Choose your city
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Explore featured education hubs and browse colleges by city.
        </p>
      </Reveal>

      {isLoading ? (
        <div className="mt-5 grid grid-cols-2 gap-3.5 md:mt-6 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <div className="ap-skeleton aspect-[4/3] w-full bg-canvas" />
              <div className="space-y-2 p-3 md:p-5">
                <div className="ap-skeleton h-4 w-20 rounded bg-canvas md:h-5 md:w-28" />
                <div className="ap-skeleton h-3 w-16 rounded bg-canvas md:h-3.5 md:w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : cities.length === 0 ? (
        <Reveal as="div" delayIndex={1} className="mt-5 rounded-2xl border border-line bg-surface px-6 py-10 text-center text-sm text-ink-muted md:mt-6 md:py-12">
          {!configured
            ? 'Connect your Supabase project to load featured cities.'
            : 'No featured cities are available yet.'}
        </Reveal>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3.5 md:mt-6 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {cities.map((city, idx) => (
            <Reveal key={city.id} as="div" delayIndex={idx} className="flex">
              <Link
                to={`/colleges?city=${encodeURIComponent(city.slug)}`}
                className="ap-card-hover group flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs hover:border-navy/25"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-canvas">
                  <FallbackImage
                    src={city.imageUrl}
                    alt={city.name}
                    className="h-full w-full object-cover transition-transform duration-150 ease-out group-hover:scale-[1.03]"
                    fallback={
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#F2EDE2] to-[#E6DEC9] text-ink-muted md:gap-2">
                        <Building2 className="h-6 w-6 text-navy/45 md:h-8 md:w-8" aria-hidden="true" />
                        <span className="font-display text-xs font-semibold text-navy/70 md:text-sm">
                          {city.name}
                        </span>
                      </div>
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-2 px-3 py-3 md:gap-4 md:px-5 md:py-4">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold text-ink md:text-base">
                      {city.name}
                    </h3>
                    {city.collegeCount !== null && (
                      <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums md:text-xs">
                        {city.collegeCount} colleges
                      </p>
                    )}
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-ink md:h-4 md:w-4"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
