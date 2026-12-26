import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import type { GenericRow } from '../../lib/database.types';
import {
  buildTopTenForStream,
  type StreamItem,
} from '../../lib/homeData';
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

export function TopCollegesSection({
  streams,
  rankRows,
  collegesById,
  collegesBySlug,
  coursesByCollegeId,
  isLoading,
  configured,
}: TopCollegesSectionProps) {
  const [selectedStreamId, setSelectedStreamId] = useState<string>('');
  const [showAll, setShowAll] = useState(false);

  const activeStream = useMemo<StreamItem | null>(() => {
    if (streams.length === 0) return null;
    return streams.find((s) => s.id === selectedStreamId) ?? streams[0];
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

  const displayedRows = showAll ? rows : rows.slice(0, 5);

  return (
    <section
      id="top-colleges"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <Reveal as="div" delayIndex={0} className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 md:justify-start md:gap-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
              Top 10 colleges
            </h2>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold-border bg-gold-soft px-3 py-1 text-xs font-medium text-ink">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold-hover" aria-hidden="true" />
              Our picks
            </span>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Curated institutions across India based on academic outcomes, placements, and student support.
          </p>
        </div>

        {/* Stream filter tabs */}
        {isLoading ? (
          <div className="ap-skeleton h-12 w-full rounded-xl border border-line bg-surface md:h-10 md:w-72 md:rounded-lg" />
        ) : streams.length > 0 ? (
          <SlidingTabs
            ariaLabel="Filter top 10 colleges by stream"
            items={streams.map((stream) => ({ id: stream.id, label: stream.name }))}
            activeId={activeStream?.id ?? ''}
            onChange={setSelectedStreamId}
            containerClassName="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 shadow-xs md:flex-wrap md:overflow-visible"
            tabClassName="flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold md:min-h-0 md:px-4 md:text-sm"
            activeTabClassName="text-white"
            inactiveTabClassName="text-ink-muted hover:text-ink"
            indicatorClassName="rounded-lg bg-navy"
          />
        ) : null}
      </Reveal>

      {/* Table card */}
      <Reveal as="div" delayIndex={1} className="mt-6">
        <div className="hidden overflow-hidden rounded-2xl border border-line bg-surface shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                <th className="w-16 px-4.5 py-3.5 md:w-20 md:px-6 md:py-4">Rank</th>
                <th className="px-4.5 py-3.5 md:px-6 md:py-4">College</th>
                <th className="px-4.5 py-3.5 md:px-6 md:py-4">City</th>
                <th className="px-4.5 py-3.5 md:px-6 md:py-4">Courses</th>
                <th className="w-24 px-4.5 py-3.5 text-right md:w-28 md:px-6 md:py-4">View</th>
              </tr>
            </thead>
            <tbody
              key={isLoading ? 'loading' : activeStream?.id ?? 'empty'}
              className={`divide-y divide-line-subtle text-sm ${
                isLoading ? '' : 'ap-tab-panel-enter'
              }`}
            >
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="px-4.5 py-3.5 md:px-6 md:py-4">
                      <div className="ap-skeleton h-7 w-9 rounded bg-canvas" />
                    </td>
                    <td className="px-4.5 py-3.5 md:px-6 md:py-4">
                      <div className="ap-skeleton h-4 w-48 rounded bg-canvas" />
                    </td>
                    <td className="px-4.5 py-3.5 md:px-6 md:py-4">
                      <div className="ap-skeleton h-4 w-24 rounded bg-canvas" />
                    </td>
                    <td className="px-4.5 py-3.5 md:px-6 md:py-4">
                      <div className="ap-skeleton h-4 w-44 rounded bg-canvas" />
                    </td>
                    <td className="px-4.5 py-3.5 text-right md:px-6 md:py-4">
                      <div className="ap-skeleton ml-auto h-4 w-14 rounded bg-canvas" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-ink-muted"
                  >
                    {!configured
                      ? 'Connect your Supabase project to load Our picks.'
                      : streams.length === 0
                        ? 'No streams found yet.'
                        : `No picks available yet for ${activeStream?.name ?? 'this stream'}.`}
                  </td>
                </tr>
              ) : (
                displayedRows.map((row) => (
                  <tr
                    key={`${row.collegeId}-${row.rank}`}
                    className="ap-row-hover"
                  >
                    <td className="px-4.5 py-3.5 md:px-6 md:py-4">
                      <span className="inline-flex h-7 w-9 items-center justify-center rounded-md border border-line-subtle bg-canvas text-xs font-semibold text-ink-muted tabular-nums">
                        {String(row.rank).padStart(2, '0')}
                      </span>
                    </td>
                    <td className="px-4.5 py-3.5 font-semibold text-ink md:px-6 md:py-4">
                      {row.name}
                    </td>
                    <td className="px-4.5 py-3.5 text-ink-muted md:px-6 md:py-4">{row.city}</td>
                    <td className="px-4.5 py-3.5 text-ink-muted md:px-6 md:py-4">{row.courses}</td>
                    <td className="px-4.5 py-3.5 text-right md:px-6 md:py-4">
                      <Link
                        to={`/colleges/${encodeURIComponent(row.slug)}`}
                        className="ap-btn inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap text-xs font-semibold text-ink hover:text-gold-hover md:min-h-0"
                      >
                        View
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && rows.length > 5 && (
          <div className="border-t border-line-subtle bg-canvas/50 px-5 py-4 text-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="ap-btn inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-xs font-semibold text-ink hover:border-navy hover:bg-surface"
            >
              <span>{showAll ? 'Show fewer' : 'Know more (Show all 10)'}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${showAll ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </div>
        )}
        </div>

        <div className="md:hidden">
          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="ap-skeleton h-24 rounded-xl border border-line bg-surface" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface px-4 py-8 text-center text-xs text-ink-muted">
              {!configured
                ? 'Connect your Supabase project to load Our picks.'
                : streams.length === 0
                  ? 'No streams found yet.'
                  : `No picks available yet for ${activeStream?.name ?? 'this stream'}.`}
            </div>
          ) : (
            <div className="space-y-2.5">
              {displayedRows.map((row) => (
                <article
                  key={`${row.collegeId}-${row.rank}`}
                  className="ap-card-hover rounded-xl border border-line bg-surface px-3.5 py-3 shadow-[0_1px_2px_rgba(13,27,42,0.04)]"
                >
                  <div className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-start gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line-subtle bg-canvas text-[11px] font-semibold text-ink-muted tabular-nums">
                      {String(row.rank).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[13px] leading-[1.25] font-bold text-ink">
                        {row.name}
                      </h3>
                      <p className="mt-1 text-[11px] leading-4 text-ink-muted">
                        {row.city}
                      </p>
                    </div>
                    <Link
                      to={`/colleges/${encodeURIComponent(row.slug)}`}
                      className="ap-btn inline-flex min-h-[44px] items-center gap-1 text-[11px] font-semibold text-ink"
                    >
                      View
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                  <p className="mt-2 border-t border-line-subtle pt-2 text-[11px] leading-4 text-ink-muted">
                    {row.courses}
                  </p>
                </article>
              ))}
            </div>
          )}

          {!isLoading && rows.length > 5 && (
            <div className="pt-3 text-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="ap-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink"
              >
                <span>{showAll ? 'Show fewer' : 'Know more (Show all 10)'}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showAll ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
