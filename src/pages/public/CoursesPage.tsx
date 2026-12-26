import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Clock,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  MapPin,
  Wrench,
} from 'lucide-react';
import { FallbackImage } from '../../components/FallbackImage';
import {
  fetchCoursesCatalog,
  getCollegeInitials,
  type CoursesCatalogData,
} from '../../lib/catalogData';
import { FadeUp, Reveal } from '../../components/motion/MotionPrimitives';

function getStreamIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('eng') || lower.includes('tech')) return Wrench;
  if (lower.includes('med') || lower.includes('health') || lower.includes('mbbs'))
    return HeartPulse;
  if (lower.includes('manage') || lower.includes('mba') || lower.includes('comm'))
    return Briefcase;
  if (lower.includes('pharm') || lower.includes('sci')) return FlaskConical;
  return BookOpen;
}

export function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [catalog, setCatalog] = useState<CoursesCatalogData>({
    configured: false,
    streams: [],
    errors: [],
  });
  const [isLoading, setIsLoading] = useState(true);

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

  const streamParam = searchParams.get('stream')?.trim().toLowerCase() ?? '';
  const courseParam = searchParams.get('course')?.trim().toLowerCase() ?? '';

  const activeStream = useMemo(() => {
    if (catalog.streams.length === 0) return null;
    if (streamParam) {
      const found = catalog.streams.find(
        (s) => s.slug.toLowerCase() === streamParam || s.id.toLowerCase() === streamParam,
      );
      if (found) return found;
    }
    return catalog.streams[0];
  }, [catalog.streams, streamParam]);

  const activeCourse = useMemo(() => {
    if (!activeStream || activeStream.courses.length === 0) return null;
    if (courseParam) {
      const found = activeStream.courses.find(
        (c) => c.slug.toLowerCase() === courseParam || c.id.toLowerCase() === courseParam,
      );
      if (found) return found;
    }
    return activeStream.courses[0];
  }, [activeStream, courseParam]);

  const selectStream = (slug: string) => {
    const next = new URLSearchParams();
    next.set('stream', slug);
    setSearchParams(next, { replace: true });
  };

  const selectCourse = (streamSlug: string, courseSlug: string) => {
    const next = new URLSearchParams();
    next.set('stream', streamSlug);
    next.set('course', courseSlug);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-10 lg:py-12">
      <Reveal immediate className="max-w-xl">
        <h1 className="font-display text-[28px] font-bold tracking-tight text-ink md:text-[34px]">
          Courses
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted md:mt-2 md:text-[15px]">
          Choose a stream, then select a course to see published colleges offering it.
        </p>
      </Reveal>

      {catalog.errors.length > 0 && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink"
        >
          Some course data could not be loaded ({catalog.errors.join(', ')}). Check your Supabase connection and access policies.
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 md:mt-8 md:gap-8 lg:grid-cols-12">
        {/* Left sidebar: Streams */}
        <aside className="lg:col-span-3 lg:sticky lg:top-28">
          <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-xs md:p-4">
            <h2 className="px-1 text-[11px] font-semibold tracking-wider text-ink-subtle uppercase md:px-2">
              Streams
            </h2>

            {isLoading ? (
              <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-11 animate-pulse rounded-lg bg-canvas md:h-10" />
                ))}
              </div>
            ) : catalog.streams.length === 0 ? (
              <p className="mt-3 px-2 py-4 text-xs text-ink-muted">
                {!catalog.configured
                  ? 'Connect your Supabase project to load streams.'
                  : 'No streams with published colleges yet.'}
              </p>
            ) : (
              <div
                className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-0 md:space-y-1.5"
                role="tablist"
                aria-label="Streams"
              >
                {catalog.streams.map((stream) => {
                  const Icon = getStreamIcon(stream.name);
                  const isActive = activeStream?.id === stream.id;
                  return (
                    <button
                      key={stream.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => selectStream(stream.slug)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors md:min-h-0 md:text-sm ${
                        isActive
                          ? 'bg-navy text-white'
                          : 'border border-line-subtle text-ink-muted hover:bg-canvas hover:text-ink md:border-0'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2 md:gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-gold' : 'text-ink-subtle'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{stream.name}</span>
                      </span>
                      <span
                        className={`shrink-0 text-xs tabular-nums ${
                          isActive ? 'text-white/80' : 'text-ink-subtle'
                        }`}
                      >
                        {stream.courses.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right content: courses + offering colleges */}
        <div className="min-w-0 space-y-10 lg:col-span-9">
          {/* Courses grid */}
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {activeStream ? `${activeStream.name} courses` : 'Courses'}
              </h2>
              <span className="text-xs text-ink-muted">
                Select a course to view colleges
              </span>
            </div>

            {isLoading ? (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse rounded-2xl border border-line bg-surface p-5"
                  />
                ))}
              </div>
            ) : !activeStream || activeStream.courses.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
                {!catalog.configured
                  ? 'Connect your Supabase project to browse courses and offering colleges.'
                  : 'No courses with published colleges are available yet.'}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
                {activeStream.courses.map((course, index) => {
                  const isSelected = activeCourse?.id === course.id;
                  return (
                    <FadeUp
                      key={course.id}
                      as="div"
                      delayIndex={index}
                      className="h-full"
                    >
                      <button
                        type="button"
                        onClick={() => selectCourse(activeStream.slug, course.slug)}
                        className={`ap-card-hover flex h-full min-h-[44px] w-full flex-col rounded-2xl bg-surface p-4 text-left transition-all md:p-5 ${
                          isSelected
                            ? 'border-2 border-navy shadow-sm'
                            : 'border border-line shadow-xs hover:border-navy/30'
                        }`}
                      >
                        <div className="flex w-full items-start justify-between gap-2">
                          <span className="min-w-0 break-words font-display text-lg font-bold text-ink">
                            {course.shortName}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isSelected
                                ? 'bg-navy text-white'
                                : 'border border-line bg-canvas text-ink-muted'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'View colleges'}
                          </span>
                        </div>

                        {course.name !== course.shortName && (
                          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                            {course.name}
                          </p>
                        )}

                        <div className="mt-auto pt-4">
                          <div className="space-y-1.5 border-t border-line-subtle pt-3.5 text-xs text-ink-muted">
                            {course.level && (
                              <p className="flex items-center gap-1.5">
                                <Award className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                                <span className="truncate">{course.level}</span>
                              </p>
                            )}
                            {course.duration && (
                              <p className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                                <span>{course.duration}</span>
                              </p>
                            )}
                            {!course.level && !course.duration && (
                              <p className="flex items-center gap-1.5 tabular-nums">
                                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                                <span>
                                  {course.colleges.length}{' '}
                                  {course.colleges.length === 1 ? 'college' : 'colleges'}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    </FadeUp>
                  );
                })}
              </div>
            )}
          </section>

          {/* Colleges offering selected course */}
          {activeCourse && !isLoading && (
            <Reveal as="section" delayIndex={1}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold tracking-tight text-ink sm:text-xl">
                  Colleges offering {activeCourse.shortName}
                </h2>
                <span className="rounded-full border border-gold-border bg-gold-soft px-3 py-0.5 text-xs font-semibold text-ink tabular-nums">
                  {activeCourse.colleges.length}{' '}
                  {activeCourse.colleges.length === 1 ? 'college' : 'colleges'}
                </span>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
                <ul className="divide-y divide-line-subtle">
                  {activeCourse.colleges.map((college) => {
                    const location = [college.city, college.state].filter(Boolean).join(', ');
                    return (
                      <li
                        key={college.id}
                        className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-canvas/60 md:gap-4 md:px-5 md:py-4"
                      >
                        <div className="flex min-w-0 items-center gap-3 md:gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line-subtle bg-canvas md:h-12 md:w-12">
                            <FallbackImage
                              src={college.logoUrl}
                              alt={`${college.name} logo`}
                              className="h-8 w-8 object-contain md:h-9 md:w-9"
                              fallback={
                                <span className="font-display text-xs font-bold text-navy">
                                  {getCollegeInitials(college.name, college.shortName)}
                                </span>
                              }
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-ink md:text-base">
                              {college.name}
                            </p>
                            {location && (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                                <span className="truncate">{location}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <Link
                          to={`/colleges/${encodeURIComponent(college.slug)}`}
                          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-gold px-3.5 py-2 text-xs font-semibold text-navy transition-colors hover:bg-gold-hover md:min-h-0 md:px-4"
                        >
                          View
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </div>
  );
}
