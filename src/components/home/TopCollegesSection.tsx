import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bookmark,
  Building2,
  ChevronDown,
  MapPin,
  Star,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchSavedCollegeIds,
  toggleSavedCollege,
} from '../../lib/catalogData';
import type { GenericRow } from '../../lib/database.types';
import { buildTopTenForStream, type StreamItem } from '../../lib/homeData';
import { FallbackImage } from '../FallbackImage';
import { Reveal, SlidingTabs } from '../motion/MotionPrimitives';

interface TopCollegesSectionProps {
  streams: StreamItem[];
  rankRows: GenericRow[];
  collegesById: Record<string, GenericRow>;
  collegesBySlug: Record<string, GenericRow>;
  coursesByCollegeId: Record<string, string[]>;
  isLoading: boolean;
  configured: boolean;
}

function rankLabel(rank: number) {
  return `#${String(rank).padStart(2, '0')}`;
}

function CollegeLogo({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const initials = name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  return (
    <div className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-[#f7f8fa]">
      <FallbackImage
        src={logoUrl}
        alt={`${name} logo`}
        className="h-6 w-6 object-contain"
        fallback={
          <span className="font-display text-[8px] font-bold text-navy">
            {initials || <Building2 className="h-4 w-4" aria-hidden="true" />}
          </span>
        }
      />
    </div>
  );
}

export function TopCollegesSection({
  streams,
  rankRows,
  collegesById,
  collegesBySlug,
  coursesByCollegeId,
  isLoading,
  configured,
}: TopCollegesSectionProps) {
  const [selectedStreamId, setSelectedStreamId] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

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

  const activeStream = useMemo<StreamItem | null>(() => {
    if (streams.length === 0) return null;
    return streams.find((stream) => stream.id === selectedStreamId) ?? streams[0];
  }, [streams, selectedStreamId]);

  const rows = useMemo(
    () =>
      buildTopTenForStream(
        activeStream,
        rankRows,
        collegesById,
        collegesBySlug,
        coursesByCollegeId,
      ),
    [activeStream, rankRows, collegesById, collegesBySlug, coursesByCollegeId],
  );

  const spotlightRows = rows.slice(0, 3);
  const remainingRows = rows.slice(3);
  const cities = useMemo(
    () =>
      Array.from(
        new Set(remainingRows.map((row) => row.city).filter((city) => city && city !== '—')),
      ).sort((a, b) => a.localeCompare(b)),
    [remainingRows],
  );
  const filteredRemainingRows = selectedCity
    ? remainingRows.filter((row) => row.city === selectedCity)
    : remainingRows;
  const visibleRemainingRows = showAll
    ? filteredRemainingRows
    : filteredRemainingRows.slice(0, 2);

  const handleStreamChange = (streamId: string) => {
    setSelectedStreamId(streamId);
    setSelectedCity('');
    setShowAll(false);
  };

  const handleSave = async (collegeId: string) => {
    if (!user) {
      const returnTo = `${location.pathname}${location.search}${location.hash}`;
      navigate('/login', { state: { from: returnTo } });
      return;
    }
    if (savingIds.includes(collegeId)) return;

    const currentlySaved = savedIds.includes(collegeId);
    setSavingIds((ids) => [...ids, collegeId]);
    try {
      const result = await toggleSavedCollege(user.id, collegeId, currentlySaved);
      if (result.error) {
        toast.error(result.error);
      } else {
        setSavedIds((ids) => {
          if (result.saved) return ids.includes(collegeId) ? ids : [...ids, collegeId];
          return ids.filter((id) => id !== collegeId);
        });
        toast.success(result.saved ? 'College saved.' : 'College removed from saved.');
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to update saved college.',
      );
    } finally {
      setSavingIds((ids) => ids.filter((id) => id !== collegeId));
    }
  };

  const hiddenCount = Math.max(0, filteredRemainingRows.length - 2);
  const firstHiddenRank = filteredRemainingRows[2]?.rank;
  const lastRank = filteredRemainingRows.at(-1)?.rank;

  return (
    <section
      id="top-colleges"
      className="scroll-mt-28 bg-[#101c2b] py-6 sm:py-7 lg:py-8"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <Reveal
          as="div"
          delayIndex={0}
          className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                Top 10 colleges
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[9px] font-bold text-navy">
                <Award className="h-3 w-3" aria-hidden="true" />
                Our picks
              </span>
            </div>
            <p className="mt-1 max-w-[440px] text-[10px] leading-[1.45] text-white/75 sm:text-[11px]">
              Curated institutions across India, ranked by academic outcomes, median placements, and student support.
            </p>
          </div>

          {isLoading ? (
            <div className="ap-skeleton h-8 w-full rounded-full bg-white/10 sm:w-60" />
          ) : streams.length > 0 ? (
            <SlidingTabs
              ariaLabel="Filter top 10 colleges by stream"
              items={streams.map((stream) => ({ id: stream.id, label: stream.name }))}
              activeId={activeStream?.id ?? ''}
              onChange={handleStreamChange}
              containerClassName="flex max-w-full shrink-0 gap-0.5 overflow-x-auto rounded-full border border-white/15 bg-white p-0.5 md:w-[230px]"
              tabClassName="flex min-h-7 shrink-0 flex-1 items-center justify-center whitespace-nowrap rounded-full px-2.5 py-1.5 text-[9px] font-semibold"
              activeTabClassName="text-white"
              inactiveTabClassName="text-ink-muted hover:text-ink"
              indicatorClassName="rounded-full bg-navy"
            />
          ) : null}
        </Reveal>

        <Reveal as="div" delayIndex={1} className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="font-display text-xs font-semibold text-white sm:text-sm">
              Top 3 spotlight
            </h3>
            {activeStream && (
              <span className="text-[9px] font-medium text-white/65 sm:text-[10px]">
                Highest-ranked in {activeStream.name}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="grid gap-3 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="ap-skeleton h-[286px] rounded-xl border border-white/10 bg-white/10"
                />
              ))}
            </div>
          ) : spotlightRows.length === 0 ? (
            <div className="rounded-xl border border-white/15 bg-white/5 px-5 py-8 text-center text-xs text-white/70">
              {!configured
                ? 'Connect your Supabase project to load Our picks.'
                : streams.length === 0
                  ? 'No streams found yet.'
                  : `No picks available yet for ${activeStream?.name ?? 'this stream'}.`}
            </div>
          ) : (
            <div className="grid items-stretch gap-3 md:grid-cols-3">
              {spotlightRows.map((row, index) => {
                const locationText = [row.city !== '—' ? row.city : '', row.state]
                  .filter(Boolean)
                  .join(', ');
                const isSaved = savedIds.includes(row.collegeId);
                const isSaving = savingIds.includes(row.collegeId);

                return (
                  <article
                    key={`${row.collegeId}-${row.rank}`}
                    className={`flex min-w-0 flex-col overflow-hidden rounded-xl border p-3.5 text-ink shadow-[0_5px_16px_rgba(0,0,0,0.12)] md:min-h-[286px] sm:p-4 ${
                      index === 0
                        ? 'border-2 border-gold bg-[#fff8f0]'
                        : 'border-line bg-[#f8f8fb]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-bold tabular-nums ${
                          index === 0
                            ? 'bg-gold text-navy'
                            : 'bg-[#eef2fb] text-navy'
                        }`}
                      >
                        {index === 0 && (
                          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        )}
                        {rankLabel(row.rank)}{index === 0 ? ': Top Pick' : ''}
                      </span>
                      <button
                        type="button"
                        aria-label={
                          isSaved
                            ? `Remove ${row.name} from saved colleges`
                            : `Save ${row.name}`
                        }
                        aria-pressed={isSaved}
                        disabled={isSaving}
                        onClick={() => void handleSave(row.collegeId)}
                        className={`grid size-7 shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-60 ${
                          isSaved
                            ? 'border-navy bg-navy text-white'
                            : 'border-line bg-white text-ink-muted hover:border-navy hover:text-navy'
                        }`}
                      >
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={isSaved ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="mt-3 flex min-w-0 items-center gap-2.5">
                      <CollegeLogo name={row.name} logoUrl={row.logoUrl} />
                      <div className="min-w-0">
                        <h4 className="line-clamp-2 font-display text-[13px] font-bold leading-snug text-ink">
                          {row.name}
                        </h4>
                        {locationText && (
                          <p className="mt-0.5 flex items-center gap-1 text-[9px] text-ink-muted">
                            <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{locationText}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {row.accreditation && (
                      <div className="mt-2">
                        <span className="inline-flex max-w-full truncate rounded-full border border-line bg-white px-2 py-0.5 text-[8px] font-medium text-ink-muted">
                          {row.accreditation}
                        </span>
                      </div>
                    )}

                    <div className="mt-3 grid grid-cols-2 overflow-hidden rounded-lg border border-[#dedee3] bg-[#f4f3f4]">
                      <div className="min-w-0 border-r border-[#dedee3] px-2.5 py-2">
                        <p className="text-[8px] font-medium text-ink-muted">Annual Fees</p>
                        <p className={`mt-0.5 truncate text-[11px] font-bold ${row.annualFee ? 'text-ink' : 'text-ink-subtle'}`}>
                          {row.annualFee || 'Not published'}
                        </p>
                      </div>
                      <div className="min-w-0 px-2.5 py-2">
                        <p className="text-[8px] font-medium text-ink-muted">Median Package</p>
                        <p className={`mt-0.5 truncate text-[11px] font-bold ${row.medianPackage ? 'text-emerald-700' : 'text-ink-subtle'}`}>
                          {row.medianPackage || 'Not published'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {row.courseNames.length > 0 ? (
                        <>
                          {row.courseNames.slice(0, 2).map((course) => (
                            <span
                              key={course}
                              className="max-w-full truncate rounded-full border border-line bg-white px-1.5 py-0.5 text-[8px] font-medium text-ink-muted"
                            >
                              {course}
                            </span>
                          ))}
                          {row.courseCount > 2 && (
                            <span className="rounded-full bg-[#f2f3f5] px-1.5 py-0.5 text-[8px] font-medium text-ink-muted">
                              +{row.courseCount - 2} more
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="rounded-full border border-line bg-white px-1.5 py-0.5 text-[8px] font-medium text-ink-muted">
                          {row.courses}
                        </span>
                      )}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-2.5">
                      {row.entranceExams ? (
                        <span className="min-w-0 truncate text-[8px] font-medium text-ink-muted">
                          {row.entranceExams}
                        </span>
                      ) : (
                        <span />
                      )}
                      <Link
                        to={`/colleges/${encodeURIComponent(row.slug)}`}
                        className={`inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[9px] font-bold transition-colors ${
                          index === 0
                            ? 'bg-gold text-navy hover:bg-gold-hover'
                            : 'bg-navy text-white hover:bg-navy-hover'
                        }`}
                      >
                        View college
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Reveal>

        <Reveal as="div" delayIndex={2} className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-white text-ink shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
            <div className="flex flex-col gap-2 border-b border-line px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
              <div>
                <h3 className="font-display text-xs font-bold text-ink sm:text-sm">
                  Ranks #04–#10
                </h3>
                <p className="mt-0.5 text-[9px] text-ink-muted">
                  Compare locations, accreditation, and courses at a glance.
                </p>
              </div>
              <div
                className="flex max-w-full gap-1 overflow-x-auto pb-0.5"
                role="group"
                aria-label="Filter ranked colleges by city"
              >
                {['', ...cities].map((city) => (
                  <button
                    key={city || 'all-cities'}
                    type="button"
                    aria-pressed={selectedCity === city}
                    onClick={() => {
                      setSelectedCity(city);
                      setShowAll(false);
                    }}
                    className={`min-h-7 shrink-0 rounded-full px-2.5 text-[8px] font-semibold transition-colors ${
                      selectedCity === city
                        ? 'bg-navy text-white'
                        : 'border border-line bg-[#f7f6f7] text-ink-muted hover:text-ink'
                    }`}
                  >
                    {city || 'All cities'}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-2 p-3.5">
                {Array.from({ length: 2 }).map((_, index) => (
                  <div key={index} className="ap-skeleton h-10 rounded-lg bg-canvas" />
                ))}
              </div>
            ) : visibleRemainingRows.length === 0 ? (
              <div className="px-5 py-7 text-center text-[10px] text-ink-muted">
                {remainingRows.length === 0
                  ? 'No additional ranked colleges are available for this stream.'
                  : 'No ranked colleges are available in this city.'}
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[620px] border-collapse text-left">
                    <thead className="bg-[#f4f3f4]">
                      <tr className="text-[8px] font-semibold tracking-wide text-ink-muted uppercase">
                        <th className="w-[8%] px-4 py-2">Rank</th>
                        <th className="w-[29%] px-3 py-2">College</th>
                        <th className="w-[21%] px-3 py-2">City</th>
                        <th className="w-[32%] px-3 py-2">Courses</th>
                        <th className="w-[10%] px-4 py-2 text-right">View</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-subtle">
                      {visibleRemainingRows.map((row) => (
                        <tr key={`${row.collegeId}-${row.rank}`}>
                          <td className="px-4 py-3 text-[9px] font-bold tabular-nums text-ink">
                            {rankLabel(row.rank)}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="block truncate text-[10px] font-semibold text-ink">
                              {row.name}
                            </span>
                            {row.accreditation && (
                              <span className="mt-0.5 block truncate text-[8px] text-ink-muted">
                                {row.accreditation}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-[9px] text-ink">
                            {[row.city !== '—' ? row.city : '', row.state]
                              .filter(Boolean)
                              .join(', ') || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-[9px] text-ink">
                            <span className="line-clamp-1">{row.courses}</span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <Link
                              to={`/colleges/${encodeURIComponent(row.slug)}`}
                              className="inline-flex min-h-7 items-center gap-1 rounded-full border border-line px-2.5 text-[8px] font-semibold text-ink hover:border-navy hover:text-navy"
                            >
                              View <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-line-subtle md:hidden">
                  {visibleRemainingRows.map((row) => (
                    <article
                      key={`${row.collegeId}-${row.rank}`}
                      className="flex items-start gap-2.5 px-3.5 py-2.5"
                    >
                      <span className="mt-0.5 shrink-0 text-[9px] font-bold tabular-nums text-ink">
                        {rankLabel(row.rank)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-[10px] font-semibold leading-snug text-ink">
                          {row.name}
                        </h4>
                        <p className="mt-0.5 text-[8px] text-ink-muted">
                          {[row.city !== '—' ? row.city : '', row.state]
                            .filter(Boolean)
                            .join(', ') || '—'}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[8px] text-ink-muted">
                          {row.courses}
                        </p>
                      </div>
                      <Link
                        to={`/colleges/${encodeURIComponent(row.slug)}`}
                        className="inline-flex min-h-8 shrink-0 items-center gap-1 text-[9px] font-semibold text-navy"
                      >
                        View <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </article>
                  ))}
                </div>
              </>
            )}

            {!isLoading && hiddenCount > 0 && (
              <div className="border-t border-line px-3 py-2 text-center">
                <button
                  type="button"
                  onClick={() => setShowAll((previous) => !previous)}
                  className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-line bg-[#f7f6f7] px-3.5 text-[8px] font-semibold text-ink transition-colors hover:border-navy/30 hover:bg-white"
                >
                  {showAll ? 'Show fewer colleges' : `Show ${hiddenCount} more colleges`}
                  {!showAll && firstHiddenRank !== undefined && lastRank !== undefined && (
                    <span className="text-ink-muted">
                      ({rankLabel(firstHiddenRank)}–{rankLabel(lastRank)})
                    </span>
                  )}
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${showAll ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}


