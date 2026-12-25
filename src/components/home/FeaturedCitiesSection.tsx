import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Sparkles } from 'lucide-react';
import type { FeaturedCityItem } from '../../lib/homeData';
import { FallbackImage } from '../FallbackImage';
import { SlideLeft, SlideRight, FadeUp } from '../motion/MotionPrimitives';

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
  const featuredCity = cities[0] ?? {
    id: 'bengaluru',
    name: 'Bengaluru',
    slug: 'bengaluru',
    collegeCount: 148,
    imageUrl: '/assets/aistudio/city-bengaluru_35744603.jpg',
  };
  const listCities = cities.length > 1 ? cities.slice(1, 7) : cities;

  return (
    <section
      id="choose-city"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <SlideLeft delayIndex={0}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
            Choose your city
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-border bg-gold-soft px-3 py-1 text-xs font-medium text-ink">
            <Sparkles className="h-3.5 w-3.5 text-gold-hover" aria-hidden="true" />
            6 Major Education Hubs
          </span>
        </div>
        <p className="mt-1.5 text-sm text-ink-muted">
          Explore India's major education hubs by campus ecosystem, living costs, and verified college count.
        </p>
      </SlideLeft>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="ap-skeleton h-96 rounded-2xl lg:col-span-7" />
          <div className="space-y-3.5 lg:col-span-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="ap-skeleton h-20 rounded-xl" />
            ))}
          </div>
        </div>
      ) : cities.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-6 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {!configured
            ? 'Connect your Supabase project to load featured cities.'
            : 'No featured cities are available yet.'}
        </FadeUp>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Featured City Banner (Left) */}
          <SlideLeft delayIndex={1} className="lg:col-span-7 flex">
            <div className="ap-card-hover group flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-canvas">
                <FallbackImage
                  src={featuredCity.imageUrl}
                  alt={featuredCity.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  fallback={
                    <div className="flex h-full w-full items-center justify-center bg-navy text-white">
                      <Building2 className="h-12 w-12 text-gold" aria-hidden="true" />
                    </div>
                  }
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-transparent" />
                <div className="absolute top-4 left-4">
                  <span className="rounded-full bg-navy/80 border border-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                    {featuredCity.collegeCount ? `${featuredCity.collegeCount} Verified Colleges · Karnataka` : 'Karnataka'}
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white md:text-3xl">
                      {featuredCity.name}
                    </h3>
                  </div>
                  <span className="rounded-full bg-gold px-3.5 py-1 text-xs font-semibold text-navy">
                    Tech & Research Capital
                  </span>
                </div>
              </div>

              <div className="p-5 md:p-6 space-y-4">
                <p className="text-xs leading-relaxed text-ink-muted">
                  Leading hub for Computer Science, AI, and Engineering with strong industry-academia labs and startup internships.
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl border border-line-subtle bg-canvas p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-ink-subtle">Avg. Living Cost</p>
                    <p className="mt-0.5 font-display text-sm font-bold text-ink tabular-nums">₹12k–₹18k/mo</p>
                  </div>
                  <div className="rounded-xl border border-line-subtle bg-canvas p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-ink-subtle">Key Entrances</p>
                    <p className="mt-0.5 font-display text-sm font-bold text-ink tabular-nums">KCET · COMEDK · JEE</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    to={`/colleges?city=${encodeURIComponent(featuredCity.slug)}`}
                    className="ap-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-semibold text-navy hover:bg-gold-hover"
                  >
                    Explore Bengaluru colleges
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/counselling"
                    className="ap-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2.5 text-xs font-semibold text-ink hover:border-navy"
                  >
                    City counselling
                  </Link>
                </div>
              </div>
            </div>
          </SlideLeft>

          {/* City List (Right) */}
          <SlideRight delayIndex={2} className="lg:col-span-5 flex flex-col gap-3.5">
            {listCities.map((city, idx) => (
              <FadeUp key={city.id} delayIndex={idx} className="flex">
                <Link
                  to={`/colleges?city=${encodeURIComponent(city.slug)}`}
                  className="ap-card-hover group flex w-full items-center justify-between rounded-2xl border border-line bg-surface p-4 shadow-xs transition-all hover:border-navy/30"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-canvas">
                      <FallbackImage
                        src={city.imageUrl}
                        alt={city.name}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center bg-canvas text-ink-muted">
                            <Building2 className="h-5 w-5" aria-hidden="true" />
                          </div>
                        }
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-ink group-hover:text-navy">
                        {city.name}
                      </h3>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {city.collegeCount ? `${city.collegeCount} colleges` : 'Explore hub'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-1 group-hover:text-ink" aria-hidden="true" />
                </Link>
              </FadeUp>
            ))}
          </SlideRight>
        </div>
      )}
    </section>
  );
}
