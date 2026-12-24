import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, PlusCircle, Search, X } from 'lucide-react';
import {
  addCompareSlug,
  getCompareSlugs,
  MAX_COMPARE_COLLEGES,
  removeCompareSlug,
} from '../../lib/compareStore';
import {
  fetchCompareCatalog,
  type CompareCollegeRecord,
} from '../../lib/studentData';

const COMPARE_ROWS: {
  key: keyof Pick<
    CompareCollegeRecord,
    | 'location'
    | 'courses'
    | 'annualFee'
    | 'eligibility'
    | 'rank'
    | 'accreditation'
    | 'placement'
    | 'hostel'
  >;
  label: string;
}[] = [
  { key: 'location', label: 'Location' },
  { key: 'courses', label: 'Courses' },
  { key: 'annualFee', label: 'Annual fee' },
  { key: 'eligibility', label: 'Eligibility' },
  { key: 'rank', label: 'Rank' },
  { key: 'accreditation', label: 'Accreditation' },
  { key: 'placement', label: 'Placement' },
  { key: 'hostel', label: 'Hostel' },
];

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [catalog, setCatalog] = useState<CompareCollegeRecord[]>([]);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() => getCompareSlugs());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const addParam = searchParams.get('add')?.trim();
    if (addParam) {
      const res = addCompareSlug(addParam);
      setSelectedSlugs(res.slugs);
      if (res.limitReached) {
        setNotice(`You can compare up to ${MAX_COMPARE_COLLEGES} colleges at a time.`);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    fetchCompareCatalog()
      .then((res) => {
        if (cancelled) return;
        setCatalog(res.colleges);
        setError(res.error);
        setIsLoading(false);
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedColleges = useMemo(() => {
    return selectedSlugs
      .map((slug) => catalog.find((c) => c.slug === slug || c.id === slug))
      .filter((c): c is CompareCollegeRecord => Boolean(c));
  }, [catalog, selectedSlugs]);

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return catalog.filter((col) => {
      if (selectedSlugs.includes(col.slug)) return false;
      if (!q) return true;
      return (
        col.name.toLowerCase().includes(q) ||
        col.city.toLowerCase().includes(q) ||
        col.state.toLowerCase().includes(q)
      );
    });
  }, [catalog, pickerQuery, selectedSlugs]);

  const handleRemove = (slug: string) => {
    setNotice(null);
    setSelectedSlugs(removeCompareSlug(slug));
  };

  const handleAdd = (slug: string) => {
    setNotice(null);
    const res = addCompareSlug(slug);
    setSelectedSlugs(res.slugs);
    if (res.limitReached) {
      setNotice(`Maximum of ${MAX_COMPARE_COLLEGES} colleges reached.`);
    }
    setPickerOpen(false);
    setPickerQuery('');
  };

  const slots: (CompareCollegeRecord | null)[] = Array.from(
    { length: MAX_COMPARE_COLLEGES },
    (_, i) => selectedColleges[i] ?? null,
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-10 lg:py-12">
      <div className="flex flex-col-reverse gap-1.5 md:flex-row md:items-end md:justify-between md:gap-3">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-tight text-ink md:text-[34px]">
            Compare colleges
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Compare up to 3 shortlisted colleges side by side across location, courses, fees, eligibility, rank, placement, and hostel.
          </p>
        </div>
        <Link
          to="/saved"
          className="inline-flex min-h-[44px] w-fit items-center gap-1.5 text-xs font-semibold text-ink hover:text-gold-hover md:min-h-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to saved colleges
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

      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs md:mt-8">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <th className="w-40 p-4 align-top md:w-48 md:p-5">
                  <p className="text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                    Comparison
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-ink">
                    Up to 3 colleges
                  </p>
                </th>

                {slots.map((col, idx) => (
                  <th
                    key={col?.id ?? `empty-${idx}`}
                    className="w-1/4 border-l border-line-subtle p-4 align-top md:p-5"
                  >
                    {isLoading ? (
                      <div className="h-16 animate-pulse rounded-xl bg-canvas" />
                    ) : col ? (
                      <div className="flex flex-col items-start gap-2.5 md:flex-row md:items-start md:justify-between md:gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/colleges/${encodeURIComponent(col.slug)}`}
                            className="inline-flex min-h-[44px] items-center font-display text-sm font-bold leading-snug text-ink hover:text-gold-hover md:inline md:min-h-0"
                          >
                            {col.name}
                          </Link>
                          <p className="mt-1 text-xs font-normal text-ink-muted">
                            {[col.city, col.state].filter(Boolean).join(', ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemove(col.slug)}
                          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-md border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 md:min-h-0 md:px-2 md:text-[11px]"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                        className="flex h-16 min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-canvas/50 text-xs font-semibold text-ink-muted transition-colors hover:border-navy hover:text-ink"
                      >
                        <PlusCircle className="h-4 w-4" aria-hidden="true" />
                        Add college
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-line-subtle text-sm">
              {COMPARE_ROWS.map((row) => (
                <tr key={row.key}>
                  <th className="p-5 text-xs font-semibold text-ink-muted">
                    {row.label}
                  </th>
                  {slots.map((col, idx) => (
                    <td
                      key={`${row.key}-${col?.id ?? idx}`}
                      className="border-l border-line-subtle p-5 text-xs leading-relaxed text-ink tabular-nums"
                    >
                      {!col ? (
                        <span className="text-ink-subtle">—</span>
                      ) : row.key === 'accreditation' && col.accreditation !== '—' ? (
                        <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                          {col.accreditation}
                        </span>
                      ) : (
                        col[row.key]
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add college picker modal */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add college to compare"
          onClick={() => setPickerOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/60 p-3 md:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-lg"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-lg font-bold text-ink">
                Add college to compare
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setPickerOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-ink-muted hover:text-ink md:min-h-0 md:min-w-0 md:p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col p-4">
              <div className="relative shrink-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  type="search"
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Search college or city..."
                  className="min-h-[44px] w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
                />
              </div>

              <ul className="mt-3 min-h-0 flex-1 divide-y divide-line-subtle overflow-y-auto">
                {pickerResults.length === 0 ? (
                  <li className="py-8 text-center text-xs text-ink-muted">
                    No colleges available to add.
                  </li>
                ) : (
                  pickerResults.map((col) => (
                    <li key={col.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {col.name}
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {[col.city, col.state].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAdd(col.slug)}
                        className="min-h-[44px] shrink-0 rounded-lg bg-gold px-4 py-1.5 text-xs font-semibold text-navy hover:bg-gold-hover md:min-h-0 md:px-3"
                      >
                        Add
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
