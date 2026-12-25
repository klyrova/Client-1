import { Link } from 'react-router-dom';
import { Reveal } from '../motion/MotionPrimitives';
import { ArrowRight } from 'lucide-react';

export function HeroSection() {
  return (
    <div className="relative bg-[#0d1b2a] text-white py-12 md:py-20 lg:py-24">
      <section className="mx-auto w-full max-w-4xl px-5 text-center md:px-6">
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
    </div>
  );
}
