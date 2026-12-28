import { useEffect, useRef, useState } from 'react';

interface Statistic {
  value: number;
  suffix: string;
  heading: string;
  description: string;
}

const STATISTICS: Statistic[] = [
  {
    value: 500,
    suffix: '+',
    heading: 'Students Guided',
    description: 'Student support',
  },
  {
    value: 100,
    suffix: '+',
    heading: 'Partner Colleges',
    description: 'Across destinations',
  },
  {
    value: 25,
    suffix: '+',
    heading: 'Courses Available',
    description: 'Academic options',
  },
  {
    value: 1,
    suffix: ':1',
    heading: 'Counselling Support',
    description: 'Personalized guidance',
  },
];

const COUNT_DURATION_MS = 1800;

export function StatsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(false);
  const [counts, setCounts] = useState(() => STATISTICS.map(() => 0));

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || hasEnteredViewport) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setHasEnteredViewport(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [hasEnteredViewport]);

  useEffect(() => {
    if (!hasEnteredViewport) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reduceMotion) {
      setCounts(STATISTICS.map((statistic) => statistic.value));
      return;
    }

    let frameId = 0;
    let startTime: number | null = null;
    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / COUNT_DURATION_MS, 1);
      const easedProgress = 1 - (1 - progress) ** 3;

      setCounts(
        STATISTICS.map((statistic) =>
          Math.round(statistic.value * easedProgress),
        ),
      );

      if (progress < 1) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [hasEnteredViewport]);

  return (
    <section
      ref={sectionRef}
      aria-label="Arthaprakriya at a glance"
      className="w-full bg-gradient-to-r from-[var(--color-surface)] via-[#13263a] to-[var(--color-bg)] text-center"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-7 px-4 py-9 sm:px-6 md:gap-y-9 md:py-11 lg:grid-cols-4 lg:gap-y-0 lg:py-12">
        {STATISTICS.map((statistic, index) => (
          <div
            key={statistic.heading}
            className={`flex min-w-0 flex-col items-center justify-center px-2 sm:px-4 ${
              index % 2 === 0 ? 'border-r border-white/20' : ''
            } ${index < 3 ? 'lg:border-r lg:border-white/20' : ''}`}
          >
            <p
              className="font-display text-4xl leading-none font-semibold tracking-tight tabular-nums text-[#F5AD18] sm:text-[42px]"
              aria-label={`${statistic.value}${statistic.suffix}`}
            >
              {counts[index].toLocaleString('en-IN')}
              {statistic.suffix}
            </p>
            <h2 className="mt-3 text-sm font-semibold text-white sm:text-base">
              {statistic.heading}
            </h2>
            <p className="mt-1 text-xs text-white/65">
              {statistic.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
