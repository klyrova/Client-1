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
      className="scroll-mt-28 bg-[#0C1514] py-16 text-white md:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
        <SlideLeft delayIndex={0}>
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold tracking-[0.2em] text-[#C05833] uppercase">
              Step-by-step advisory
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              How it works
            </h2>
            <p className="mt-2 font-sans text-base leading-relaxed text-white/75">
              Four calm, structured steps from discovering options to confirming your seat.
            </p>
          </div>
        </SlideLeft>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ number, title, description, Icon }, idx) => (
            <FadeUp
              key={number}
              delayIndex={idx}
              className="ap-card-hover flex min-h-[200px] flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-6 text-white shadow-[0_16px_40px_rgba(0,0,0,0.22)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#C05833] font-mono text-sm font-bold text-white shadow-sm tabular-nums">
                  {`0${number}`}
                </span>
                <Icon className="h-6 w-6 text-[#C05833]" aria-hidden="true" />
              </div>
              <div className="mt-6">
                <h3 className="font-display text-lg font-bold text-white">
                  {title}
                </h3>
                <p className="mt-2 font-sans text-sm leading-relaxed text-white/70">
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
