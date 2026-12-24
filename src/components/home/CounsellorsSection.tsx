import { MapPin, Phone, User } from 'lucide-react';
import type { CounsellorItem } from '../../lib/homeData';
import { sanitizeTelHref } from '../../lib/media';
import { FallbackImage } from '../FallbackImage';
import { Reveal } from '../motion/MotionPrimitives';

interface CounsellorsSectionProps {
  counsellors: CounsellorItem[];
  isLoading: boolean;
  configured: boolean;
}

export function CounsellorsSection({
  counsellors,
  isLoading,
  configured,
}: CounsellorsSectionProps) {
  return (
    <section
      id="counsellors"
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <Reveal as="div" delayIndex={0}>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
          Personal support
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Speak directly with our active advisors across India.
        </p>
      </Reveal>

      {isLoading ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:mt-6 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-line bg-surface p-4"
            >
              <div className="flex items-center gap-3.5 md:block">
                <div className="ap-skeleton h-16 w-16 shrink-0 rounded-xl bg-canvas md:aspect-[4/5] md:h-auto md:w-full" />
                <div className="min-w-0 flex-1 space-y-2 md:mt-4">
                  <div className="ap-skeleton h-4 w-36 rounded bg-canvas" />
                  <div className="ap-skeleton h-3 w-28 rounded bg-canvas" />
                  <div className="ap-skeleton h-3 w-24 rounded bg-canvas" />
                </div>
              </div>
              <div className="ap-skeleton mt-3.5 h-11 w-full rounded-lg bg-canvas md:mt-5 md:h-9" />
            </div>
          ))}
        </div>
      ) : counsellors.length === 0 ? (
        <Reveal as="div" delayIndex={1} className="mt-5 rounded-2xl border border-line bg-surface px-6 py-10 text-center text-sm text-ink-muted md:mt-6 md:py-12">
          {!configured
            ? 'Connect your Supabase project to load active counsellors.'
            : 'No active counsellors are listed right now.'}
        </Reveal>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:mt-6 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
          {counsellors.map((counsellor, idx) => {
            const telHref = counsellor.workPhone
              ? sanitizeTelHref(counsellor.workPhone)
              : null;

            return (
              <Reveal
                key={counsellor.id}
                as="article"
                delayIndex={idx}
                className="ap-card-hover flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-xs"
              >
                <div className="flex items-center gap-3.5 md:block">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-canvas md:aspect-[4/5] md:h-auto md:w-full">
                    <FallbackImage
                      src={counsellor.photoUrl}
                      alt={counsellor.name}
                      className="h-full w-full object-cover object-top"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F2EDE2] to-[#E6DEC9]">
                          <User className="h-7 w-7 text-navy/35 md:h-12 md:w-12" aria-hidden="true" />
                        </div>
                      }
                    />
                  </div>

                  <div className="min-w-0 flex-1 md:mt-4">
                    <h3 className="truncate font-display text-[15px] font-bold text-ink md:whitespace-normal md:text-base">
                      {counsellor.name}
                    </h3>
                    {counsellor.designation && (
                      <p className="mt-0.5 truncate text-xs text-ink-muted md:whitespace-normal">
                        {counsellor.designation}
                      </p>
                    )}

                    <div className="mt-1 space-y-0.5 text-xs text-ink-muted md:mt-3 md:space-y-1.5">
                      {counsellor.state && (
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                          <span className="truncate">{counsellor.state}</span>
                        </p>
                      )}
                      {counsellor.workPhone && (
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                          <span className="truncate">{counsellor.workPhone}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 md:mt-auto md:pt-5">
                  {telHref ? (
                    <a
                      href={telHref}
                      className="ap-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-xs font-semibold text-navy hover:bg-gold-hover md:min-h-0"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      Call
                    </a>
                  ) : (
                    <span className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-line bg-canvas px-4 py-2.5 text-xs font-medium text-ink-subtle md:min-h-0">
                      Phone unavailable
                    </span>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
