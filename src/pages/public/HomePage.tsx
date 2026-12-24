import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { IntroCurtain } from '../../components/IntroCurtain';
import { CollegeLogoMarquee } from '../../components/home/CollegeLogoMarquee';
import { CounsellorsSection } from '../../components/home/CounsellorsSection';
import { FeaturedCitiesSection } from '../../components/home/FeaturedCitiesSection';
import { HeroSection } from '../../components/home/HeroSection';
import { HowItWorksSection } from '../../components/home/HowItWorksSection';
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
  cities: [],
  counsellors: [],
  stripColleges: [],
  errors: [],
};

export function HomePage() {
  const { hash } = useLocation();
  const [data, setData] = useState<HomePageData>(INITIAL_DATA);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  return (
    <>
      <IntroCurtain />

      <HeroSection />

      {data.errors.length > 0 && (
        <div className="mx-auto mb-2 w-full max-w-6xl px-4 sm:px-6">
          <div
            role="status"
            className="rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink"
          >
            Some sections could not be loaded from Supabase ({data.errors.join(', ')}). Check your connection and access policies.
          </div>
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

      <FeaturedCitiesSection
        cities={data.cities}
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
