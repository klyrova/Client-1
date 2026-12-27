import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function HeroSection() {
  return (
    <section
      className="ap-hero-shell relative isolate flex min-h-[460px] items-center overflow-hidden bg-[#eaf4ff] bg-cover bg-[position:72%_center] py-9 md:min-h-[500px] md:bg-center md:py-16 lg:min-h-[540px] lg:py-20"
      style={{ backgroundImage: "url('/assets/frontimage.webp')" }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#edf6ff]/95 via-[#edf6ff]/85 to-[#edf6ff]/35 md:from-[#edf6ff]/95 md:via-[#edf6ff]/78 md:to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-white/20 via-transparent to-white/10"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 text-left sm:px-5 md:px-8 lg:px-12">
        <h1 className="max-w-2xl font-display text-[clamp(2rem,7vw,2.65rem)] leading-[1.12] font-bold tracking-tight text-[#0d1b2a] md:text-[clamp(2.75rem,5vw,4.25rem)]">
          Clear guidance for choosing the right <span className="text-gold">college</span> and course.
        </h1>

        <p className="mt-4 max-w-xl text-[0.98rem] leading-[1.65] text-[#334155] sm:mt-5 sm:text-base md:max-w-2xl md:text-lg md:leading-relaxed">
          Structured, data-backed counselling for Indian students and parents—helping you compare cutoffs, fees, and career outcomes with calm clarity.
        </p>

        <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center md:mt-10 md:gap-3.5">
          <Link
            to="/colleges"
            className="ap-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gold px-7 py-3.5 text-sm font-semibold text-navy shadow-md transition-all hover:bg-gold-hover sm:w-auto"
          >
            Explore colleges
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/counselling"
            className="ap-btn inline-flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[#0d1b2a]/20 bg-white/75 px-7 py-3.5 text-sm font-semibold text-[#0d1b2a] transition-all hover:border-[#0d1b2a]/35 hover:bg-white sm:w-auto"
          >
            Talk to a counsellor
          </Link>
        </div>
      </div>
    </section>
  );
}
