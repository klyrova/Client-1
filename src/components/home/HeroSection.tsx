import { Link } from 'react-router-dom';
import { Reveal } from '../motion/MotionPrimitives';

export function HeroSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pb-10 pt-8 md:px-6 md:pb-16 md:pt-12 lg:pb-20 lg:pt-16">
      <div className="grid items-center gap-7 md:gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <Reveal as="div" immediate delayIndex={0}>
            <h1 className="font-display text-[2rem] leading-[1.12] font-bold tracking-tight text-ink md:text-[clamp(2.25rem,4.1vw,3.35rem)] md:leading-[1.08]">
              Clear guidance for choosing the right college and course.
            </h1>
          </Reveal>
          <Reveal as="div" immediate delayIndex={1}>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-muted md:mt-5 md:text-base">
              Structured, data-backed counselling for Indian students and parents—helping you compare cutoffs, fees, and career outcomes with calm clarity.
            </p>
          </Reveal>
          <Reveal as="div" immediate delayIndex={2}>
            <div className="mt-6 flex flex-col gap-3 md:mt-8 md:flex-row md:flex-wrap md:items-center">
              <Link
                to="/colleges"
                className="ap-btn inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg bg-gold px-6 py-3 text-sm font-semibold text-navy shadow-xs hover:bg-gold-hover md:min-h-0 md:w-auto"
              >
                Explore colleges
              </Link>
              <Link
                to="/counselling"
                className="ap-btn inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-navy/25 bg-surface px-6 py-3 text-sm font-semibold text-ink hover:border-navy hover:bg-canvas md:min-h-0 md:w-auto"
              >
                Talk to a counsellor
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal as="div" immediate delayIndex={3} className="lg:col-span-6">
          <div className="ap-card-hover rounded-2xl border border-line bg-surface p-2 shadow-sm md:p-2.5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-canvas">
              <img
                src="/assets/aistudio/front_image_4662be42.jpg"
                alt="Helping hand guiding a student across a gap between wooden blocks, symbolizing clear guidance and support"
                className="h-full w-full object-cover object-center"
                loading="eager"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
