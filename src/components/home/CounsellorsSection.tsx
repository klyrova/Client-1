import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, User } from 'lucide-react';
import type { CounsellorItem } from '../../lib/homeData';
import { sanitizeTelHref } from '../../lib/media';
import { FallbackImage } from '../FallbackImage';
import { FadeUp, SlideLeft, SlidingTabs } from '../motion/MotionPrimitives';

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

export function CounsellorsSection({ counsellors, isLoading, configured }: CounsellorsSectionProps) {
  const [activeTab, setActiveTab] = useState('all');
  const filteredCounsellors = counsellors.filter((c) => {
    if (activeTab === 'all') return true;
    return `${c.name} ${c.designation}`.toLowerCase().includes(activeTab);
  });

  return (
    <section
      id="counsellors"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <SlideLeft delayIndex={0} className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
            Personal support
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Speak directly with our senior advisors who guide students and parents across India.
          </p>
        </div>
        <SlidingTabs
          ariaLabel="Filter advisors by stream"
          items={STREAM_TABS}
          activeId={activeTab}
          onChange={setActiveTab}
          containerClassName="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 shadow-xs"
          tabClassName="flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold"
          activeTabClassName="text-white"
          inactiveTabClassName="text-ink-muted hover:text-ink"
          indicatorClassName="rounded-lg bg-navy"
        />
      </SlideLeft>

      {isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-32 rounded-2xl" />
          ))}
        </div>
      ) : filteredCounsellors.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-6 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {!configured
            ? 'Connect your Supabase project to load active counsellors.'
            : 'No active counsellors are listed for this filter.'}
        </FadeUp>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {filteredCounsellors.map((counsellor, idx) => {
            const telHref = counsellor.workPhone ? sanitizeTelHref(counsellor.workPhone) : null;
            return (
              <FadeUp
                key={counsellor.id}
                delayIndex={idx}
                className="ap-card-hover rounded-2xl border border-line bg-surface p-4 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-canvas">
                    <FallbackImage
                      src={counsellor.photoUrl}
                      alt={counsellor.name}
                      className="h-full w-full object-cover object-top"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F2EDE2] to-[#E6DEC9]">
                          <User className="h-7 w-7 text-navy/35" aria-hidden="true" />
                        </div>
                      }
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold text-ink md:text-base">
                      {counsellor.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-ink-muted md:text-xs">
                      {counsellor.designation || 'Senior Advisor'}
                    </p>
                  </div>
                </div>
                {counsellor.workPhone && (
                  <p className="mt-3 flex items-center gap-1.5 border-t border-line-subtle pt-3 text-xs text-ink-muted tabular-nums">
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {counsellor.workPhone}
                  </p>
                )}
                {telHref ? (
                  <a href={telHref} className="ap-btn mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-ink">
                    Book a call <span aria-hidden="true">→</span>
                  </a>
                ) : (
                  <Link to="/counselling" className="ap-btn mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-ink">
                    Book a call <span aria-hidden="true">→</span>
                  </Link>
                )}
              </FadeUp>
            );
          })}
        </div>
      )}
    </section>
  );
}
