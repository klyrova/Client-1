import { useState } from 'react';
import { MapPin, Phone, User, Calendar, CheckCircle2 } from 'lucide-react';
import type { CounsellorItem } from '../../lib/homeData';
import { sanitizeTelHref } from '../../lib/media';
import { FallbackImage } from '../FallbackImage';
import { SlideLeft, FadeUp } from '../motion/MotionPrimitives';
import { SlidingTabs } from '../motion/MotionPrimitives';
import { Link } from 'react-router-dom';

interface CounsellorsSectionProps {
  counsellors: CounsellorItem[];
  isLoading: boolean;
  configured: boolean;
}

const STREAM_TABS = [
  { id: 'all', label: 'All' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'medical', label: 'Medical' },
  { id: 'management', label: 'Management' },
  { id: 'pharmacy', label: 'Pharmacy' },
];

export function CounsellorsSection({
  counsellors,
  isLoading,
  configured,
}: CounsellorsSectionProps) {
  const [activeTab, setActiveTab] = useState('all');

  const filteredCounsellors = counsellors.filter((c) => {
    if (activeTab === 'all') return true;
    const text = `${c.name} ${c.designation}`.toLowerCase();
    return text.includes(activeTab);
  });

  return (
    <section
      id="counsellors"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <SlideLeft delayIndex={0} className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
              Personal support
            </h2>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold-border bg-gold-soft px-2.5 py-0.5 text-xs font-medium text-ink">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold-hover" aria-hidden="true" />
              1:1 Senior Advisor Desk
            </span>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Speak directly with our senior advisors who guide students and parents across India.
          </p>
        </div>

        {/* Stream filter tabs */}
        <SlidingTabs
          ariaLabel="Filter advisors by stream"
          items={STREAM_TABS}
          activeId={activeTab}
          onChange={setActiveTab}
          containerClassName="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs md:flex md:flex-wrap md:items-center"
          tabClassName="flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold md:min-h-0 md:px-4 md:text-sm"
          activeTabClassName="text-white"
          inactiveTabClassName="text-ink-muted hover:text-ink"
          indicatorClassName="rounded-lg bg-navy"
        />
      </SlideLeft>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-line bg-surface p-4"
            >
              <div className="ap-skeleton aspect-[4/5] w-full rounded-xl bg-canvas" />
              <div className="mt-4 space-y-2">
                <div className="ap-skeleton h-4 w-36 rounded bg-canvas" />
                <div className="ap-skeleton h-3 w-28 rounded bg-canvas" />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <div className="ap-skeleton h-10 rounded-lg bg-canvas" />
                <div className="ap-skeleton h-10 rounded-lg bg-canvas" />
              </div>
            </div>
          ))}
        </div>
      ) : counsellors.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-6 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {!configured
            ? 'Connect your Supabase project to load active counsellors.'
            : 'No active counsellors are listed right now.'}
        </FadeUp>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
          {filteredCounsellors.map((counsellor, idx) => {
            const telHref = counsellor.workPhone
              ? sanitizeTelHref(counsellor.workPhone)
              : null;

            return (
              <FadeUp
                key={counsellor.id}
                delayIndex={idx}
                className="ap-card-hover flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-xs"
              >
                <div>
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-canvas">
                    <FallbackImage
                      src={counsellor.photoUrl}
                      alt={counsellor.name}
                      className="h-full w-full object-cover object-top"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F2EDE2] to-[#E6DEC9]">
                          <User className="h-12 w-12 text-navy/35" aria-hidden="true" />
                        </div>
                      }
                    />
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-navy/80 border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Available Today
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <h3 className="font-display text-base font-bold text-ink">
                      {counsellor.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {counsellor.designation || 'Senior Advisor'}
                    </p>

                    <div className="mt-3 space-y-1.5 text-xs text-ink-muted">
                      {counsellor.state && (
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                          <span>{counsellor.state}</span>
                          <span className="ml-auto text-[11px] text-ink-subtle">EN · HI · MR</span>
                        </p>
                      )}
                      {counsellor.workPhone && (
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                          <span>{counsellor.workPhone}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2 pt-3 border-t border-line-subtle">
                  {telHref ? (
                    <a
                      href={telHref}
                      className="ap-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gold px-3 py-2 text-xs font-semibold text-navy hover:bg-gold-hover"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      Call
                    </a>
                  ) : (
                    <span className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink-subtle">
                      No Phone
                    </span>
                  )}

                  <Link
                    to="/counselling"
                    className="ap-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-navy hover:bg-surface"
                  >
                    <Calendar className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
                    Book 1:1
                  </Link>
                </div>
              </FadeUp>
            );
          })}
        </div>
      )}
    </section>
  );
}
