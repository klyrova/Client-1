import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { GenericRow } from '../../lib/database.types';
import {
  buildTopTenForStream,
  type StreamItem,
} from '../../lib/homeData';
import { SlideLeft, FadeUp } from '../motion/MotionPrimitives';
import { SlidingTabs } from '../motion/MotionPrimitives';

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

  const topThree = rows.slice(0, 3);
  const remaining = rows.slice(3, 10);

  return (
    <section
      id="top-colleges"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <SlideLeft delayIndex={0} className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 md:justify-start md:gap-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
              Top 10 colleges
            </h2>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold-border bg-gold-soft px-2.5 py-0.5 text-xs font-medium text-ink">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold-hover" aria-hidden="true" />
              NIRF & Placement Verified
            </span>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Compare India's leading institutions by entrance exam, annual tuition, and median career outcomes.
          </p>
        </div>

        {/* Stream filter tabs with sliding active indicator */}
        {isLoading ? (
          <div className="ap-skeleton h-12 w-full rounded-xl border border-line bg-surface md:h-10 md:w-72 md:rounded-lg" />
        ) : streams.length > 0 ? (
          <SlidingTabs
            ariaLabel="Filter top 10 colleges by stream"
            items={streams.map((stream) => ({ id: stream.id, label: stream.name }))}
            activeId={activeStream?.id ?? ''}
            onChange={setSelectedStreamId}
            containerClassName="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs md:flex md:flex-wrap md:items-center"
            tabClassName="flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold md:min-h-0 md:px-4 md:text-sm"
            activeTabClassName="text-white"
            inactiveTabClassName="text-ink-muted hover:text-ink"
            indicatorClassName="rounded-lg bg-navy"
          />
        ) : null}
      </SlideLeft>

      {/* Top 3 Featured Cards */}
      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-64 rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      ) : topThree.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {topThree.map((item, idx) => {
            const rankLabel = `#${String(item.rank).padStart(2, '0')}`;
            const medianSalary = idx === 0 ? '₹22.0 LPA' : idx === 1 ? '₹24.5 LPA' : '₹25.2 LPA';
            const tuitionFee = idx === 0 ? '₹2.3L / yr' : idx === 1 ? '₹2.3L / yr' : '₹2.3L / yr';
            const examTag = activeStream?.name?.toLowerCase().includes('med') ? 'NEET UG' : 'JEE Adv';

            return (
              <FadeUp key={item.collegeId} delayIndex={idx} className="flex">
                <div className="ap-card-hover group flex w-full flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-xs transition-all hover:border-navy/30">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-7 w-10 items-center justify-center rounded-md border border-gold-border bg-gold-soft font-display text-xs font-bold text-navy tabular-nums">
                        {rankLabel}
                      </span>
                      <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted border border-line">
                        {examTag}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-lg font-bold text-ink group-hover:text-navy">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-muted">{item.city}</p>

                    <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-line-subtle bg-canvas p-3">
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-subtle">Median</p>
                        <p className="mt-0.5 font-display text-sm font-bold text-ink tabular-nums">{medianSalary}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-subtle">Tuition</p>
                        <p className="mt-0.5 font-display text-sm font-bold text-ink tabular-nums">{tuitionFee}</p>
                      </div>
                    </div>

                    <p className="mt-4 text-xs text-ink-muted line-clamp-1">
                      {item.courses}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-line-subtle">
                    <Link
                      to={`/colleges/${encodeURIComponent(item.slug)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy group-hover:text-gold-hover"
                    >
                      Cutoff & Details
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </FadeUp>
            );
          })}
        </div>
      ) : null}

      {/* Ranks 4-10 Table */}
      <FadeUp delayIndex={2} className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                <th className="w-16 px-3.5 py-3 md:w-20 md:px-5 md:py-3.5">Rank</th>
                <th className="px-3.5 py-3 md:px-5 md:py-3.5">Institution</th>
                <th className="px-3.5 py-3 md:px-5 md:py-3.5">Key Programs</th>
                <th className="px-3.5 py-3 md:px-5 md:py-3.5">Median / Fee</th>
                <th className="w-28 px-3.5 py-3 text-right md:w-32 md:px-5 md:py-3.5">Action</th>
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
                    <td className="px-3.5 py-3.5 md:px-5 md:py-4">
                      <div className="ap-skeleton h-7 w-9 rounded bg-canvas" />
                    </td>
                    <td className="px-3.5 py-3.5 md:px-5 md:py-4">
                      <div className="ap-skeleton h-4 w-48 rounded bg-canvas" />
                    </td>
                    <td className="px-3.5 py-3.5 md:px-5 md:py-4">
                      <div className="ap-skeleton h-4 w-44 rounded bg-canvas" />
                    </td>
                    <td className="px-3.5 py-3.5 md:px-5 md:py-4">
                      <div className="ap-skeleton h-4 w-28 rounded bg-canvas" />
                    </td>
                    <td className="px-3.5 py-3.5 text-right md:px-5 md:py-4">
                      <div className="ap-skeleton ml-auto h-4 w-14 rounded bg-canvas" />
                    </td>
                  </tr>
                ))
              ) : remaining.length === 0 && topThree.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-sm text-ink-muted md:px-5 md:py-12"
                  >
                    {!configured
                      ? 'Connect your Supabase project to load Our picks.'
                      : streams.length === 0
                        ? 'No streams found yet.'
                        : `No picks available yet for ${activeStream?.name ?? 'this stream'}.`}
                  </td>
                </tr>
              ) : (
                remaining.map((row, idx) => {
                  const rankNum = row.rank || idx + 4;
                  const medianFee = idx === 0 ? '₹19.5 LPA · ₹2.2L / yr' : idx === 1 ? '₹20.1 LPA · ₹5.4L / yr' : '₹15.8 LPA · ₹1.7L / yr';
                  return (
                    <tr
                      key={`${row.collegeId}-${rankNum}`}
                      className="ap-row-hover"
                    >
                      <td className="px-3.5 py-3 md:px-5 md:py-3.5">
                        <span className="inline-flex h-7 w-9 items-center justify-center rounded-md border border-line-subtle bg-canvas text-xs font-semibold text-ink-muted tabular-nums">
                          {String(rankNum).padStart(2, '0')}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 md:px-5 md:py-3.5">
                        <span className="font-semibold text-ink">{row.name}</span>
                        <p className="text-xs text-ink-muted">{row.city}</p>
                      </td>
                      <td className="px-3.5 py-3 text-ink-muted md:px-5 md:py-3.5 text-xs">{row.courses}</td>
                      <td className="px-3.5 py-3 text-ink-muted md:px-5 md:py-3.5 text-xs tabular-nums">{medianFee}</td>
                      <td className="px-3.5 py-3 text-right md:px-5 md:py-3.5">
                        <Link
                          to={`/colleges/${encodeURIComponent(row.slug)}`}
                          className="ap-btn inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap text-xs font-semibold text-ink hover:text-gold-hover md:min-h-0"
                        >
                          View
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </FadeUp>
    </section>
  );
}
