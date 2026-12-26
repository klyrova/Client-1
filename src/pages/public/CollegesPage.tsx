import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Lock,
  MapPin,
  Search,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react';
import { FallbackImage } from '../../components/FallbackImage';
import { useAuth } from '../../context/AuthContext';
import {
  fetchCollegesCatalog,
  getCollegeInitials,
  type CollegesCatalogData,
} from '../../lib/catalogData';
import { formatInr } from '../../lib/media';
import { Reveal } from '../../components/motion/MotionPrimitives';

const RANK_OPTIONS = [
  { value: '', label: 'Any rank' },
  { value: '10', label: 'Top 10' },
  { value: '25', label: 'Top 25' },
  { value: '50', label: 'Top 50' },
  { value: '100', label: 'Top 100' },
];

export function CollegesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [catalog, setCatalog] = useState<CollegesCatalogData>({
    configured: false,
    colleges: [],
    streams: [],
    courses: [],
    states: [],
    cities: [],
    errors: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  const q = searchParams.get('q') ?? '';
  const streamParam = searchParams.get('stream') ?? '';
  const courseParam = searchParams.get('course') ?? '';
  const stateParam = searchParams.get('state') ?? '';
  const cityParam = searchParams.get('city') ?? '';
  const rankParam = searchParams.get('rank') ?? '';
  const minFeeParam = user ? searchParams.get('minFee') ?? '' : '';
  const maxFeeParam = user ? searchParams.get('maxFee') ?? '' : '';

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    setIsLoading(true);
    fetchCollegesCatalog(Boolean(user))
      .then((data) => {
        if (!cancelled) {
          setCatalog(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value.trim()) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key === 'state') {
      next.delete('city');
    }
    if (key === 'stream') {
      next.delete('course');
    }
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const availableCourses = useMemo(() => {
    if (!streamParam) return catalog.courses;
    const selectedStream = catalog.streams.find(
      (s) => s.slug === streamParam || s.id === streamParam,
    );
    if (!selectedStream) return catalog.courses;
    return catalog.courses.filter(
      (c) => !c.streamId || c.streamId === selectedStream.id,
    );
  }, [catalog.courses, catalog.streams, streamParam]);

  const availableCities = useMemo(() => {
    if (!stateParam) return catalog.cities;
    const selectedState = catalog.states.find(
      (s) => s.slug === stateParam || s.id === stateParam,
    );
    if (!selectedState) return catalog.cities;
    return catalog.cities.filter(
      (c) => !c.stateId || c.stateId === selectedState.id,
    );
  }, [catalog.cities, catalog.states, stateParam]);

  const filteredColleges = useMemo(() => {
    const query = q.trim().toLowerCase();
    const maxRank = rankParam ? Number(rankParam) : null;
    const minFee = minFeeParam ? Number(minFeeParam) : null;
    const maxFee = maxFeeParam ? Number(maxFeeParam) : null;

    return catalog.colleges.filter((college) => {
      if (query) {
        const haystack = [
          college.name,
          college.shortName,
          college.city,
          college.state,
          ...college.courseNames,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      if (streamParam) {
        const matchStream =
          college.streamSlugs.includes(streamParam) ||
          college.streamIds.includes(streamParam);
        if (!matchStream) return false;
      }

      if (courseParam) {
        const matchCourse =
          college.courseSlugs.includes(courseParam) ||
          college.courseIds.includes(courseParam);
        if (!matchCourse) return false;
      }

      if (stateParam) {
        const matchState =
          college.stateSlug === stateParam ||
          college.state.toLowerCase() === stateParam.toLowerCase();
        if (!matchState) return false;
      }

      if (cityParam) {
        const matchCity =
          college.citySlug === cityParam ||
          college.city.toLowerCase() === cityParam.toLowerCase();
        if (!matchCity) return false;
      }

      if (maxRank !== null && Number.isFinite(maxRank)) {
        if (college.bestRank === null || college.bestRank > maxRank) return false;
      }

      if (user) {
        if (minFee !== null && Number.isFinite(minFee)) {
          if (college.maxFee === null || college.maxFee < minFee) return false;
        }
        if (maxFee !== null && Number.isFinite(maxFee)) {
          if (college.minFee === null || college.minFee > maxFee) return false;
        }
      }

      return true;
    });
  }, [
    catalog.colleges,
    q,
    streamParam,
    courseParam,
    stateParam,
    cityParam,
    rankParam,
    minFeeParam,
    maxFeeParam,
    user,
  ]);

  const hasActiveFilters = Boolean(
    q || streamParam || courseParam || stateParam || cityParam || rankParam || minFeeParam || maxFeeParam,
  );

  const returnTo = `${location.pathname}${location.search}${location.hash}`;

  const filtersContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
          Filters
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-ink underline hover:text-gold-hover md:min-h-0"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Stream */}
      <div>
        <label htmlFor="filter-stream" className="block text-xs font-semibold text-ink">
          Stream
        </label>
        <select
          id="filter-stream"
          value={streamParam}
          onChange={(e) => updateParam('stream', e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
        >
          <option value="">All streams</option>
          {catalog.streams.map((s) => (
            <option key={s.id} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Course */}
      <div>
        <label htmlFor="filter-course" className="block text-xs font-semibold text-ink">
          Course
        </label>
        <select
          id="filter-course"
          value={courseParam}
          onChange={(e) => updateParam('course', e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
        >
          <option value="">All courses</option>
          {availableCourses.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* State */}
      <div>
        <label htmlFor="filter-state" className="block text-xs font-semibold text-ink">
          State
        </label>
        <select
          id="filter-state"
          value={stateParam}
          onChange={(e) => updateParam('state', e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
        >
          <option value="">All states</option>
          {catalog.states.map((s) => (
            <option key={s.id} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* City */}
      <div>
        <label htmlFor="filter-city" className="block text-xs font-semibold text-ink">
          City
        </label>
        <select
          id="filter-city"
          value={cityParam}
          onChange={(e) => updateParam('city', e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
        >
          <option value="">All cities</option>
          {availableCities.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Rank */}
      <div>
        <label htmlFor="filter-rank" className="block text-xs font-semibold text-ink">
          Rank
        </label>
        <select
          id="filter-rank"
          value={rankParam}
          onChange={(e) => updateParam('rank', e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
        >
          {RANK_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Fee filter — logged-in users ONLY */}
      <div className="border-t border-line-subtle pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink">Annual fee (INR)</span>
          {!user && (
            <Lock className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
          )}
        </div>
        {user ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={10000}
              placeholder="Min"
              aria-label="Minimum annual fee"
              value={minFeeParam}
              onChange={(e) => updateParam('minFee', e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-line bg-surface px-2.5 py-2 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-xs"
            />
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={10000}
              placeholder="Max"
              aria-label="Maximum annual fee"
              value={maxFeeParam}
              onChange={(e) => updateParam('maxFee', e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-line bg-surface px-2.5 py-2 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-xs"
            />
          </div>
        ) : (
          <div className="mt-2 rounded-lg border border-gold-border bg-gold-soft p-3">
            <p className="text-xs leading-relaxed text-ink-muted">
              Fee filtering is available for signed-in accounts.
            </p>
            <Link
              to="/login"
              state={{ from: returnTo }}
              className="mt-1 inline-flex min-h-[44px] items-center text-xs font-semibold text-ink underline hover:text-gold-hover md:mt-2 md:inline-block md:min-h-0"
            >
              Log in to filter by fee
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-10 lg:py-12">
      <Reveal immediate className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
            Colleges
          </h1>
          <p className="mt-2 text-sm text-ink-muted sm:text-[15px]">
            Search and filter published colleges by stream, course, location, and rank.
          </p>
        </div>

        {/* Search input + mobile filter button */}
        <div className="flex w-full items-center gap-2 lg:w-auto">
          <div className="relative min-w-0 flex-1 lg:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Search colleges, cities, courses..."
              aria-label="Search colleges"
              className="min-h-[44px] w-full rounded-lg border border-line bg-surface py-2.5 pl-9 pr-3 text-base text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
          </button>
        </div>
      </Reveal>

      {catalog.errors.length > 0 && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink"
        >
          Some college data could not be loaded ({catalog.errors.join(', ')}). Check your Supabase connection and access policies.
        </div>
      )}

      {mobileFiltersOpen && (
        <div className="ap-dropdown-enter mt-4 rounded-2xl border border-line bg-surface p-5 shadow-xs lg:hidden">
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium text-ink-muted hover:bg-canvas hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close
            </button>
          </div>
          {filtersContent}
        </div>
      )}

      <Reveal className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        {/* Desktop filters sidebar */}
        <aside className="hidden rounded-2xl border border-line bg-surface p-5 shadow-xs lg:sticky lg:top-28 lg:col-span-3 lg:block">
          {filtersContent}
        </aside>

        {/* Results list */}
        <div className="min-w-0 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <p className="text-sm text-ink-muted tabular-nums">
              {isLoading
                ? 'Loading colleges...'
                : `${filteredColleges.length} ${
                    filteredColleges.length === 1 ? 'college' : 'colleges'
                  }`}
            </p>
            {cityParam && (
              <button
                type="button"
                onClick={() => updateParam('city', '')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold-border bg-gold-soft px-3.5 py-0.5 text-xs font-medium text-ink md:min-h-0 md:gap-1 md:px-3"
              >
                City: {cityParam}
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-line bg-surface p-5"
                />
              ))}
            </div>
          ) : filteredColleges.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface px-6 py-14 text-center">
              <p className="font-display text-lg font-bold text-ink">
                {!catalog.configured
                  ? 'Supabase not connected yet'
                  : 'No matching colleges'}
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">
                {!catalog.configured
                  ? 'Connect your Supabase project to search and filter published colleges.'
                  : 'Try adjusting your search query or clearing some filters.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white hover:bg-navy-hover md:min-h-0"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
              <ul className="divide-y divide-line-subtle">
                {filteredColleges.map((college) => {
                  const locationText = [college.city, college.state]
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <li
                      key={college.id}
                      className="ap-row-hover flex flex-col gap-3.5 px-4 py-4 transition-colors hover:bg-canvas/60 sm:flex-row sm:items-center sm:justify-between md:gap-4 md:px-5 md:py-5"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line-subtle bg-canvas">
                          <FallbackImage
                            src={college.logoUrl}
                            alt={`${college.name} logo`}
                            className="h-9 w-9 object-contain"
                            fallback={
                              <span className="font-display text-xs font-bold text-navy">
                                {getCollegeInitials(college.name, college.shortName)}
                              </span>
                            }
                          />
                        </div>

                        <div className="min-w-0">
                          <Link
                            to={`/colleges/${encodeURIComponent(college.slug)}`}
                            className="inline-flex min-h-[44px] items-center font-display text-base leading-snug font-bold text-ink hover:text-gold-hover md:inline md:min-h-0"
                          >
                            {college.name}
                          </Link>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                            {locationText && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                                {locationText}
                              </span>
                            )}
                            {college.bestRank !== null && (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Trophy className="h-3.5 w-3.5 text-gold-hover" aria-hidden="true" />
                                #{college.bestRank} {college.bestRankLabel}
                              </span>
                            )}
                            {user && college.minFee !== null && (
                              <span className="tabular-nums">
                                From {formatInr(college.minFee)} / yr
                              </span>
                            )}
                          </div>

                          {college.courseNames.length > 0 && (
                            <p className="mt-1.5 truncate text-xs text-ink-subtle">
                              {college.courseNames.slice(0, 4).join(' · ')}
                              {college.courseNames.length > 4
                                ? ` +${college.courseNames.length - 4}`
                                : ''}
                            </p>
                          )}
                        </div>
                      </div>

                      <Link
                        to={`/colleges/${encodeURIComponent(college.slug)}`}
                        className="inline-flex min-h-[44px] w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy transition-colors hover:bg-gold-hover md:min-h-0"
                      >
                        View
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
}
