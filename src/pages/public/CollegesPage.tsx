import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  MapPin,
  Search,
  Star,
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

type CollegeSort = 'recommended' | 'name' | 'rank' | 'fee';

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

  const filteredColleges = useMemo(() => {
    const query = q.trim().toLowerCase();
    const maxRank = rankParam ? Number(rankParam) : null;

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

  const citiesCount = useMemo(
    () => new Set(catalog.colleges.map((c) => c.city).filter(Boolean)).size,
    [catalog.colleges],
  );

  const returnTo = `${location.pathname}${location.search}${location.hash}`;

  const clearAllFilters = () => {
    setSearchDraft('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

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

  return (
    <div className="min-h-full bg-canvas text-ink">
      {/* Dark Obsidian Header Banner matching reference image */}
      <header className="bg-[#0C1514] text-white py-12 px-5 md:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="font-mono text-xs font-semibold tracking-[0.2em] text-[#C05833] uppercase">
            The college directory
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Find the place <span className="text-[#C05833] italic">you&apos;ll grow.</span>
          </h1>
          <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-white/75 sm:text-lg">
            Search and filter verified colleges by stream, course, location, and rank.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-white/70">
            <span className="text-[#C05833] font-bold tabular-nums text-sm">
              {catalog.colleges.length} <span className="text-white/70 font-normal">colleges listed</span>
            </span>
            <span>|</span>
            <span className="text-[#C05833] font-bold tabular-nums text-sm">
              {citiesCount} <span className="text-white/70 font-normal">cities covered</span>
            </span>
            <span>|</span>
            <span className="text-[#C05833] font-bold tabular-nums text-sm">
              {streamOptions.length} <span className="text-white/70 font-normal">streams</span>
            </span>
          </div>
        </div>
      </header>

      {catalog.errors.length > 0 && (
        <div className="mx-auto max-w-7xl px-5 pt-4">
          <div role="status" className="rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink">
            Some college data could not be loaded ({catalog.errors.join(', ')}).
          </div>
        </div>
      )}

      {/* Filter and Search Bar matching reference image */}
      <div className="border-b border-[#DBE5E2] bg-white shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between md:px-12">
          <div
            className="flex min-w-0 gap-2 overflow-x-auto pb-1 md:pb-0"
            role="group"
            aria-label="Filter colleges by stream"
          >
            <button
              type="button"
              aria-pressed={!streamParam}
              onClick={() => updateParam('stream', '')}
              className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-5 font-sans text-xs font-semibold transition-all ${
                !streamParam
                  ? 'bg-[#0F4C45] text-white shadow-sm'
                  : 'border border-[#DBE5E2] bg-[#F7FAF9] text-[#404947] hover:border-[#0F4C45] hover:text-ink'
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
                  className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-5 font-sans text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#0F4C45] text-white shadow-sm'
                      : 'border border-[#DBE5E2] bg-[#F7FAF9] text-[#404947] hover:border-[#0F4C45] hover:text-ink'
                  }`}
                >
                  {stream.name}
                </button>
              );
            })}
          </div>

          <div className="flex min-w-0 items-center gap-3 md:shrink-0">
            <label className="relative min-w-0 flex-1 md:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707977]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Search colleges, cities..."
                aria-label="Search colleges by name or city"
                className="h-11 w-full rounded-full border border-[#DBE5E2] bg-[#F7FAF9] py-2 pl-10 pr-9 font-sans text-xs text-ink placeholder:text-[#707977] focus:border-[#0F4C45] focus:bg-white focus:outline-none"
              />
              {searchDraft && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchDraft('')}
                  className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-[#707977] hover:bg-[#DBE5E2]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </label>

            {/* State filter dropdown */}
            <div className="relative shrink-0">
              <select
                value={stateParam}
                onChange={(event) => updateParam('state', event.target.value)}
                aria-label="Filter by state"
                className="h-11 appearance-none rounded-full border border-[#DBE5E2] bg-[#F7FAF9] pl-4 pr-9 font-sans text-xs font-semibold text-ink outline-none transition-colors hover:border-[#0F4C45] focus:border-[#0F4C45] focus:bg-white"
              >
                <option value="">All states</option>
                {catalog.states.map((st) => (
                  <option key={st.id} value={st.slug}>
                    {st.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#707977]"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold tracking-[0.16em] text-[#C05833] uppercase">
              Curated for your search
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl tabular-nums">
              {isLoading ? 'Loading matches...' : `${sortedColleges.length} colleges matching your criteria`}
            </h2>
          </div>

          <label className="flex shrink-0 items-center gap-2 font-sans text-xs font-semibold text-[#404947]">
            Sort by:
            <span className="relative">
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as CollegeSort)}
                className="h-10 appearance-none rounded-full border border-[#DBE5E2] bg-white py-1.5 pl-4 pr-9 font-sans text-xs font-semibold text-ink outline-none transition-colors focus:border-[#0F4C45]"
              >
                <option value="recommended">Recommended</option>
                <option value="name">Name A–Z</option>
                <option value="rank">Best rank</option>
                {user && <option value="fee">Lowest annual fee</option>}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#707977]"
                aria-hidden="true"
              />
            </span>
          </label>
        </div>

        {isLoading ? (
          <div className="mt-8 space-y-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="ap-skeleton h-28 rounded-2xl" />
            ))}
          </div>
        ) : sortedColleges.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#DBE5E2] bg-white px-6 py-16 text-center shadow-sm">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#FFEDE8] text-[#C05833]">
              <Search className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">
              No colleges match your criteria
            </h3>
            <p className="mt-1 font-sans text-sm text-[#707977]">
              Try a broader search or clearing active filters.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#0F4C45] px-6 font-sans text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143D37]"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {sortedColleges.map((college, index) => {
              const locationText = [college.city, college.state]
                .filter(Boolean)
                .join(', ');
              const rankNum = String(index + 1).padStart(2, '0');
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

              return (
                <li key={college.id}>
                  <article className="ap-card-hover flex flex-col gap-4 rounded-2xl border border-[#DBE5E2] bg-white p-5 shadow-[0_10px_30px_rgba(15,76,69,0.04)] transition-all duration-300 hover:border-[#0F4C45] sm:flex-row sm:items-center sm:justify-between sm:p-6">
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
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/colleges/${encodeURIComponent(college.slug)}`}
                            className="font-display text-base font-bold text-ink hover:text-[#C05833] transition-colors sm:text-lg"
                          >
                            {college.name}
                          </Link>
                          {collegeStreams.slice(0, 1).map((st) => (
                            <span
                              key={st}
                              className="rounded-full border border-[#DBE5E2] bg-[#F7FAF9] px-2.5 py-0.5 font-sans text-[11px] font-medium text-[#404947]"
                            >
                              {st}
                            </span>
                          ))}
                        </div>
                        {locationText && (
                          <p className="mt-1 flex items-center gap-1.5 font-sans text-xs text-[#707977]">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C05833]" aria-hidden="true" />
                            <span className="truncate">{locationText}</span>
                          </p>
                        )}
                        {college.courseNames.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {college.courseNames.slice(0, 3).map((courseName) => (
                              <span
                                key={courseName}
                                className="rounded-full bg-[#FFEDE8] px-2.5 py-0.5 font-sans text-[11px] font-medium text-[#C05833]"
                              >
                                {courseName}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-[#EFF5F3] pt-4 sm:border-0 sm:pt-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEDE8] px-3 py-1 font-sans text-xs font-bold text-[#C05833]">
                          <Star className="h-3.5 w-3.5 fill-current text-[#C05833]" aria-hidden="true" />
                          8.9 <span className="font-normal text-[#404947]">student rating</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/colleges/${encodeURIComponent(college.slug)}`}
                          className="ap-btn inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#C05833] px-5 font-sans text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#E17049]"
                        >
                          View college <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
