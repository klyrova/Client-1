import { Link } from 'react-router-dom';
import { Phone, User } from 'lucide-react';
import type { CounsellorItem } from '../../lib/homeData';
import { sanitizeTelHref } from '../../lib/media';
import { FallbackImage } from '../FallbackImage';
import { FadeUp, SlideLeft } from '../motion/MotionPrimitives';

interface CounsellorsSectionProps {
  counsellors: CounsellorItem[];
  isLoading: boolean;
  configured: boolean;
}

export function CounsellorsSection({ counsellors, isLoading, configured }: CounsellorsSectionProps) {
  return (
    <section
      id="counsellors"
      className="mx-auto w-full max-w-7xl scroll-mt-28 px-5 py-14 md:px-8 md:py-20"
    >
      <SlideLeft delayIndex={0}>
        <div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink">
            Personal support
          </h2>
          <p className="mt-2 max-w-3xl text-base leading-relaxed text-ink-muted">
            Speak directly with our senior advisors who guide students and parents across India.
          </p>
        </div>
      </SlideLeft>

      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-40 rounded-2xl" />
          ))}
        </div>
      ) : counsellors.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-8 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {!configured
            ? 'Connect your Supabase project to load active counsellors.'
            : 'No active counsellors are listed right now.'}
        </FadeUp>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {counsellors.map((counsellor, idx) => {
            const telHref = counsellor.workPhone ? sanitizeTelHref(counsellor.workPhone) : null;
            return (
              <FadeUp
                key={counsellor.id}
                delayIndex={idx}
                className="ap-card-hover rounded-2xl border border-line bg-white/90 p-5 shadow-[0_12px_32px_rgba(13,27,42,0.06)]"
              >
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-white bg-canvas shadow-md">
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
                    <h3 className="truncate font-display text-base font-bold text-ink">
                      {counsellor.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
                        Verified
                      </span>
                      <span className="text-xs text-ink-muted">{counsellor.designation || 'Senior Advisor'}</span>
                    </div>
                  </div>
                </div>
                {counsellor.workPhone && (
                  <p className="mt-4 flex items-center gap-2 border-t border-line-subtle pt-4 text-sm text-ink-muted tabular-nums">
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {counsellor.workPhone}
                  </p>
                )}
                {telHref ? (
                  <a href={telHref} className="ap-btn mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-navy">
                    Book a call <span aria-hidden="true">→</span>
                  </a>
                ) : (
                  <Link to="/counselling" className="ap-btn mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-navy">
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
