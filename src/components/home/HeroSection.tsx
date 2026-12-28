import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { TypewriterText } from '../motion/MotionPrimitives';

export function HeroSection() {
  return (
    <section
      className="ap-hero-shell relative isolate flex min-h-[max(36rem,calc(100svh-8rem))] items-center overflow-hidden bg-[#0C1514] bg-cover bg-[position:72%_center] py-12 md:min-h-[max(40rem,calc(100svh-8.5rem))] md:bg-center md:py-20"
      style={{ backgroundImage: "url('/assets/frontimage.webp')" }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0C1514]/90 via-[#0C1514]/75 to-[#0C1514]/40"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_38%,rgba(15,76,69,0.35),transparent_55%)]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center px-5 sm:px-6 md:grid-cols-12 md:px-8 lg:px-12">
        <div className="max-w-3xl rounded-[2rem] border border-white/20 bg-white/85 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-2xl sm:p-8 md:col-span-8 md:p-12 lg:col-span-7">
          <p className="font-mono text-xs font-semibold tracking-[0.2em] text-[#C05833] uppercase">
            College guidance, made clear
          </p>
          <h1 className="mt-4 max-w-[15ch] font-display text-[clamp(2.75rem,6.2vw,5.25rem)] leading-[0.98] font-bold tracking-tight text-[#141D1C]">
            <TypewriterText text="Clear guidance for choosing the right college and course." speed={28} delay={150} />
          </h1>

          <p className="mt-5 max-w-xl font-sans text-base leading-relaxed text-[#404947] sm:text-lg">
            Structured, data-backed counselling for Indian students and parents—helping you compare cutoffs, fees, and career outcomes with calm clarity.
          </p>

          <div className="mt-8 flex flex-col items-stretch gap-3.5 sm:flex-row sm:items-center">
            <Link
              to="/colleges"
              className="ap-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C05833] px-8 py-3.5 font-sans text-sm font-semibold text-white shadow-[0_10px_24px_rgba(192,88,51,0.3)] transition-all hover:bg-[#E17049] hover:shadow-[0_12px_28px_rgba(192,88,51,0.4)] sm:w-auto"
            >
              Explore colleges
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/counselling"
              className="ap-btn inline-flex min-h-12 w-full items-center justify-center rounded-full border border-[#DBE5E2] bg-white px-8 py-3.5 font-sans text-sm font-semibold text-[#141D1C] shadow-sm transition-all hover:border-[#0F4C45] hover:bg-[#F7FAF9] sm:w-auto"
            >
              Talk to a counsellor
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

