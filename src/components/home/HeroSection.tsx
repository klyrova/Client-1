import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';

export function HeroSection() {
  const navigate = useNavigate();

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const query = formData.get('q') as string;
    if (query.trim()) {
      navigate(`/colleges?search=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <section
      className="ap-hero-shell relative isolate flex min-h-[max(34rem,calc(100svh-8rem))] items-center overflow-hidden bg-[#cfe4fb] bg-cover bg-[position:72%_center] py-8 md:min-h-[max(38rem,calc(100svh-8.5rem))] md:bg-center md:py-16"
      style={{ backgroundImage: "url('/assets/frontimage.webp')" }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[var(--color-bg)]/25 via-transparent to-[var(--color-bg)]/15"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_38%,rgba(255,255,255,0.2),transparent_42%)]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center px-4 sm:px-6 md:grid-cols-12 md:px-8 lg:px-12">
        <div className="max-w-3xl rounded-[1.75rem] border border-white/70 bg-white/70 p-6 shadow-[0_24px_80px_rgba(13,27,42,0.2)] backdrop-blur-xl sm:p-8 md:col-span-8 md:p-10 lg:col-span-7">
          <p className="text-xs font-bold tracking-[0.18em] text-[#7a5a18] uppercase">
            College guidance, made clear
          </p>
          <h1 className="mt-4 max-w-[15ch] font-display text-[clamp(2.65rem,6.1vw,5rem)] leading-[0.98] font-bold tracking-[-0.045em] text-[var(--color-ink)]">
            Clear guidance for choosing the right <span className="text-[#b87908]">college</span> and course.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#334155] sm:text-lg">
            Structured, data-backed counselling for Indian students and parents—helping you compare cutoffs, fees, and career outcomes with calm clarity.
          </p>

          <form onSubmit={handleSearch} className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" aria-hidden="true" />
              <input
                type="search"
                name="q"
                placeholder="Search colleges, courses, or cities…"
                className="w-full min-h-12 pl-10 pr-4 rounded-full border border-white/80 bg-white/75 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-gold)] focus:outline-none focus:ring-1 focus:ring-[var(--color-gold)]"
              />
            </div>
            <Link
              to="/colleges"
              className="ap-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-semibold text-navy shadow-[0_10px_24px_rgba(242,169,30,0.24)] transition-all hover:bg-gold-hover sm:w-auto"
            >
              Explore colleges
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/counselling"
              className="ap-btn inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/80 bg-white/75 px-7 py-3 text-sm font-semibold text-[#0d1b2a] transition-all hover:bg-white sm:w-auto"
            >
              Talk to a counsellor
            </Link>
          </form>
        </div>
      </div>
    </section>
  );
}
