import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  Briefcase,
  Check,
  Clock,
  FlaskConical,
  HeartPulse,
  MapPin,
  Search,
  Trophy,
  Wrench,
} from 'lucide-react';
import { FallbackImage } from '../../components/FallbackImage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchCoursesCatalog,
  fetchSavedCollegeIds,
  getCollegeInitials,
  toggleSavedCollege,
  type CollegeSummaryItem,
  type CourseCatalogItem,
  type CoursesCatalogData,
} from '../../lib/catalogData';
import { getCompareSlugs } from '../../lib/compareStore';

type LevelFilter = 'all' | 'UG' | 'PG';
type CollegeSort = 'recommended' | 'name' | 'rank';

const LEVEL_FILTERS: { value: LevelFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'UG', label: 'UG' },
  { value: 'PG', label: 'PG' },
];

function getStreamIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('eng') || lower.includes('tech')) return Wrench;
  if (lower.includes('med') || lower.includes('health') || lower.includes('mbbs')) {
    return HeartPulse;
  }
  if (lower.includes('manage') || lower.includes('mba') || lower.includes('comm')) {
    return Briefcase;
  }
  if (lower.includes('pharm') || lower.includes('sci')) return FlaskConical;
  return BookOpen;
}

function getCourseLevel(course: CourseCatalogItem): Exclude<LevelFilter, 'all'> | null {
  const value = `${course.level} ${course.name} ${course.shortName}`.toLowerCase();
  if (/\b(ug|undergraduate|bachelor|b\.?tech|b\.?e\.?|b\.?pharm|mbbs)\b/.test(value)) {
    return 'UG';
  }
  if (/\b(pg|postgraduate|master|m\.?tech|m\.?e\.?|m\.?pharm|mba|md|ms)\b/.test(value)) {
    return 'PG';
  }
  return null;
}

function sortColleges(colleges: CollegeSummaryItem[], sort: CollegeSort) {
  const result = [...colleges];
  if (sort === 'name') {
    return result.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sort === 'rank') {
    return result.sort((a, b) => {
      if (a.bestRank === null) return b.bestRank === null ? a.name.localeCompare(b.name) : 1;
      if (b.bestRank === null) return -1;
      return a.bestRank - b.bestRank;
    });
  }
  return result;
}

