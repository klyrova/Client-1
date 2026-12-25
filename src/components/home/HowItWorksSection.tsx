import { Bookmark, CheckCircle2, Headphones, Search } from 'lucide-react';
import { SlideLeft, FadeUp } from '../motion/MotionPrimitives';

const steps = [
  {
    number: 1,
    title: 'Explore colleges',
    description:
      'Browse courses, cutoffs, fees, and curated picks across streams and cities.',
    Icon: Search,
  },
  {
    number: 2,
    title: 'Shortlist',
    description:
      'Save your preferred colleges in one organised list to compare side by side.',
    Icon: Bookmark,
  },
  {
    number: 3,
    title: 'Talk to a counsellor',
    description:
      'Review your shortlist with an advisor to resolve questions with confidence.',
    Icon: Headphones,
  },
  {
    number: 4,
    title: 'Apply',
    description:
      'Complete choice-filling, document checks, and counselling rounds on schedule.',
    Icon: CheckCircle2,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-28 bg-[#070d21] py-12 text-white md:py-14"
    >
      <div className="mx-auto w-full max-w-6xl px-5 md:px-6">
        <SlideLeft delayIndex={0}>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white md:text-[28px]">
            How it works
          </h2>
          <p className="mt-1.5 text-sm text-white/70">
            Four calm, structured steps from discovering options to confirming your seat.
          </p>
        </SlideLeft>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ number, title, description, Icon }, idx) => (
            <FadeUp
              key={number}
              delayIndex={idx}
              className="ap-card-hover flex min-h-[150px] items-start gap-3.5 rounded-2xl border border-white/10 bg-[#f8f6ef] p-4 text-[#111827] shadow-[0_8px_24px_rgba(0,0,0,0.16)] md:p-5"
            >
              <div className="shrink-0">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white font-display text-xs font-bold text-[#111827] shadow-sm tabular-nums">
                  {number}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-[15px] font-bold text-[#111827]">
                    {title}
                  </h3>
                  <Icon className="h-5 w-5 shrink-0 text-[#111827]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#4b5563]">
                  {description}
                </p>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}
