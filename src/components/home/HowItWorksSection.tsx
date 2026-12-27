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
      className="scroll-mt-28 bg-gradient-to-br from-[#101c2b] via-[#111f30] to-[#070d21] py-14 text-white md:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
        <SlideLeft delayIndex={0}>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white">
            How it works
          </h2>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-white/70">
            Four calm, structured steps from discovering options to confirming your seat.
          </p>
        </SlideLeft>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ number, title, description, Icon }, idx) => (
            <FadeUp
              key={number}
              delayIndex={idx}
              className="ap-card-hover flex min-h-[180px] items-start gap-4 rounded-2xl border border-white/20 bg-white/[0.08] p-5 text-white shadow-[0_16px_40px_rgba(0,0,0,0.18)] backdrop-blur-xl md:p-6"
            >
              <div className="shrink-0">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gold font-display text-sm font-bold text-navy shadow-sm tabular-nums">
                  {number}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-white">
                    {title}
                  </h3>
                  <Icon className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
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