export function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<CoursesCatalogData>({
    configured: false,
    streams: [],
    errors: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [selectedCity, setSelectedCity] = useState('');
  const [sort, setSort] = useState<CollegeSort>('recommended');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const [compareSlugs] = useState<string[]>(() => getCompareSlugs());
  const [scrollToResults, setScrollToResults] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCoursesCatalog()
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
  }, []);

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

  const streamParam = searchParams.get('stream')?.trim().toLowerCase() ?? '';
  const courseParam = searchParams.get('course')?.trim().toLowerCase() ?? '';

  const activeStream = useMemo(() => {
    if (catalog.streams.length === 0) return null;
    if (streamParam) {
      const found = catalog.streams.find(
        (stream) =>
          stream.slug.toLowerCase() === streamParam ||
          stream.id.toLowerCase() === streamParam,
      );
      if (found) return found;
    }
    return catalog.streams[0];
  }, [catalog.streams, streamParam]);

  const activeCourse = useMemo(() => {
    if (!activeStream || !courseParam) return null;
    return (
      activeStream.courses.find(
        (course) =>
          course.slug.toLowerCase() === courseParam ||
          course.id.toLowerCase() === courseParam,
      ) ?? null
    );
  }, [activeStream, courseParam]);

  const visibleCourses = useMemo(() => {
    if (!activeStream) return [];
    const query = searchQuery.trim().toLowerCase();
    return activeStream.courses.filter((course) => {
      const matchesLevel =
        levelFilter === 'all' || getCourseLevel(course) === levelFilter;
      const matchesSearch =
        !query ||
        [course.name, course.shortName, course.level, course.duration]
          .join(' ')
          .toLowerCase()
          .includes(query);
      return matchesLevel && matchesSearch;
    });
  }, [activeStream, levelFilter, searchQuery]);

  const availableCities = useMemo(
    () =>
      Array.from(
        new Set((activeCourse?.colleges ?? []).map((college) => college.city).filter(Boolean)),
      ).sort((a, b) => a.localeCompare(b)),
    [activeCourse],
  );

  const filteredColleges = useMemo(() => {
    if (!activeCourse) return [];
    const query = searchQuery.trim().toLowerCase();
    const matching = activeCourse.colleges.filter((college) => {
      const matchesCity = !selectedCity || college.city === selectedCity;
      const matchesSearch =
        !query ||
        [college.name, college.city, college.state].join(' ').toLowerCase().includes(query);
      return matchesCity && matchesSearch;
    });
    return sortColleges(matching, sort);
  }, [activeCourse, searchQuery, selectedCity, sort]);

  useEffect(() => {
    if (!scrollToResults || !activeCourse || isLoading) return;
    setScrollToResults(false);
    if (window.matchMedia('(min-width: 1024px)').matches) return;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    resultsRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [activeCourse, isLoading, scrollToResults]);

  const returnTo = `${location.pathname}${location.search}${location.hash}`;

  const selectStream = (slug: string) => {
    const next = new URLSearchParams();
    next.set('stream', slug);
    setSearchParams(next, { replace: true });
    setSelectedCity('');
    setSearchQuery('');
  };

  const selectCourse = (streamSlug: string, courseSlug: string) => {
    const next = new URLSearchParams();
    next.set('stream', streamSlug);
    next.set('course', courseSlug);
    setSelectedCity('');
    setSearchQuery('');
    setScrollToResults(true);
    setSearchParams(next, { replace: true });
  };

  const clearCourseSelection = () => {
    if (!activeStream) return;
    const next = new URLSearchParams();
    next.set('stream', activeStream.slug);
    setSearchParams(next, { replace: true });
    setSelectedCity('');
    setSearchQuery('');
  };

  const handleSave = async (college: CollegeSummaryItem) => {
    if (!user) {
      navigate('/login', { state: { from: returnTo } });
      return;
    }
    if (savingIds.includes(college.id)) return;

    const isSaved = savedIds.includes(college.id);
    setSavingIds((ids) => [...ids, college.id]);
    try {
      const result = await toggleSavedCollege(user.id, college.id, isSaved);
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

  const clearResultFilters = () => {
    setSelectedCity('');
    setSearchQuery('');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-7rem)] w-full max-w-7xl flex-col px-4 pb-5 md:px-6">
      <div className="sticky top-[112px] z-30 -mx-4 bg-canvas/95 px-4 pb-3 pt-4 backdrop-blur-md md:-mx-6 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
              Courses &amp; matching colleges
            </h1>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              Select a stream and course to explore colleges offering it.
            </p>
          </div>
          {activeCourse && activeStream && (
            <div className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-medium text-ink-muted sm:flex">
              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>{activeStream.name}</span>
              <span aria-hidden="true">·</span>
              <span className="max-w-40 truncate">{activeCourse.shortName}</span>
              <span className="text-ink-subtle">·</span>
              <span className="tabular-nums">{activeCourse.colleges.length} colleges</span>
            </div>
          )}
        </div>

        {catalog.errors.length > 0 && (
          <div
            role="status"
            className="mt-3 rounded-xl border border-gold-border bg-gold-soft px-4 py-2.5 text-xs text-ink"
          >
            Some course data could not be loaded ({catalog.errors.join(', ')}). Check your Supabase connection and access policies.
          </div>
        )}

        <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-line bg-white p-2 sm:flex-row sm:items-center">
          <div
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
            role="group"
            aria-label="Select a stream"
          >
            {catalog.streams.map((stream) => {
              const Icon = getStreamIcon(stream.name);
              const isActive = activeStream?.id === stream.id;
              return (
                <button
                  key={stream.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => selectStream(stream.slug)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold transition-colors sm:px-3.5 ${
                    isActive
                      ? 'bg-navy text-white'
                      : 'text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${isActive ? 'text-gold' : 'text-ink-subtle'}`}
                    aria-hidden="true"
                  />
                  <span>{stream.name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      isActive ? 'bg-white/15 text-white' : 'bg-canvas text-ink-muted'
                    }`}
                  >
                    {stream.courses.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex min-w-0 items-center gap-2 sm:w-auto sm:shrink-0">
            <label className="relative min-w-0 flex-1 sm:w-56 sm:flex-none lg:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSelectedCity('');
                }}
                placeholder={activeCourse ? 'Search colleges or cities...' : 'Search courses...'}
                aria-label={activeCourse ? 'Search matching colleges' : 'Search courses'}
                className="h-10 w-full rounded-full border border-line bg-canvas/70 py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none"
              />
            </label>
            <div
              className="flex shrink-0 rounded-full bg-canvas p-1"
              role="group"
              aria-label="Filter by degree level"
            >
              {LEVEL_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={levelFilter === filter.value}
                  onClick={() => setLevelFilter(filter.value)}
                  className={`min-h-8 rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                    levelFilter === filter.value
                      ? 'bg-navy text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-1 grid flex-1 items-start gap-4 lg:min-h-0 lg:grid-cols-[minmax(245px,0.78fr)_minmax(0,1.55fr)]">
        <section
          aria-labelledby="course-picker-heading"
          className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-line-subtle px-4 py-3.5">
            <div>
              <h2
                id="course-picker-heading"
                className="font-display text-base font-bold text-ink"
              >
                Choose your course
              </h2>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Select a course to see colleges.
              </p>
            </div>
            <span className="rounded-full bg-canvas px-2.5 py-1 text-[10px] font-semibold text-ink-muted tabular-nums">
              {visibleCourses.length} courses
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[68px] animate-pulse rounded-xl bg-canvas"
                />
              ))}
            </div>
          ) : !activeStream || visibleCourses.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-semibold text-ink">
                {activeStream ? 'No courses match your filters' : 'No courses available'}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {!catalog.configured
                  ? 'Connect Supabase to load published courses.'
                  : 'Try another stream, degree level, or search.'}
              </p>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setLevelFilter('all');
                  }}
                  className="mt-3 text-xs font-semibold text-navy underline underline-offset-2"
                >
                  Reset course filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2 p-3">
              {visibleCourses.map((course) => {
                const isSelected = activeCourse?.id === course.id;
                const level = course.level || getCourseLevel(course);
                return (
                  <button
                    key={course.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => selectCourse(activeStream.slug, course.slug)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-navy bg-[#eef2fb] ring-1 ring-navy'
                        : 'border-line bg-white hover:border-navy/35 hover:bg-[#fcfcfb]'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-semibold leading-snug text-ink">
                          {course.name}
                        </span>
                        {course.name !== course.shortName && (
                          <span className="mt-0.5 block text-[11px] text-ink-muted">
                            {course.shortName}
                          </span>
                        )}
                      </span>
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-full ${
                          isSelected ? 'bg-navy text-white' : 'bg-canvas text-ink-muted'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-ink-muted">
                      {level && (
                        <span className="inline-flex items-center gap-1">
                          <Award className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
                          {level}
                        </span>
                      )}
                      {course.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
                          {course.duration}
                        </span>
                      )}
                      <span className="font-medium tabular-nums">
                        {course.colleges.length}{' '}
                        {course.colleges.length === 1 ? 'college' : 'colleges'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section
          ref={resultsRef}
          aria-labelledby="matching-colleges-heading"
          className="flex h-[72vh] min-h-[380px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xs scroll-mt-36 md:scroll-mt-32 lg:h-[calc(100dvh-17rem)] lg:min-h-[400px] lg:max-h-[760px]"
        >
          {!activeCourse ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-gold-soft text-gold-hover">
                <Search className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2
                id="matching-colleges-heading"
                className="mt-4 font-display text-lg font-bold text-ink"
              >
                Your college matches will appear here
              </h2>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-muted">
                Choose a course to see the colleges that offer it, with locations and available rankings.
              </p>
            </div>
          ) : (
            <>
              <div className="shrink-0 border-b border-line bg-[#f7f8fa] p-4 md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold tracking-wider text-ink-subtle uppercase">
                      Matching colleges
                    </p>
                    <h2
                      id="matching-colleges-heading"
                      className="mt-1 font-display text-base font-bold leading-snug text-ink sm:text-lg"
                    >
                      Colleges offering {activeCourse.name}
                    </h2>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      These colleges offer the course you selected.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-gold-border bg-gold-soft px-2.5 py-1 text-[10px] font-semibold text-ink tabular-nums">
                    {filteredColleges.length} matching
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Selected filters">
                  <span className="rounded-full bg-navy px-2.5 py-1 text-[10px] font-semibold text-white">
                    {activeStream?.name}
                  </span>
                  <span className="max-w-full truncate rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold text-ink">
                    {activeCourse.name}
                  </span>
                  <button
                    type="button"
                    onClick={clearCourseSelection}
                    className="ml-auto min-h-8 px-2 text-[10px] font-semibold text-ink-muted underline decoration-ink-muted/40 underline-offset-2 hover:text-ink"
                  >
                    Clear selection
                  </button>
                </div>

                <div className="mt-3 flex flex-col gap-2 border-t border-line-subtle pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div
                    className="flex min-w-0 gap-1.5 overflow-x-auto pb-0.5"
                    role="group"
                    aria-label="Filter matching colleges by city"
                  >
                    <button
                      type="button"
                      aria-pressed={!selectedCity}
                      onClick={() => setSelectedCity('')}
                      className={`min-h-7 shrink-0 rounded-full px-2.5 text-[10px] font-semibold ${
                        !selectedCity
                          ? 'bg-navy text-white'
                          : 'bg-white text-ink-muted ring-1 ring-line hover:text-ink'
                      }`}
                    >
                      All cities
                    </button>
                    {availableCities.map((city) => (
                      <button
                        key={city}
                        type="button"
                        aria-pressed={selectedCity === city}
                        onClick={() => setSelectedCity(city)}
                        className={`min-h-7 shrink-0 rounded-full px-2.5 text-[10px] font-semibold ${
                          selectedCity === city
                            ? 'bg-navy text-white'
                            : 'bg-white text-ink-muted ring-1 ring-line hover:text-ink'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                  <label className="flex shrink-0 items-center gap-1.5 text-[10px] font-medium text-ink-muted">
                    Sort
                    <select
                      value={sort}
                      onChange={(event) => setSort(event.target.value as CollegeSort)}
                      className="h-8 rounded-full border border-line bg-white px-2.5 text-[10px] font-semibold text-ink focus:border-navy focus:outline-none"
                    >
                      <option value="recommended">Recommended</option>
                      <option value="name">Name A–Z</option>
                      <option value="rank">Best rank</option>
                    </select>
                  </label>
                </div>
              </div>

              {activeCourse.colleges.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
                  <h3 className="font-display text-base font-bold text-ink">
                    No colleges are listed for this course yet
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    Choose another course in {activeStream?.name}.
                  </p>
                  <button
                    type="button"
                    onClick={clearCourseSelection}
                    className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-hover"
                  >
                    Choose another course
                  </button>
                </div>
              ) : filteredColleges.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
                  <h3 className="font-display text-base font-bold text-ink">
                    No colleges match these filters
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    Clear the search or city filter to see all course matches.
                  </p>
                  <button
                    type="button"
                    onClick={clearResultFilters}
                    className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-line bg-white px-4 text-xs font-semibold text-ink hover:bg-canvas"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div
                  role="region"
                  aria-label={`Results: colleges offering ${activeCourse.name}`}
                  tabIndex={0}
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold md:p-4"
                >
                  <ul className="space-y-2.5">
                    {filteredColleges.map((college) => {
                      const locationText = [college.city, college.state]
                        .filter(Boolean)
                        .join(', ');
                      const isSaved = savedIds.includes(college.id);
                      const isSaving = savingIds.includes(college.id);
                      const isCompared = compareSlugs.includes(college.slug);
                      const compareHref = isCompared
                        ? '/compare'
                        : `/compare?add=${encodeURIComponent(college.slug)}`;

                      return (
                        <li
                          key={college.id}
                          className="rounded-xl border border-line bg-white p-3 transition-colors hover:border-navy/25 hover:bg-[#fcfcfb] sm:p-3.5"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-line-subtle bg-canvas">
                              <FallbackImage
                                src={college.logoUrl}
                                alt={`${college.name} logo`}
                                className="h-8 w-8 object-contain"
                                fallback={
                                  <span className="font-display text-[10px] font-bold text-navy">
                                    {getCollegeInitials(college.name, college.shortName)}
                                  </span>
                                }
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-1.5">
                                <h3 className="min-w-0 break-words font-display text-sm font-bold leading-snug text-ink">
                                  {college.name}
                                </h3>
                                {college.bestRank !== null && (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eef2ff] px-2 py-1 text-[9px] font-semibold text-[#334155]">
                                    <Trophy className="h-3 w-3 text-gold-hover" aria-hidden="true" />
                                    {college.bestRankLabel} #{college.bestRank}
                                  </span>
                                )}
                              </div>
                              {locationText && (
                                <p className="mt-1 flex items-center gap-1 text-[10px] text-ink-muted">
                                  <MapPin className="h-3 w-3 shrink-0 text-ink-subtle" aria-hidden="true" />
                                  <span className="truncate">{locationText}</span>
                                </p>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[9px] font-semibold text-ink">
                                  Offers {activeCourse.shortName}
                                </span>
                                {college.accreditation && (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-800">
                                    {college.accreditation}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-2.5">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => void handleSave(college)}
                                className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-[10px] font-semibold transition-colors disabled:opacity-60 ${
                                  isSaved
                                    ? 'border-navy bg-navy text-white'
                                    : 'border-line bg-white text-ink-muted hover:bg-canvas hover:text-ink'
                                }`}
                              >
                                <Bookmark
                                  className="h-3 w-3"
                                  fill={isSaved ? 'currentColor' : 'none'}
                                  aria-hidden="true"
                                />
                                {isSaving ? 'Saving…' : isSaved ? 'Saved' : 'Save'}
                              </button>
                              <Link
                                to={compareHref}
                                className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-[10px] font-semibold transition-colors ${
                                  isCompared
                                    ? 'border-navy bg-[#eef2fb] text-navy'
                                    : 'border-line bg-white text-ink-muted hover:bg-canvas hover:text-ink'
                                }`}
                              >
                                <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                                {isCompared ? 'In compare' : 'Compare'}
                              </Link>
                            </div>
                            <Link
                              to={`/colleges/${encodeURIComponent(college.slug)}`}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-gold px-3 text-[10px] font-bold text-navy transition-colors hover:bg-gold-hover"
                            >
                              View college
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
