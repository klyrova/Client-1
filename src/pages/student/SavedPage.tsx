import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bookmark,
  Building2,
  MapPin,
  Trash2,
} from 'lucide-react';
import { FallbackImage } from '../../components/FallbackImage';
import { useAuth } from '../../context/AuthContext';
import { FadeUp } from '../../components/motion/MotionPrimitives';
import {
  addCompareSlug,
  getCompareSlugs,
  MAX_COMPARE_COLLEGES,
} from '../../lib/compareStore';
import {
  fetchSavedColleges,
  removeSavedCollege,
  type SavedCollegeCard,
} from '../../lib/studentData';

export function SavedPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<SavedCollegeCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [compareSlugs, setCompareSlugs] = useState<string[]>(() => getCompareSlugs());
  const [notice, setNotice] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setIsLoading(true);
    fetchSavedColleges(user.id)
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setError(res.error);
        setIsLoading(false);
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleRemove = async (collegeId: string) => {
    if (!user) return;
    setRemovingId(collegeId);
    setNotice(null);
    const err = await removeSavedCollege(user.id, collegeId);
    if (err) {
      setNotice(err);
    } else {
      setItems((prev) => prev.filter((item) => item.id !== collegeId));
    }
    setRemovingId(null);
  };

  const handleAddToCompare = (slug: string) => {
    setNotice(null);
    const res = addCompareSlug(slug);
    setCompareSlugs(res.slugs);
    if (res.limitReached) {
      setNotice(`You can compare up to ${MAX_COMPARE_COLLEGES} colleges at a time.`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-10 lg:py-12">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 md:justify-start md:gap-3">
            <h1 className="font-display text-[28px] font-bold tracking-tight text-ink md:text-[34px]">
              Saved colleges
            </h1>
            {!isLoading && (
              <span className="shrink-0 rounded-full border border-gold-border bg-gold-soft px-3 py-0.5 text-xs font-semibold text-ink tabular-nums">
                {items.length} saved
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            Your shortlisted institutions. Add up to 3 colleges to compare side by side.
          </p>
        </div>

        <Link
          to="/compare"
          className="inline-flex min-h-[44px] w-fit items-center gap-2 whitespace-nowrap rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink shadow-xs transition-colors hover:bg-canvas md:min-h-0"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          Compare ({compareSlugs.length})
        </Link>
      </div>

      {(error || notice) && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs font-medium text-ink"
        >
          {notice ?? error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <div className="aspect-[16/10] animate-pulse bg-canvas" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-24 animate-pulse rounded bg-canvas" />
                <div className="h-5 w-48 animate-pulse rounded bg-canvas" />
                <div className="h-9 w-full animate-pulse rounded-lg bg-canvas" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-line bg-surface px-6 py-16 text-center shadow-xs">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold-hover">
            <Bookmark className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink">
            No saved colleges yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
            Save colleges from their detail pages to build your shortlist and compare them here.
          </p>
          <Link
            to="/colleges"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-gold px-6 py-2.5 text-sm font-semibold text-navy hover:bg-gold-hover md:min-h-0"
          >
            Explore colleges
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:mt-8 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {items.map((college, index) => {
            const location = [college.city, college.state].filter(Boolean).join(', ');
            const inCompare = compareSlugs.includes(college.slug);

            return (
              <FadeUp
                key={college.id}
                as="article"
                delayIndex={index}
                className="ap-card-hover flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs"
              >
                <Link
                  to={`/colleges/${encodeURIComponent(college.slug)}`}
                  className="aspect-[16/10] w-full overflow-hidden bg-canvas"
                >
                  <FallbackImage
                    src={college.coverUrl}
                    alt={college.name}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F2EDE2] to-[#E6DEC9]">
                        <Building2 className="h-9 w-9 text-navy/35" aria-hidden="true" />
                      </div>
                    }
                  />
                </Link>

                <div className="flex flex-1 flex-col p-4 md:p-5">
                  {(college.accreditation || college.bestRank) && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      {college.accreditation ? (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                          {college.accreditation}
                        </span>
                      ) : (
                        <span />
                      )}
                      {college.bestRank && (
                        <span className="font-semibold text-ink-muted tabular-nums">
                          {college.bestRank}
                        </span>
                      )}
                    </div>
                  )}

                  <Link
                    to={`/colleges/${encodeURIComponent(college.slug)}`}
                    className="mt-2.5 flex min-h-[44px] items-center font-display text-lg font-bold leading-snug text-ink hover:text-gold-hover md:block md:min-h-0"
                  >
                    {college.name}
                  </Link>

                  {location && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                      <span className="truncate">{location}</span>
                    </p>
                  )}

                  {(college.annualFee || college.placementMedian) && (
                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line-subtle pt-3.5 text-xs">
                      <div>
                        <p className="text-ink-subtle">Annual Fee</p>
                        <p className="mt-0.5 font-semibold text-ink tabular-nums">
                          {college.annualFee || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-ink-subtle">Median Package</p>
                        <p className="mt-0.5 font-semibold text-ink tabular-nums">
                          {college.placementMedian || '—'}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mt-auto flex items-center gap-2.5 pt-4 md:pt-5">
                    {inCompare ? (
                      <Link
                        to="/compare"
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:bg-navy-hover md:min-h-0"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                        In compare
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAddToCompare(college.slug)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-gold px-3 py-2 text-xs font-semibold text-navy transition-colors hover:bg-gold-hover md:min-h-0"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                        Add to compare
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={removingId === college.id}
                      onClick={() => void handleRemove(college.id)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-surface px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60 md:min-h-0 md:px-3"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              </FadeUp>
            );
          })}
        </div>
      )}
    </div>
  );
}
