import { Link } from 'react-router-dom';
import { Reveal } from '../motion/MotionPrimitives';
import { ArrowRight } from 'lucide-react';
import Threads from './Threads';

export function HeroSection() {
  return (
    <div className="ap-hero-shell relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,rgba(242,169,30,0.12),transparent_56%),#090912] py-12 text-white md:py-20 lg:py-24">
      <div className="absolute inset-0 z-0 opacity-90" aria-hidden="true">
        <Threads
          color="#fff4dd"
          accentColor="#f2a91e"
          lineCount={55}
          thickness={0.6}
          softness={1.3}
          amplitude={1.7}
          speed={0.6}
          angle={25}
          enableMouseInteraction
          opacity={0.72}
        />
      </div>
      <div className="absolute inset-0 z-[1] bg-[radial-gradient(circle_at_50%_45%,transparent_0%,rgba(9,9,18,0.22)_58%,rgba(9,9,18,0.82)_100%)]" aria-hidden="true" />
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
    </div>
  );
}
