import { useEffect, useState } from 'react';
import { CollegeLogoMarquee } from '../../components/home/CollegeLogoMarquee';
import { CounsellorsSection } from '../../components/home/CounsellorsSection';
import { FeaturedStatesSection } from '../../components/home/FeaturedStatesSection';
import { HeroSection } from '../../components/home/HeroSection';
import { HowItWorksSection } from '../../components/home/HowItWorksSection';
import { StatsSection } from '../../components/home/StatsSection';
import { TopCollegesSection } from '../../components/home/TopCollegesSection';
import { fetchHomePageData, type HomePageData } from '../../lib/homeData';

const INITIAL_DATA: HomePageData = {
  configured: false,
  announcements: [],
  streams: [],
  rankRows: [],
  collegesById: {},
  collegesBySlug: {},
  coursesByCollegeId: {},
  states: [],
  counsellors: [],
  stripColleges: [],
  errors: [],
};

export function HomePage() {
  const [data, setData] = useState<HomePageData>(INITIAL_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  const fetchData = () => {
    setIsLoading(true);
    let cancelled = false;
    fetchHomePageData()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  };

  useEffect(() => {
    const cleanup = fetchData();
    return cleanup;
  }, [retryCount]);

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
  };

  const hasErrors = data.errors.length > 0;

  return (
    <>
      <HeroSection />
      <StatsSection />

      <section
        id="trust-badges"
        className="mx-auto w-full max-w-7xl scroll-mt-28 px-4 sm:px-6 py-12 md:px-8 md:py-16"
      >
        <div className="flex flex-wrap justify-center gap-6 md:gap-10 opacity-75">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted tracking-[0.12em] uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            NAAC Accredited Partners
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted tracking-[0.12em] uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            NIRF Ranked Institutions
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted tracking-[0.12em] uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Verified Counsellors
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted tracking-[0.12em] uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            SSL Secured Platform
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted tracking-[0.12em] uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Student Data Privacy
          </div>
        </div>
      </section>

      {hasErrors && (
        <div className="mx-auto mb-2 w-full max-w-6xl px-4 sm:px-6">
          <div
            role="status"
            className="rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink"
          >
            Some sections could not be loaded from Supabase ({data.errors.join(', ')}). Check your connection and access policies.
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 mx-auto ap-btn inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-gold bg-gold px-5 py-2 text-xs font-semibold text-navy hover:bg-gold-hover transition-colors"
          >
            Try again
          </button>
        </div>
      )}

      <TopCollegesSection
        streams={data.streams}
        rankRows={data.rankRows}
        collegesById={data.collegesById}
        collegesBySlug={data.collegesBySlug}
        coursesByCollegeId={data.coursesByCollegeId}
        isLoading={isLoading}
        configured={data.configured}
      />

      <FeaturedStatesSection
        states={data.states}
        isLoading={isLoading}
        configured={data.configured}
      />

      <HowItWorksSection />

      <CounsellorsSection
        counsellors={data.counsellors}
        isLoading={isLoading}
        configured={data.configured}
      />

      <CollegeLogoMarquee
        colleges={data.stripColleges}
        isLoading={isLoading}
        configured={data.configured}
      />
    </>
  );
}
