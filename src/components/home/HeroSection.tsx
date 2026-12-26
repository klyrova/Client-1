import { Link } from 'react-router-dom';
import { Reveal } from '../motion/MotionPrimitives';
import { ArrowRight } from 'lucide-react';
import BackgroundPaths from '../kokonutui/background-paths';

export function HeroSection() {
  return (
    <BackgroundPaths
      className="ap-hero-shell min-h-[430px] bg-[#090912] bg-[radial-gradient(ellipse_at_50%_0%,rgba(242,169,30,0.12),transparent_56%)] py-12 text-[#f6e5c4] md:min-h-[500px] md:py-16 lg:min-h-[540px] lg:py-20"
      count={42}
      spread={0.72}
      angle={-8}
      speed={0.45}
      interactive
    >
      <section className="relative z-10 mx-auto w-full max-w-4xl px-5 text-center md:px-6">
        <Reveal as="div" immediate delayIndex={0}>
          <h1 className="font-display text-[2.25rem] leading-[1.15] font-bold tracking-tight text-white md:text-[clamp(2.75rem,5vw,4.25rem)]">
            Clear guidance for choosing the right <span className="text-gold">college</span> and course.
          </h1>
        </Reveal>

        <Reveal as="div" immediate delayIndex={1}>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 md:text-lg">
            Structured, data-backed counselling for Indian students and parents—helping you compare cutoffs, fees, and career outcomes with calm clarity.
          </p>
        </Reveal>

        <Reveal as="div" immediate delayIndex={2}>
          <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row md:mt-10">
            <Link
              to="/colleges"
              className="ap-btn inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gold px-7 py-3.5 text-sm font-semibold text-navy shadow-md hover:bg-gold-hover transition-all"
            >
              Explore colleges
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/counselling"
              className="ap-btn inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center rounded-xl border border-white/25 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all"
            >
              Talk to a counsellor
            </Link>
          </div>
        </Reveal>
      </section>
    </BackgroundPaths>
  );
}
