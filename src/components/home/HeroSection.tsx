import { Link } from 'react-router-dom';
import { Reveal } from '../motion/MotionPrimitives';
import { Sparkles, Users, Award, ShieldCheck } from 'lucide-react';
import { HeroStrandsCanvas } from './HeroStrandsCanvas';

export function HeroSection() {
  return (
    <div className="relative bg-[#04040d] text-white overflow-hidden">
      {/* Neon strands canvas background */}
      <HeroStrandsCanvas />

      {/* Radial scrim / gradient overlay so text holds even where fibers are brightest */}
      <div className="absolute inset-0 bg-radial-gradient from-[#04040d]/85 via-[#04040d]/60 to-[#04040d]/85 pointer-events-none" />

      <section className="relative mx-auto w-full max-w-6xl px-5 pb-12 pt-8 md:px-6 md:pb-16 md:pt-12 lg:pb-20 lg:pt-16">
        <div className="grid items-center gap-8 md:gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7 z-10">
            <Reveal as="div" immediate delayIndex={0}>
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1.5 text-xs font-medium text-gold backdrop-blur-md mb-6">
                <Sparkles className="h-3.5 w-3.5 text-gold animate-pulse" aria-hidden="true" />
                <span>Admissions open for 2027 · Engineering, Medical, Management & Pharmacy</span>
              </div>
            </Reveal>

            <Reveal as="div" immediate delayIndex={1}>
              <h1 className="font-display text-[2.25rem] leading-[1.08] font-bold tracking-tight text-white md:text-[clamp(2.5rem,4.5vw,3.75rem)]">
                Clear guidance for choosing the right college.
              </h1>
            </Reveal>

            <Reveal as="div" immediate delayIndex={2}>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 md:mt-5 md:text-lg">
                Structured, data-backed counselling for Indian students and parents—helping you compare cutoffs, fees, and career outcomes with calm clarity.
              </p>
            </Reveal>

            <Reveal as="div" immediate delayIndex={3}>
              <div className="mt-7 flex flex-col gap-3.5 md:mt-9 md:flex-row md:flex-wrap md:items-center">
                <Link
                  to="/colleges"
                  className="inline-flex min-h-[46px] w-full items-center justify-center whitespace-nowrap rounded-xl bg-gold px-7 py-3.5 text-sm font-semibold text-navy shadow-lg shadow-gold/20 hover:bg-gold-hover transition-all md:min-h-0 md:w-auto"
                >
                  Explore colleges
                </Link>
                <Link
                  to="/counselling"
                  className="inline-flex min-h-[46px] w-full items-center justify-center whitespace-nowrap rounded-xl border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all md:min-h-0 md:w-auto"
                >
                  Talk to advisor
                </Link>
              </div>
            </Reveal>
          </div>

          <Reveal as="div" immediate delayIndex={4} className="lg:col-span-5 z-10">
            <div className="relative rounded-2xl border border-white/15 bg-gradient-to-b from-white/10 to-white/5 p-3 shadow-2xl backdrop-blur-xl">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-900">
                <img
                  src="/assets/aistudio/advisor_ac268d6b.jpg"
                  alt="1:1 College Counselling advisor holding a tablet with professional confidence"
                  className="h-full w-full object-cover object-top"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-display text-sm font-bold text-white">1:1 College Counselling</p>
                    <p className="text-[11px] text-slate-300">JoSAA · NEET · CUET · MBA</p>
                  </div>
                  <span className="rounded-full bg-gold/90 px-2.5 py-1 text-[11px] font-bold text-navy shadow">
                    2027 Intake
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Stats bar */}
      <div className="relative z-10 border-t border-white/10 bg-[#04040d]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-4 md:px-6 md:py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold/15 text-gold">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">Students guided</p>
              <p className="font-display text-base font-bold text-white md:text-lg">50,000+</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold/15 text-gold">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">Seat match rate</p>
              <p className="font-display text-base font-bold text-white md:text-lg">98.4%</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold/15 text-gold">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">Verified campuses</p>
              <p className="font-display text-base font-bold text-white md:text-lg">600+</p>
            </div>
          </div>

          <div className="hidden text-xs font-medium text-slate-400 lg:block">
            Move pointer to bend strands · Click to send a pulse
          </div>
        </div>
      </div>
    </div>
  );
}
