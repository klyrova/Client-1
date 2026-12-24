import { Bookmark, CheckCircle2, Headphones, Search } from 'lucide-react';
import { Reveal } from '../motion/MotionPrimitives';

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
      className="mx-auto w-full max-w-6xl scroll-mt-28 px-5 py-10 md:px-6 md:py-12 lg:py-16"
    >
      <Reveal as="div" delayIndex={0}>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[28px]">
          How it works
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Four calm, structured steps from discovering options to confirming your seat.
        </p>
      </Reveal>

      <div className="mt-5 grid grid-cols-1 gap-3.5 md:mt-6 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
        {steps.map(({ number, title, description, Icon }, idx) => (
          <Reveal
            key={number}
            as="div"
            delayIndex={idx}
            className="ap-card-hover flex items-start gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-xs md:block md:p-6"
          >
            <div className="shrink-0 md:flex md:items-center md:justify-between">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gold-soft font-display text-sm font-bold text-ink tabular-nums">
                {number}
              </span>
              <Icon className="hidden h-5 w-5 text-navy/80 md:block" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[15px] font-bold text-ink md:mt-5 md:text-base">
                {title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted md:mt-2">
                {description}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
