import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bookmark,
  Briefcase,
  Check,
  Clock,
  FlaskConical,
  HeartPulse,
  MapPin,
  Search,
  Star,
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
  return Wrench;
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
    if (!activeStream || !courseParam) {
      // Default to first course if none specified
      return activeStream?.courses[0] ?? null;
    }
    return (
      activeStream.courses.find(
        (course) =>
          course.slug.toLowerCase() === courseParam ||
          course.id.toLowerCase() === courseParam,
      ) ?? activeStream.courses[0] ?? null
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

  const filteredColleges = useMemo(() => {
    if (!activeCourse) return [];
    return activeCourse.colleges;
  }, [activeCourse]);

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
    const stream = catalog.streams.find((s) => s.slug === slug || s.id === slug);
    const firstCourse = stream?.courses[0]?.slug ?? '';
    const next = new URLSearchParams();
    next.set('stream', slug);
    if (firstCourse) {
      next.set('course', firstCourse);
    }
    setSearchParams(next, { replace: true });
    setSearchQuery('');
  };

  const selectCourse = (streamSlug: string, courseSlug: string) => {
    const next = new URLSearchParams();
    next.set('stream', streamSlug);
    next.set('course', courseSlug);
    setSearchQuery('');
    setScrollToResults(true);
    setSearchParams(next, { replace: true });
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

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-7rem)] w-full max-w-7xl flex-col px-5 pb-12 pt-6 md:px-8 md:pt-8">
      {/* Header section matching reference image */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold tracking-[0.2em] text-[#C05833] uppercase">
            Match your ambition
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Courses &amp; matching <span className="text-[#C05833] italic">colleges.</span>
          </h1>
          <p className="mt-2 font-sans text-sm leading-relaxed text-[#404947] sm:text-base">
            Select a stream and course to explore colleges offering it.
          </p>
        </div>

        <Link
          to="/counselling"
          className="ap-card-hover group flex items-center justify-between gap-4 rounded-2xl border border-[#DBE5E2] bg-white p-4 shadow-[0_12px_32px_rgba(15,76,69,0.06)] transition-all duration-300 hover:border-[#0F4C45] lg:w-[320px]"
        >
          <div className="flex items-center gap-3.5">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#FFEDE8] text-[#C05833]">
              <Wrench className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-sans text-xs font-semibold text-ink">Not sure where to start?</p>
              <p className="font-sans text-xs font-medium text-[#C05833]">Talk to a counsellor →</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#C05833] transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>

      {catalog.errors.length > 0 && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink"
        >
          Some course data could not be loaded ({catalog.errors.join(', ')}). Check your Supabase connection and access policies.
        </div>
      )}

      {/* Stream filter & Search bar */}
      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#DBE5E2] bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div
          className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 sm:pb-0"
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
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 font-sans text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#0F4C45] text-white shadow-sm'
                    : 'bg-[#F7FAF9] text-[#404947] hover:bg-[#EFF5F3] hover:text-ink'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-[#C05833]' : 'text-[#707977]'}`}
                  aria-hidden="true"
                />
                <span>{stream.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-[#DBE5E2]/60 text-[#404947]'
                  }`}
                >
                  {stream.courses.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex min-w-0 items-center gap-3 sm:w-auto sm:shrink-0">
          <label className="relative min-w-0 flex-1 sm:w-60 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707977]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search courses..."
              aria-label="Search courses"
              className="h-11 w-full rounded-full border border-[#DBE5E2] bg-[#F7FAF9] py-2 pl-10 pr-4 font-sans text-xs text-ink placeholder:text-[#707977] focus:border-[#0F4C45] focus:bg-white focus:outline-none"
            />
          </label>
          <div
            className="flex shrink-0 rounded-full bg-[#F7FAF9] p-1 border border-[#DBE5E2]"
            role="group"
            aria-label="Filter by degree level"
          >
            {LEVEL_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={levelFilter === filter.value}
                onClick={() => setLevelFilter(filter.value)}
                className={`min-h-9 rounded-full px-3.5 font-sans text-xs font-semibold transition-all ${
                  levelFilter === filter.value
                    ? 'bg-[#0F4C45] text-white shadow-sm'
                    : 'text-[#404947] hover:text-ink'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Two-column layout matching reference image */}
      <div className="mt-8 grid flex-1 items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* Left column: Choose your course */}
        <section
          aria-labelledby="course-picker-heading"
          className="overflow-hidden rounded-2xl border border-[#DBE5E2] bg-white shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#DBE5E2] px-5 py-4">
            <div>
              <h2
                id="course-picker-heading"
                className="font-display text-lg font-bold text-ink"
              >
                Choose your course
              </h2>
              <p className="mt-0.5 font-sans text-xs text-[#707977]">
                Select a course to see colleges.
              </p>
            </div>
            <span className="rounded-full bg-[#F7FAF9] px-3 py-1 font-mono text-xs font-semibold text-[#404947] tabular-nums border border-[#DBE5E2]">
              {visibleCourses.length} courses
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-20 animate-pulse rounded-xl bg-[#F7FAF9]"
                />
              ))}
            </div>
          ) : !activeStream || visibleCourses.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="font-sans text-sm font-semibold text-ink">
                {activeStream ? 'No courses match your filters' : 'No courses available'}
              </p>
              <p className="mt-1 font-sans text-xs text-[#707977]">
                {!catalog.configured
                  ? 'Connect Supabase to load published courses.'
                  : 'Try another stream, degree level, or search.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 p-4">
              {visibleCourses.map((course) => {
                const isSelected = activeCourse?.id === course.id;
                const level = course.level || getCourseLevel(course);
                return (
                  <button
                    key={course.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => selectCourse(activeStream.slug, course.slug)}
                    className={`ap-card-hover w-full rounded-2xl border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-2 border-[#C05833] bg-[#FFEDE8] shadow-sm'
                        : 'border-[#DBE5E2] bg-white hover:border-[#0F4C45]/40 hover:bg-[#F7FAF9]'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block break-words font-display text-base font-bold leading-snug text-ink">
                          {course.name}
                        </span>
                      </span>
                      <span
                        className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors ${
                          isSelected ? 'bg-[#C05833] text-white' : 'bg-[#F7FAF9] text-[#707977] border border-[#DBE5E2]'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <ArrowRight className="h-4 w-4" />
                        )}
                      </span>
                    </span>
                    <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-sans text-xs text-[#707977]">
                      {level && (
                        <span className="inline-flex items-center gap-1">
                          <Award className="h-3.5 w-3.5 text-[#C05833]" aria-hidden="true" />
                          {level}
                        </span>
                      )}
                      {course.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#707977]" aria-hidden="true" />
                          {course.duration}
                        </span>
                      )}
                      <span className="font-semibold text-ink tabular-nums">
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

        {/* Right column: Your matches / Matching colleges */}
        <section
          ref={resultsRef}
          aria-labelledby="matching-colleges-heading"
          className="flex flex-col overflow-hidden rounded-2xl border border-[#DBE5E2] bg-white shadow-sm scroll-mt-32"
        >
          {!activeCourse ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-[#FFEDE8] text-[#C05833]">
                <Search className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2
                id="matching-colleges-heading"
                className="mt-4 font-display text-xl font-bold text-ink"
              >
                Your college matches will appear here
              </h2>
              <p className="mt-2 max-w-sm font-sans text-sm leading-relaxed text-[#707977]">
                Choose a course to see the colleges that offer it, with locations and available student ratings.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-[#DBE5E2] px-6 py-5 bg-[#F7FAF9]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs font-semibold tracking-[0.2em] text-[#C05833] uppercase">
                      Your matches
                    </p>
                    <h2
                      id="matching-colleges-heading"
                      className="mt-1.5 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl"
                    >
                      {activeCourse.name}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#DBE5E2] bg-white px-3.5 py-1.5 font-mono text-xs font-semibold text-ink tabular-nums shadow-xs">
                    {filteredColleges.length} {filteredColleges.length === 1 ? 'college' : 'colleges'}
                  </span>
                </div>
              </div>

              {activeCourse.colleges.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                  <h3 className="font-display text-lg font-bold text-ink">
                    No colleges are listed for this course yet
                  </h3>
                  <p className="mt-2 font-sans text-sm text-[#707977]">
                    Choose another course in {activeStream?.name}.
                  </p>
                </div>
              ) : (
                <div className="p-6">
                  <ul className="space-y-4">
                    {filteredColleges.map((college, index) => {
                      const locationText = [college.city, college.state]
                        .filter(Boolean)
                        .join(', ');
                      const rankNum = String(index + 1).padStart(2, '0');

                      return (
                        <li
                          key={college.id}
                          className="ap-card-hover flex items-center justify-between gap-4 rounded-2xl border border-[#DBE5E2] bg-white p-5 shadow-[0_10px_30px_rgba(15,76,69,0.04)] transition-all duration-300 hover:border-[#0F4C45]"
                        >
                          <div className="flex min-w-0 items-center gap-5">
                            <span className="font-mono text-base font-bold text-[#707977] tabular-nums shrink-0">
                              {rankNum}
                            </span>
                            <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#DBE5E2] bg-[#F7FAF9]">
                              <FallbackImage
                                src={college.logoUrl}
                                alt={`${college.name} logo`}
                                className="h-8 w-8 object-contain"
                                fallback={
                                  <span className="font-display text-xs font-bold text-[#0F4C45]">
                                    {getCollegeInitials(college.name, college.shortName)}
                                  </span>
                                }
                              />
                            </div>
                            <div className="min-w-0">
                              <h3 className="truncate font-display text-base font-bold text-ink">
                                {college.name}
                              </h3>
                              {locationText && (
                                <p className="mt-1 flex items-center gap-1.5 font-sans text-xs text-[#707977]">
                                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C05833]" aria-hidden="true" />
                                  <span className="truncate">{locationText}</span>
                                </p>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEDE8] px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#C05833]">
                                  <Star className="h-3 w-3 fill-current text-[#C05833]" aria-hidden="true" />
                                  8.7 student rating
                                </span>
                              </div>
                            </div>
                          </div>

                          <Link
                            to={`/colleges/${encodeURIComponent(college.slug)}`}
                            className="grid size-10 shrink-0 place-items-center rounded-full border border-[#DBE5E2] bg-[#F7FAF9] text-[#141D1C] transition-colors hover:border-[#0F4C45] hover:bg-[#0F4C45] hover:text-white"
                            aria-label={`View ${college.name}`}
                          >
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Footer info bar matching reference image */}
                  <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#DBE5E2] bg-[#F7FAF9] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-center gap-2 font-sans text-xs font-semibold text-[#0F4C45]">
                      <Check className="h-4 w-4 text-[#0F4C45]" aria-hidden="true" />
                      Transparent, student-first recommendations
                    </p>
                    <Link
                      to="/compare"
                      className="inline-flex items-center gap-1.5 font-sans text-xs font-bold text-[#C05833] hover:text-[#E17049]"
                    >
                      Compare colleges <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
