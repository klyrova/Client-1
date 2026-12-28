import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { TypewriterText } from '../motion/MotionPrimitives';

export function HeroSection() {
  return (
    <section
      className="ap-hero-shell relative isolate flex min-h-[max(28rem,calc(72svh-6rem))] items-center overflow-hidden bg-[#0C1514] bg-cover bg-[position:72%_center] py-8 md:min-h-[max(32rem,calc(78svh-7rem))] md:bg-center md:py-12"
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
        <div className="max-w-2xl rounded-[1.75rem] border border-white/20 bg-white/85 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.24)] backdrop-blur-2xl sm:p-7 md:col-span-8 md:p-10 lg:col-span-6">
          <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#C05833] uppercase">
            College guidance, made clear
          </p>
          <h1 className="mt-3 max-w-[15ch] font-display text-[clamp(2.25rem,4.8vw,4rem)] leading-[1.02] font-bold tracking-tight text-[#141D1C] min-h-[7.5rem] sm:min-h-[9rem] md:min-h-[11rem]">
            <TypewriterText text="Clear guidance for choosing the right college and course." speed={28} delay={150} />
          </h1>

          <p className="mt-4 max-w-lg font-sans text-sm leading-relaxed text-[#404947] sm:text-base">
            Structured, data-backed counselling for Indian students and parents—helping you compare cutoffs, fees, and career outcomes with calm clarity.
          </p>

          <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <Link
              to="/colleges"
              className="ap-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#C05833] px-7 py-3 font-sans text-xs font-semibold text-white shadow-[0_8px_20px_rgba(192,88,51,0.25)] transition-all hover:bg-[#E17049] hover:shadow-[0_10px_24px_rgba(192,88,51,0.35)] sm:w-auto sm:text-sm"
            >
              Explore colleges
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/counselling"
              className="ap-btn inline-flex min-h-11 w-full items-center justify-center rounded-full border border-[#DBE5E2] bg-white px-7 py-3 font-sans text-xs font-semibold text-[#141D1C] shadow-sm transition-all hover:border-[#0F4C45] hover:bg-[#F7FAF9] sm:w-auto sm:text-sm"
            >
              Talk to a counsellor
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

