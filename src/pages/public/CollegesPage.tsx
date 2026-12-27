import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Check,
  ChevronDown,
  Lock,
  MapPin,
  Search,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react';
import { FallbackImage } from '../../components/FallbackImage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchCollegesCatalog,
  fetchSavedCollegeIds,
  getCollegeInitials,
  toggleSavedCollege,
  type CollegeSummaryItem,
  type CollegesCatalogData,
} from '../../lib/catalogData';
import { formatInr } from '../../lib/media';

interface FilterOption {
  value: string;
  label: string;
}

type CollegeSort = 'recommended' | 'name' | 'rank' | 'fee';

const RANK_OPTIONS: FilterOption[] = [
  { value: '', label: 'Any rank' },
  { value: '10', label: 'Top 10' },
  { value: '25', label: 'Top 25' },
  { value: '50', label: 'Top 50' },
  { value: '100', label: 'Top 100' },
];

function FilterSelect({
  id,
  label,
  value,
  options,
  onChange,
  width,
}: {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  width: number;
}) {
  return (
    <div
      className="flex shrink-0 items-center gap-1.5"
      style={{ width }}
    >
      <label htmlFor={id} className="shrink-0 text-xs font-medium text-[#374151]">
        {label}
      </label>
      <div className="relative min-w-0 flex-1">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-6 w-full appearance-none rounded-full border border-[#d9d9df] bg-[#f5f4f5] px-2.5 pr-6 text-xs font-medium text-[#171717] outline-none transition-colors hover:border-[#b8bdc7] focus:border-[#101c2b] focus:ring-1 focus:ring-[#101c2b]/15"
        >
          {options.map((option) => (
            <option key={`${id}-${option.value || 'all'}`} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#64748b]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function sortColleges(colleges: CollegeSummaryItem[], sort: CollegeSort) {
  const sorted = [...colleges];
  if (sort === 'name') {
    return sorted.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sort === 'rank') {
    return sorted.sort((a, b) => {
      if (a.bestRank === null) return b.bestRank === null ? a.name.localeCompare(b.name) : 1;
      if (b.bestRank === null) return -1;
      return a.bestRank - b.bestRank;
    });
  }
  if (sort === 'fee') {
    return sorted.sort((a, b) => {
      if (a.minFee === null) return b.minFee === null ? a.name.localeCompare(b.name) : 1;
      if (b.minFee === null) return -1;
      return a.minFee - b.minFee;
    });
  }
  return sorted;
}

export function CollegesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(searchParams.get('q') ?? '');
  const [sortBy, setSortBy] = useState<CollegeSort>('recommended');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savingIds, setSavingIds] = useState<string[]>([]);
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
        if (!cancelled) {
          setIsLoading(false);
          toast.error('Unable to load colleges. Check your connection and try again.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, toast]);

  useEffect(() => {
    setSearchDraft(q);
  }, [q]);

  const updateParam = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(searchParams);
      if (value.trim()) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      if (key === 'state') next.delete('city');
      if (key === 'stream') next.delete('course');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    if (searchDraft === q) return;
    const timeout = window.setTimeout(() => updateParam('q', searchDraft), 250);
    return () => window.clearTimeout(timeout);
  }, [q, searchDraft, updateParam]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileFiltersOpen]);

  useEffect(() => {
    if (!user) {
      setSavedIds([]);
      return;
    }

    let cancelled = false;
    fetchSavedCollegeIds(user.id)
      .then(({ ids, error }) => {
        if (cancelled) return;
        if (error) {
          toast.error(error);
          return;
        }
        setSavedIds(ids);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(
            error instanceof Error ? error.message : 'Unable to load saved colleges.',
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [toast, user]);

  const selectedStream = useMemo(
    () =>
      catalog.streams.find(
        (stream) => stream.slug === streamParam || stream.id === streamParam,
      ) ??
      (streamParam.toLowerCase() === 'pharmacy'
        ? { id: 'pharmacy', slug: 'pharmacy', name: 'Pharmacy' }
        : null),
    [catalog.streams, streamParam],
  );

  const availableCourses = useMemo(() => {
    if (!selectedStream) return catalog.courses;
    if (
      selectedStream.slug === 'pharmacy' &&
      !catalog.streams.some((stream) => stream.slug === 'pharmacy')
    ) {
      return catalog.courses.filter((course) => /pharm/i.test(course.name));
    }
    return catalog.courses.filter(
      (course) => !course.streamId || course.streamId === selectedStream.id,
    );
  }, [catalog.courses, catalog.streams, selectedStream]);

  const availableCities = useMemo(() => {
    if (!stateParam) return catalog.cities;
    const selectedState = catalog.states.find(
      (state) => state.slug === stateParam || state.id === stateParam,
    );
    if (!selectedState) return catalog.cities;
    return catalog.cities.filter(
      (city) => !city.stateId || city.stateId === selectedState.id,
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

      if (
        streamParam &&
        !college.streamSlugs.includes(streamParam) &&
        !college.streamIds.includes(streamParam) &&
        !(
          streamParam.toLowerCase() === 'pharmacy' &&
          college.courseNames.some((courseName) => /pharm/i.test(courseName))
        )
      ) {
        return false;
      }

      if (
        courseParam &&
        !college.courseSlugs.includes(courseParam) &&
        !college.courseIds.includes(courseParam)
      ) {
        return false;
      }

      if (stateParam) {
        const matchesState =
          college.stateSlug === stateParam ||
          college.state.toLowerCase() === stateParam.toLowerCase();
        if (!matchesState) return false;
      }

      if (cityParam) {
        const matchesCity =
          college.citySlug === cityParam ||
          college.city.toLowerCase() === cityParam.toLowerCase();
        if (!matchesCity) return false;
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

  const sortedColleges = useMemo(
    () => sortColleges(filteredColleges, sortBy),
    [filteredColleges, sortBy],
  );

  const streamOptions = useMemo(() => {
    const options = catalog.streams.map((stream) => ({
        ...stream,
        collegeCount: catalog.colleges.filter(
          (college) =>
            college.streamIds.includes(stream.id) ||
            college.streamSlugs.includes(stream.slug),
        ).length,
      }));
    if (!options.some((stream) => stream.slug.toLowerCase() === 'pharmacy')) {
      options.push({
        id: 'pharmacy',
        slug: 'pharmacy',
        name: 'Pharmacy',
        collegeCount: catalog.colleges.filter((college) =>
          college.courseNames.some((courseName) => /pharm/i.test(courseName)),
        ).length,
      });
    }
    return options;
  }, [catalog.colleges, catalog.streams]);

  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const hasActiveFilters = Boolean(
    q ||
      streamParam ||
      courseParam ||
      stateParam ||
      cityParam ||
      rankParam ||
      minFeeParam ||
      maxFeeParam,
  );

  const clearAllFilters = () => {
    setSearchDraft('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const removeChip = (key: string) => {
    if (key === 'fee') {
      const next = new URLSearchParams(searchParams);
      next.delete('minFee');
      next.delete('maxFee');
      setSearchParams(next, { replace: true });
      return;
    }
    if (key === 'q') setSearchDraft('');
    updateParam(key, '');
  };

  const optionLabel = (
    options: { id: string; slug: string; name: string }[],
    value: string,
    fallback: string,
  ) =>
    options.find((option) => option.slug === value || option.id === value)?.name ??
    fallback;

  const activeChips = [
    ...(q ? [{ key: 'q', label: `Search: ${q}` }] : []),
    ...(streamParam
      ? [
          {
            key: 'stream',
            label: optionLabel(streamOptions, streamParam, streamParam),
          },
        ]
      : []),
    ...(courseParam
      ? [
          {
            key: 'course',
            label: optionLabel(catalog.courses, courseParam, courseParam),
          },
        ]
      : []),
    ...(stateParam
      ? [
          {
            key: 'state',
            label: optionLabel(catalog.states, stateParam, stateParam),
          },
        ]
      : []),
    ...(cityParam
      ? [
          {
            key: 'city',
            label: optionLabel(catalog.cities, cityParam, cityParam),
          },
        ]
      : []),
    ...(rankParam
      ? [{ key: 'rank', label: `Top ${rankParam}` }]
      : []),
    ...(minFeeParam || maxFeeParam
      ? [
          {
            key: 'fee',
            label: `Fee: ${minFeeParam ? formatInr(Number(minFeeParam)) : 'Any'} – ${
              maxFeeParam ? formatInr(Number(maxFeeParam)) : 'Any'
            }`,
          },
        ]
      : []),
  ];

  const handleSave = async (college: CollegeSummaryItem) => {
    if (!user) {
      navigate('/login', { state: { from: returnTo } });
      return;
    }
    if (savingIds.includes(college.id)) return;

    const currentlySaved = savedIds.includes(college.id);
    setSavingIds((ids) => [...ids, college.id]);
    try {
      const result = await toggleSavedCollege(user.id, college.id, currentlySaved);
      if (result.error) {
        toast.error(result.error);
      } else {
        setSavedIds((ids) =>
          result.saved
            ? ids.includes(college.id) ? ids : [...ids, college.id]
            : ids.filter((id) => id !== college.id),
        );
        toast.success(result.saved ? 'College saved.' : 'College removed from saved.');
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to update saved college.',
      );
    } finally {
      setSavingIds((ids) => ids.filter((id) => id !== college.id));
    }
  };

  const filtersContent = (
    <div className="grid grid-cols-1 items-center gap-3 md:flex md:flex-wrap md:gap-x-2.5 md:gap-y-2">
      <FilterSelect
        id="filter-course"
        label="Course"
        width={260}
        value={courseParam}
        options={[
          { value: '', label: 'All courses' },
          ...availableCourses.map((course) => ({
            value: course.slug,
            label: course.name,
          })),
        ]}
        onChange={(value) => updateParam('course', value)}
      />
      <FilterSelect
        id="filter-state"
        label="State"
        width={147}
        value={stateParam}
        options={[
          { value: '', label: 'All states' },
          ...catalog.states.map((state) => ({
            value: state.slug,
            label: state.name,
          })),
        ]}
        onChange={(value) => updateParam('state', value)}
      />
      <FilterSelect
        id="filter-city"
        label="City"
        width={115}
        value={cityParam}
        options={[
          { value: '', label: 'All cities' },
          ...availableCities.map((city) => ({
            value: city.slug,
            label: city.name,
          })),
        ]}
        onChange={(value) => updateParam('city', value)}
      />
      <FilterSelect
        id="filter-rank"
        label="Rank"
        width={125}
        value={rankParam}
        options={RANK_OPTIONS}
        onChange={(value) => updateParam('rank', value)}
      />
      {user ? (
        <div className="flex min-w-0 items-center gap-1.5">
          <label className="shrink-0 text-xs font-medium text-[#374151]">
            Annual fee (INR)
          </label>
          <div className="flex items-center gap-1">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={10000}
              placeholder="Min"
              aria-label="Minimum annual fee"
              value={minFeeParam}
              onChange={(event) => updateParam('minFee', event.target.value)}
              className="h-6 w-[66px] rounded-full border border-[#d9d9df] bg-[#f5f4f5] px-2 text-xs text-[#171717] outline-none placeholder:text-[#777] focus:border-[#101c2b] focus:ring-1 focus:ring-[#101c2b]/15"
            />
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={10000}
              placeholder="Max"
              aria-label="Maximum annual fee"
              value={maxFeeParam}
              onChange={(event) => updateParam('maxFee', event.target.value)}
              className="h-6 w-[66px] rounded-full border border-[#d9d9df] bg-[#f5f4f5] px-2 text-xs text-[#171717] outline-none placeholder:text-[#777] focus:border-[#101c2b] focus:ring-1 focus:ring-[#101c2b]/15"
            />
          </div>
        </div>
      ) : (
        <div className="min-w-0">
          <Link
            to="/login"
            state={{ from: returnTo }}
            className="inline-flex h-6 items-center gap-1 rounded-full border border-[#f5ad18] bg-[#fff2dd] px-2.5 text-xs font-semibold text-[#7a4b00] transition-colors hover:bg-[#ffedc9]"
          >
            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
            Annual fee (INR)
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-full bg-[#f4f3f5]">
      <div className="mx-auto w-full max-w-[1280px] px-5 pb-10">
        <header
          className="-mx-5 flex min-h-[112px] flex-wrap items-center justify-between gap-3 border-b border-[#e5e7eb] bg-white px-5 py-4"
        >
          <div>
            <h1 className="font-display text-[34px] font-bold leading-[1.1] tracking-tight text-[#171717] sm:text-[40px]">
              Colleges
            </h1>
            <p className="mt-1.5 text-[17px] leading-6 text-[#414141] sm:text-[20px] sm:leading-7">
              Search and filter published colleges by stream, course, location, and rank.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e6f4] bg-[#f1f1fc] px-3 py-1.5 text-xs font-semibold text-[#111827]">
            <Building2 className="h-3.5 w-3.5 text-[#101c2b]" aria-hidden="true" />
            {isLoading ? 'Loading colleges' : `${catalog.colleges.length} published colleges`}
          </span>
        </header>

        {catalog.errors.length > 0 && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink"
          >
            Some college data could not be loaded ({catalog.errors.join(', ')}). Check your Supabase connection and access policies.
          </div>
        )}

        <div className="relative z-20 -mx-5 border-b border-[#e5e7eb] bg-white px-5 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div
              className="flex min-w-0 gap-1.5 overflow-x-auto pb-0.5"
              role="group"
              aria-label="Filter colleges by stream"
            >
              <button
                type="button"
                aria-pressed={!streamParam}
                onClick={() => updateParam('stream', '')}
                className={`h-[23px] shrink-0 rounded-full px-3 text-xs font-semibold transition-colors sm:px-3.5 ${
                  !streamParam
                    ? 'bg-[#101c2b] text-white shadow-sm'
                    : 'border border-[#e1e5eb] bg-[#f5f4f5] text-[#526174] hover:border-navy/30 hover:text-navy'
                }`}
              >
                All streams
              </button>
              {streamOptions.map((stream) => {
                const active = streamParam === stream.slug || streamParam === stream.id;
                return (
                  <button
                    key={stream.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateParam('stream', stream.slug)}
                    className={`h-[23px] shrink-0 rounded-full px-3 text-xs font-semibold transition-colors sm:px-3.5 ${
                      active
                        ? 'bg-[#101c2b] text-white shadow-sm'
                        : 'border border-[#e1e5eb] bg-[#f5f4f5] text-[#526174] hover:border-navy/30 hover:text-navy'
                    }`}
                  >
                    {stream.name}
                  </button>
                );
              })}
            </div>

            <div
              className="flex min-w-0 gap-2 md:shrink-0"
              style={{ width: 'min(297px, 100%)' }}
            >
              <label className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8792a2]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder="Search colleges, cities, courses..."
                  aria-label="Search colleges by name, city, course, or state"
                  className="h-[34px] w-full rounded-full border border-[#d9d9df] bg-[#f7f5f6] py-1.5 pl-8 pr-8 text-xs text-[#111827] outline-none transition-colors placeholder:text-[#727272] focus:border-[#101c2b] focus:ring-1 focus:ring-[#101c2b]/15"
                />
                {searchDraft && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchDraft('')}
                    className="absolute right-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-[#778397] transition-colors hover:bg-[#f1f3f6] hover:text-[#111827]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </label>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#dce2eb] bg-white px-3 text-xs font-semibold text-[#334155] transition-colors hover:border-navy/30 md:hidden"
                aria-label={`Open filters${activeChips.length ? `, ${activeChips.length} active` : ''}`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Filters
                {activeChips.length > 0 && (
                  <span                   className="grid size-4 place-items-center rounded-full bg-[#101c2b] text-[10px] text-white">
                    {activeChips.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="mt-3 hidden border-t border-[#e5e7eb] pt-2 md:flex md:items-center md:justify-between md:gap-4">
            <div className="min-w-0 flex-1">{filtersContent}</div>
            <p className="shrink-0 text-xs font-medium text-[#222] tabular-nums">
              Showing {sortedColleges.length} of {catalog.colleges.length} colleges
            </p>
          </div>
        </div>

        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-[70] md:hidden">
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => setMobileFiltersOpen(false)}
              className="absolute inset-0 bg-[#101c2b]/45"
            />
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-filters-title"
              className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-[#f8f9fc] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#e3e7ed] bg-white px-5 py-4">
                <div>
                  <h2
                    id="mobile-filters-title"
                    className="font-display text-lg font-bold text-[#111827]"
                  >
                    Filters
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748b]">
                    Refine colleges by course and location.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="grid size-10 place-items-center rounded-full border border-[#e1e5eb] text-[#526174] transition-colors hover:bg-[#f4f6f9]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">{filtersContent}</div>
              <div className="flex items-center gap-3 border-t border-[#e3e7ed] bg-white px-5 py-4">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="min-h-11 rounded-xl px-4 text-xs font-semibold text-[#526174] hover:bg-[#f4f6f9]"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="ml-auto inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#101c2b] px-4 text-xs font-bold text-white transition-colors hover:bg-[#1b2b40]"
                >
                  Show {filteredColleges.length} colleges
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        )}

        <div className="mt-5">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between md:hidden">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-sm font-bold text-[#111827] tabular-nums">
                {isLoading
                  ? 'Loading colleges…'
                  : `Showing ${sortedColleges.length} of ${catalog.colleges.length} colleges`}
              </p>
              {selectedStream && (
                <span                 className="inline-flex items-center gap-1 rounded-full bg-[#101c2b] px-2.5 py-1 text-[11px] font-semibold text-white">
                  <Check className="h-3 w-3 text-[#F5AD18]" aria-hidden="true" />
                  {selectedStream.name}
                </span>
              )}
            </div>
            <label className="flex shrink-0 items-center gap-2 text-xs font-medium text-[#64748b]">
              Sort by
              <span className="relative">
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value as CollegeSort)}
                  className="h-9 appearance-none rounded-xl border border-[#e1e5eb] bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-[#334155] outline-none focus:border-navy focus:ring-2 focus:ring-navy/10"
                >
                  <option value="recommended">Recommended</option>
                  <option value="name">Name A–Z</option>
                  <option value="rank">Best rank</option>
                  {user && <option value="fee">Lowest annual fee</option>}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#64748b]"
                  aria-hidden="true"
                />
              </span>
            </label>
          </div>

          {activeChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5 md:hidden">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => removeChip(chip.key)}
                  className="inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-full border border-[#dfe5ed] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#334155] transition-colors hover:border-navy/30 hover:bg-[#f4f6f9]"
                >
                  <span className="max-w-[220px] truncate">{chip.label}</span>
                  <X className="h-3 w-3 shrink-0 text-[#738094]" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-7 px-2 text-[11px] font-semibold text-[#64748b] underline decoration-[#c4ccd7] underline-offset-2 transition-colors hover:text-[#101c2b]"
              >
                Clear all
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse rounded-2xl border border-[#e5e9ef] bg-white p-4 sm:p-5"
                >
                  <div className="flex gap-4">
                    <div className="size-14 shrink-0 rounded-xl bg-[#edf0f4]" />
                    <div className="min-w-0 flex-1 space-y-3 py-1">
                      <div className="h-4 w-2/5 rounded bg-[#edf0f4]" />
                      <div className="h-3 w-1/3 rounded bg-[#edf0f4]" />
                      <div className="h-3 w-3/5 rounded bg-[#edf0f4]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : sortedColleges.length === 0 ? (
            <div className="rounded-2xl border border-[#e3e8ef] bg-white px-5 py-14 text-center shadow-[0_2px_8px_rgba(16,28,43,0.03)]">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#f1f4f8] text-[#526174]">
                <Search className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold text-[#111827]">
                {!catalog.configured
                  ? 'College discovery is not connected yet'
                  : 'No colleges match these filters'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#64748b]">
                {!catalog.configured
                  ? 'Connect your Supabase project to load published colleges.'
                  : 'Try a broader search or remove one or more filters to see more colleges.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl bg-[#101c2b] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1b2b40]"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[#e3e3e8] overflow-hidden rounded-2xl border border-[#d8d8df] bg-white">
              {sortedColleges.map((college) => {
                const locationText = [college.city, college.state]
                  .filter(Boolean)
                  .join(', ');
                const collegeStreams = Array.from(
                  new Set(
                    [...college.streamIds, ...college.streamSlugs]
                      .map((key) =>
                        streamOptions.find(
                          (stream) => stream.id === key || stream.slug === key,
                        )?.name,
                      )
                      .filter((name): name is string => Boolean(name)),
                  ),
                );
                if (
                  !collegeStreams.some((stream) => stream.toLowerCase() === 'pharmacy') &&
                  college.courseNames.some((courseName) => /pharm/i.test(courseName))
                ) {
                  collegeStreams.push('Pharmacy');
                }
                const isSaved = savedIds.includes(college.id);
                const isSaving = savingIds.includes(college.id);

                return (
                  <li key={college.id}>
                    <article className="group flex min-h-[112px] flex-col gap-3 px-3 py-4 transition-colors hover:bg-[#fdfdfd] md:flex-row md:items-center md:px-5">
                      <div className="flex min-w-0 flex-1 items-start gap-3 md:items-center">
                        <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f1eff0] md:hidden">
                          <FallbackImage
                            src={college.coverUrl || college.logoUrl}
                            alt={`${college.name} campus`}
                            className={`h-full w-full ${college.coverUrl ? 'object-cover' : 'object-contain p-1.5'}`}
                            fallback={
                              college.logoUrl ? (
                                <FallbackImage
                                  src={college.logoUrl}
                                  alt={`${college.name} logo`}
                                  className="h-10 w-10 object-contain"
                                  fallback={
                                    <span className="font-display text-xs font-semibold text-[#171717]">
                                      {getCollegeInitials(college.name, college.shortName)}
                                    </span>
                                  }
                                />
                              ) : (
                                <span className="font-display text-xs font-semibold text-[#171717]">
                                  {getCollegeInitials(college.name, college.shortName)}
                                </span>
                              )
                            }
                          />
                        </div>
                        <div className="hidden size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f1eff0] md:grid">
                          <FallbackImage
                            src={college.logoUrl}
                            alt={`${college.name} logo`}
                            className="h-9 w-9 object-contain"
                            fallback={
                              <span className="font-display text-xs font-semibold text-[#171717]">
                                {getCollegeInitials(college.name, college.shortName)}
                              </span>
                            }
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              to={`/colleges/${encodeURIComponent(college.slug)}`}
                              className="font-display text-[15px] font-semibold leading-tight text-[#171717] transition-colors hover:text-[#8b5a00]"
                            >
                              {college.name}
                            </Link>
                            {collegeStreams.slice(0, 2).map((stream) => (
                              <span
                                key={stream}
                                className="rounded-full border border-[#d8d8df] bg-[#f5f4f5] px-2 py-0.5 text-[11px] font-medium text-[#303039]"
                              >
                                {stream}
                              </span>
                            ))}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                            {locationText && (
                              <p className="flex items-center gap-1 text-[13px] text-[#424242]">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#333]" aria-hidden="true" />
                                <span>{locationText}</span>
                              </p>
                            )}
                            {college.bestRank !== null && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8b5700]">
                                <Trophy className="h-3.5 w-3.5 text-[#8b5700]" aria-hidden="true" />
                                #{college.bestRank} {college.bestRankLabel || 'Rank'}
                              </span>
                            )}
                          </div>

                          {college.courseNames.length > 0 && (
                            <p className="mt-1 max-w-[780px] truncate text-[13px] text-[#333]">
                              {college.courseNames.slice(0, 3).join(' · ')}
                              {college.courseNames.length > 3 &&
                                ` · +${college.courseNames.length - 3} more`}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="ml-auto flex w-full shrink-0 items-center justify-end gap-2 md:w-auto">
                        <button
                          type="button"
                          aria-label={
                            isSaved
                              ? `Remove ${college.name} from saved colleges`
                              : `Save ${college.name}`
                          }
                          title={isSaved ? 'Remove from saved colleges' : 'Save college'}
                          aria-pressed={isSaved}
                          disabled={isSaving}
                          onClick={() => void handleSave(college)}
                          className={`grid size-8 shrink-0 place-items-center rounded-full transition-[opacity,color,background-color] disabled:opacity-60 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 focus-visible:opacity-100 ${
                            isSaved
                              ? 'bg-[#101c2b] text-white'
                              : 'text-[#64748b] hover:bg-[#f1f1f3] hover:text-[#101c2b]'
                          }`}
                        >
                          <Bookmark
                            className="h-3.5 w-3.5"
                            fill={isSaved ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                        <Link
                          to={`/colleges/${encodeURIComponent(college.slug)}`}
                          className="inline-flex h-[33px] min-w-[93px] items-center justify-center gap-1.5 rounded-[10px] bg-[#fdae2f] px-3 text-xs font-semibold text-[#101c2b] transition-colors hover:bg-[#f5a21d]"
                        >
                          View
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
