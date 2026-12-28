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
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold tracking-[0.2em] text-[#C05833] uppercase">
            Advisory team
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Personal support
          </h2>
          <p className="mt-2 font-sans text-base leading-relaxed text-[#404947]">
            Speak directly with our senior advisors who guide students and parents across India.
          </p>
        </div>
      </SlideLeft>

      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="ap-skeleton h-48 rounded-2xl" />
          ))}
        </div>
      ) : counsellors.length === 0 ? (
        <FadeUp delayIndex={1} className="mt-8 rounded-2xl border border-[#DBE5E2] bg-surface px-6 py-12 text-center text-sm text-[#707977]">
          {!configured
            ? 'Connect your Supabase project to load active counsellors.'
            : 'No active counsellors are listed right now.'}
        </FadeUp>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {counsellors.map((counsellor, idx) => {
            const telHref = counsellor.workPhone ? sanitizeTelHref(counsellor.workPhone) : null;
            return (
              <FadeUp
                key={counsellor.id}
                delayIndex={idx}
                className="ap-card-hover flex flex-col justify-between rounded-2xl border border-[#DBE5E2] bg-white p-6 shadow-[0_12px_32px_rgba(15,76,69,0.06)] transition-all duration-300 hover:border-[#0F4C45] hover:shadow-[0_16px_40px_rgba(15,76,69,0.12)] hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center gap-4">
                    <div className="size-16 shrink-0 overflow-hidden rounded-full border-2 border-[#DBE5E2] bg-[#F7FAF9] shadow-sm">
                      <FallbackImage
                        src={counsellor.photoUrl}
                        alt={counsellor.name}
                        className="h-full w-full object-cover object-top"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center bg-[#FFEDE8]">
                            <User className="h-7 w-7 text-[#C05833]" aria-hidden="true" />
                          </div>
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-bold text-ink">
                        {counsellor.name}
                      </h3>
                      <p className="mt-0.5 font-sans text-xs text-[#707977]">
                        {counsellor.designation || 'Senior Advisor'}
                      </p>
                    </div>
                  </div>
                  {counsellor.workPhone && (
                    <p className="mt-5 flex items-center gap-2 border-t border-[#EFF5F3] pt-4 font-mono text-xs text-[#404947] tabular-nums">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#C05833]" aria-hidden="true" />
                      {counsellor.workPhone}
                    </p>
                  )}
                </div>
                <div className="mt-6 pt-2">
                  {telHref ? (
                    <a href={telHref} className="ap-btn inline-flex min-h-[40px] items-center gap-2 font-sans text-xs font-semibold text-[#0F4C45] hover:text-[#C05833]">
                      Book a call <span aria-hidden="true">→</span>
                    </a>
                  ) : (
                    <Link to="/counselling" className="ap-btn inline-flex min-h-[40px] items-center gap-2 font-sans text-xs font-semibold text-[#0F4C45] hover:text-[#C05833]">
                      Book a call <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </div>
              </FadeUp>
            );
          })}
        </div>
      )}
    </section>
  );
}
