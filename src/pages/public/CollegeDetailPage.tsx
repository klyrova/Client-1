import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  BedDouble,
  Bookmark,
  Briefcase,
  Building2,
  Globe,
  Headphones,
  Image as ImageIcon,
  Lock,
  Map as MapIcon,
  MapPin,
  Phone,
  ShieldCheck,
  TrainFront,
  Trophy,
  X,
} from 'lucide-react';
import { FallbackImage } from '../../components/FallbackImage';
import { useAuth } from '../../context/AuthContext';
import {
  fetchCollegeDetail,
  getCollegeInitials,
  toggleSavedCollege,
  type CollegeDetailData,
  type CollegeImageItem,
} from '../../lib/catalogData';
import { sanitizeTelHref } from '../../lib/media';

export function CollegeDetailPage() {
  const { slug = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [detail, setDetail] = useState<CollegeDetailData>({
    configured: false,
    found: false,
    isAuthenticated: false,
    summary: null,
    privateDetails: null,
    isSaved: false,
    errors: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<CollegeImageItem | null>(null);

  const returnTo = `${location.pathname}${location.search}${location.hash}`;

  useEffect(() => {
    if (authLoading || !slug) return;
    let cancelled = false;
    setIsLoading(true);
    fetchCollegeDetail(slug, Boolean(user), user?.id ?? null)
      .then((result) => {
        if (!cancelled) {
          setDetail(result);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, user, authLoading]);

  const handleSave = async () => {
    if (!detail.summary) return;
    if (!user) {
      navigate('/login', { state: { from: returnTo } });
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    const result = await toggleSavedCollege(user.id, detail.summary.id, detail.isSaved);
    setDetail((prev) => ({ ...prev, isSaved: result.saved }));
    if (result.error) {
      setSaveMessage(result.error);
    }
    setSaving(false);
  };

  if (isLoading || authLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-4 w-32 animate-pulse rounded bg-line/60" />
        <div className="mt-5 h-72 animate-pulse rounded-2xl border border-line bg-surface" />
        <div className="mt-6 h-36 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );
  }

  if (!detail.found || !detail.summary) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <Link
          to="/colleges"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink md:min-h-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to colleges
        </Link>
        <div className="mt-6 rounded-2xl border border-line bg-surface px-6 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-ink">
            {!detail.configured
              ? 'Supabase not connected yet'
              : 'College not found'}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {!detail.configured
              ? 'Connect your Supabase project to view college profiles.'
              : 'This college could not be found or is not currently published.'}
          </p>
        </div>
      </div>
    );
  }

  const { summary, privateDetails } = detail;
  const locationText = [summary.city, summary.state].filter(Boolean).join(', ');
  const metaParts = [
    summary.institutionType,
    summary.establishedYear ? `Est. ${summary.establishedYear}` : '',
  ].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-8 lg:py-10">
      <Link
        to="/colleges"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink md:min-h-0"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to colleges
      </Link>

      {/* Hero summary card (public) */}
      <section className="mt-3 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs md:mt-5">
        <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#0D1B2A] via-[#1B3047] to-[#28435F] md:h-72">
          <FallbackImage
            src={summary.coverUrl}
            alt={summary.name}
            className="h-full w-full object-cover"
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F3ECE0] via-[#E9DFCD] to-[#DFD2BA]">
                <Building2 className="h-14 w-14 text-navy/30" aria-hidden="true" />
              </div>
            }
          />
        </div>

        <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:gap-5 md:p-6">
          <div className="flex min-w-0 items-start gap-3.5 md:gap-4">
            <div className="relative z-10 -mt-8 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface shadow-xs md:-mt-10 md:h-20 md:w-20">
              <FallbackImage
                src={summary.logoUrl}
                alt={`${summary.name} logo`}
                className="h-12 w-12 object-contain md:h-14 md:w-14"
                fallback={
                  <span className="font-display text-sm font-bold text-navy md:text-base">
                    {getCollegeInitials(summary.name, summary.shortName)}
                  </span>
                }
              />
            </div>

            <div className="min-w-0">
              {(summary.accreditation || metaParts.length > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] md:gap-2 md:text-xs">
                  {summary.accreditation && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800 md:px-2.5">
                      <ShieldCheck className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
                      {summary.accreditation}
                    </span>
                  )}
                  {metaParts.length > 0 && (
                    <span className="text-ink-muted">{metaParts.join(' · ')}</span>
                  )}
                </div>
              )}

              <h1 className="mt-1.5 font-display text-xl leading-snug font-bold tracking-tight text-ink md:text-3xl">
                {summary.name}
              </h1>

              {locationText && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted md:text-sm">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle md:h-4 md:w-4" aria-hidden="true" />
                  <span>{locationText}</span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 md:flex md:shrink-0 md:flex-wrap md:items-center">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-semibold transition-colors md:min-h-0 ${
                detail.isSaved
                  ? 'border-navy bg-navy text-white'
                  : 'border-line bg-surface text-ink hover:bg-canvas'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              {detail.isSaved ? 'Saved' : 'Save'}
            </button>
            <Link
              to={user ? `/compare?add=${encodeURIComponent(summary.slug)}` : '/login'}
              state={user ? undefined : { from: returnTo }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-canvas md:min-h-0"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              Compare
            </Link>
            <Link
              to={
                user
                  ? `/counselling?college=${encodeURIComponent(summary.slug)}`
                  : '/login'
              }
              state={user ? undefined : { from: returnTo }}
              className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy transition-colors hover:bg-gold-hover md:col-span-1 md:min-h-0"
            >
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              Request counselling
            </Link>
          </div>
        </div>

        {saveMessage && (
          <p className="border-t border-line-subtle px-4 py-2.5 text-xs text-rose-700 md:px-6">
            {saveMessage}
          </p>
        )}
      </section>

      {detail.errors.length > 0 && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink"
        >
          Some sections could not be loaded ({detail.errors.join(', ')}).
        </div>
      )}

      {/* GUEST VIEW: Public summary + "Log in to view full details" card */}
      {!detail.isAuthenticated ? (
        <div className="mt-6 space-y-6">
          {(summary.publicCourses.length > 0 || summary.publicRanks.length > 0) && (
            <div className="grid gap-6 lg:grid-cols-12">
              {summary.publicCourses.length > 0 && (
                <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-6 lg:col-span-8">
                  <h2 className="font-display text-lg font-bold text-ink">
                    Courses offered
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {summary.publicCourses.join(' · ')}
                  </p>
                </section>
              )}

              {summary.publicRanks.length > 0 && (
                <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-6 lg:col-span-4">
                  <h2 className="font-display text-lg font-bold text-ink">
                    Public ranking
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {summary.publicRanks.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl border border-line-subtle bg-canvas px-4 py-2.5"
                      >
                        <p className="font-display text-lg font-bold text-ink tabular-nums">
                          {r.value}
                        </p>
                        <p className="text-xs text-ink-muted">{r.label}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Clean gate card — no fabricated/blurred fake numbers */}
          <section className="rounded-2xl border border-gold-border bg-surface p-6 text-center shadow-xs md:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold-hover">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-ink md:text-2xl">
              Log in to view full details
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
              Sign in to access the full college description, address, courses with fee structure, eligibility, entrance exams, seats, rankings, placement details, hostel information, and campus gallery.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2.5 md:flex md:items-center md:justify-center md:gap-3">
              <Link
                to="/login"
                state={{ from: returnTo }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-gold px-6 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-hover md:min-h-0"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                state={{ from: returnTo }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-navy/25 bg-surface px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-navy hover:bg-canvas md:min-h-0"
              >
                Sign up
              </Link>
            </div>
          </section>
        </div>
      ) : (
        /* LOGGED-IN VIEW */
        privateDetails && (
          <div className="mt-6 space-y-6">
            {/* About / Description */}
            <section className="rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-6">
              <h2 className="font-display text-lg font-bold text-ink md:text-xl">About</h2>
              <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-ink-muted md:mt-3">
                {privateDetails.description || 'No description has been added yet.'}
              </p>
            </section>

            {/* Courses & Fee Structure */}
            <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 md:px-6 md:py-5">
                <h2 className="font-display text-lg font-bold text-ink md:text-xl">
                  Courses &amp; Fee Structure
                </h2>
                {privateDetails.academicYear && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 md:px-3 md:text-xs">
                    {privateDetails.academicYear}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto border-t border-line-subtle">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                      <th className="px-3.5 py-3 md:px-6">Course</th>
                      <th className="px-3.5 py-3 md:px-6">Annual Fee</th>
                      <th className="px-3.5 py-3 md:px-6">Eligibility</th>
                      <th className="px-3.5 py-3 md:px-6">Entrance Exam</th>
                      <th className="px-3.5 py-3 text-right md:px-6">Seats</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-subtle text-xs md:text-sm">
                    {privateDetails.courses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-sm text-ink-muted md:px-6"
                        >
                          No course fee details available yet.
                        </td>
                      </tr>
                    ) : (
                      privateDetails.courses.map((c) => (
                        <tr key={c.id} className="hover:bg-canvas/60">
                          <td className="px-3.5 py-3 font-semibold text-ink md:px-6 md:py-3.5">{c.name}</td>
                          <td className="px-3.5 py-3 text-ink tabular-nums md:px-6 md:py-3.5">
                            {c.feeText || '—'}
                          </td>
                          <td className="px-3.5 py-3 text-ink-muted md:px-6 md:py-3.5">
                            {c.eligibility || '—'}
                          </td>
                          <td className="px-3.5 py-3 text-ink-muted md:px-6 md:py-3.5">
                            {c.exam || '—'}
                          </td>
                          <td className="px-3.5 py-3 text-right text-ink tabular-nums md:px-6 md:py-3.5">
                            {c.seats !== null ? c.seats : '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Ranking + Placement */}
            <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-ink md:text-xl">Ranking</h2>
                  <Trophy className="h-5 w-5 text-navy/80" aria-hidden="true" />
                </div>
                {privateDetails.ranks.length === 0 ? (
                  <p className="mt-4 text-sm text-ink-muted">
                    No rankings recorded yet.
                  </p>
                ) : (
                  <div className="mt-3.5 grid grid-cols-3 gap-2 md:mt-4 md:gap-3">
                    {privateDetails.ranks.map((r) => (
                      <div
                        key={r.id}
                        className="min-w-0 rounded-xl border border-line-subtle bg-canvas p-2.5 md:p-4"
                      >
                        <p className="break-words font-display text-lg font-bold text-ink tabular-nums md:text-2xl">
                          {r.value}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-tight text-ink-muted md:mt-1 md:text-xs">{r.label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-ink md:text-xl">Placement</h2>
                  <Briefcase className="h-5 w-5 text-navy/80" aria-hidden="true" />
                </div>

                {!privateDetails.placementMedian &&
                !privateDetails.placementHighest &&
                !privateDetails.placementRate &&
                !privateDetails.topRecruiters ? (
                  <p className="mt-4 text-sm text-ink-muted">
                    No placement details recorded yet.
                  </p>
                ) : (
                  <>
                    <div className="mt-3.5 grid grid-cols-3 gap-2 md:mt-4 md:gap-3">
                      {privateDetails.placementMedian && (
                        <div className="min-w-0 rounded-xl border border-line-subtle bg-canvas p-2.5 md:p-4">
                          <p className="break-words font-display text-sm leading-tight font-bold text-ink tabular-nums md:text-xl">
                            {privateDetails.placementMedian}
                          </p>
                          <p className="mt-1 text-[11px] leading-tight text-ink-muted md:text-xs">Median</p>
                        </div>
                      )}
                      {privateDetails.placementHighest && (
                        <div className="min-w-0 rounded-xl border border-line-subtle bg-canvas p-2.5 md:p-4">
                          <p className="break-words font-display text-sm leading-tight font-bold text-ink tabular-nums md:text-xl">
                            {privateDetails.placementHighest}
                          </p>
                          <p className="mt-1 text-[11px] leading-tight text-ink-muted md:text-xs">Highest</p>
                        </div>
                      )}
                      {privateDetails.placementRate && (
                        <div className="min-w-0 rounded-xl border border-line-subtle bg-canvas p-2.5 md:p-4">
                          <p className="break-words font-display text-sm leading-tight font-bold text-emerald-700 tabular-nums md:text-xl">
                            {privateDetails.placementRate}
                          </p>
                          <p className="mt-1 text-[11px] leading-tight text-ink-muted md:text-xs">Placed</p>
                        </div>
                      )}
                    </div>
                    {privateDetails.topRecruiters && (
                      <p className="mt-3.5 text-xs leading-relaxed text-ink-muted md:mt-4">
                        <strong className="font-semibold text-ink">Top recruiters: </strong>
                        {privateDetails.topRecruiters}
                      </p>
                    )}
                  </>
                )}
              </section>
            </div>

            {/* Hostel + Address */}
            <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-ink md:text-xl">Hostel</h2>
                  <BedDouble className="h-5 w-5 text-navy/80" aria-hidden="true" />
                </div>

                {!privateDetails.hostelSummary &&
                !privateDetails.hostelFee &&
                !privateDetails.hostelFacilities ? (
                  <p className="mt-4 text-sm text-ink-muted">
                    No hostel details recorded yet.
                  </p>
                ) : (
                  <div className="mt-3.5 space-y-3.5 md:mt-4 md:space-y-4">
                    {privateDetails.hostelSummary && (
                      <p className="text-sm leading-relaxed text-ink-muted">
                        {privateDetails.hostelSummary}
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-2.5 md:gap-3">
                      {privateDetails.hostelFee && (
                        <div className="min-w-0 rounded-xl border border-line-subtle bg-canvas p-3 md:p-4">
                          <p className="text-[11px] text-ink-muted md:text-xs">Annual Hostel Fee</p>
                          <p className="mt-1 break-words font-display text-sm font-bold text-ink tabular-nums md:text-base">
                            {privateDetails.hostelFee}
                          </p>
                        </div>
                      )}
                      {privateDetails.hostelFacilities && (
                        <div className="min-w-0 rounded-xl border border-line-subtle bg-canvas p-3 md:p-4">
                          <p className="text-[11px] text-ink-muted md:text-xs">Facilities</p>
                          <p className="mt-1 break-words text-xs font-semibold text-ink md:text-sm">
                            {privateDetails.hostelFacilities}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-ink md:text-xl">Address</h2>
                  <MapIcon className="h-5 w-5 text-navy/80" aria-hidden="true" />
                </div>

                {!privateDetails.address &&
                !privateDetails.transitNote &&
                !privateDetails.phone &&
                !privateDetails.website ? (
                  <p className="mt-4 text-sm text-ink-muted">
                    No address details recorded yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3 text-sm">
                    {privateDetails.address && (
                      <p className="font-semibold text-ink">{privateDetails.address}</p>
                    )}
                    {privateDetails.transitNote && (
                      <p className="flex items-center gap-2 text-xs text-ink-muted">
                        <TrainFront className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                        <span>{privateDetails.transitNote}</span>
                      </p>
                    )}
                    {privateDetails.phone && (
                      <p className="flex items-center gap-2 text-xs text-ink-muted tabular-nums">
                        <Phone className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                        {sanitizeTelHref(privateDetails.phone) ? (
                          <a
                            href={sanitizeTelHref(privateDetails.phone)!}
                            className="inline-flex min-h-[44px] items-center hover:text-ink hover:underline md:inline md:min-h-0"
                          >
                            {privateDetails.phone}
                          </a>
                        ) : (
                          <span>{privateDetails.phone}</span>
                        )}
                      </p>
                    )}
                    {privateDetails.website && (
                      <p className="flex items-center gap-2 text-xs text-ink-muted">
                        <Globe className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                        <a
                          href={privateDetails.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] min-w-0 flex-1 items-center hover:text-ink hover:underline md:inline md:min-h-0 md:truncate"
                        >
                          <span className="truncate">{privateDetails.website}</span>
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Gallery (signed URLs for college-private images) */}
            <section>
              <h2 className="font-display text-xl font-bold text-ink">Gallery</h2>
              {privateDetails.gallery.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
                  No gallery images uploaded yet.
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
                  {privateDetails.gallery.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="ap-card-hover group overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-canvas">
                        <FallbackImage
                          src={img.url}
                          alt={img.caption || `${summary.name} campus photo`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          fallback={
                            <div className="flex h-full w-full items-center justify-center bg-canvas text-ink-subtle">
                              <ImageIcon className="h-8 w-8" aria-hidden="true" />
                            </div>
                          }
                        />
                      </div>
                      {img.caption && (
                        <p className="px-4 py-3 text-xs font-medium text-ink-muted">
                          {img.caption}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )
      )}

      {/* Lightbox modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery preview"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ap-modal-enter relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-surface shadow-lg"
          >
            <button
              type="button"
              aria-label="Close gallery preview"
              onClick={() => setLightboxImage(null)}
              className="absolute right-3 top-3 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-navy/80 text-white hover:bg-navy md:min-h-0 md:min-w-0 md:p-2"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxImage.url ?? ''}
              alt={lightboxImage.caption || summary.name}
              referrerPolicy="no-referrer"
              className="max-h-[75dvh] w-full bg-navy-deep object-contain"
            />
            {lightboxImage.caption && (
              <p className="px-5 py-3 text-sm text-ink">{lightboxImage.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
