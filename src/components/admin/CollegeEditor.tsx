import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Image as ImageIcon,
  Lock,
  Plus,
  Save,
  Upload,
} from 'lucide-react';
import { FallbackImage } from '../FallbackImage';
import {
  EMPTY_COLLEGE_FORM,
  fetchCollegeForEdit,
  fetchEditorLookups,
  saveCollegeCourseTag,
  saveCollegeDetails,
  saveCollegeRankEntry,
  slugify,
  updateCollegeStatus,
  uploadCollegeImage,
  type AdminCollegeCourseRow,
  type AdminCollegeImage,
  type AdminCollegeRankRow,
  type AdminLookupOption,
  type AdminStreamRecord,
  type CollegeDetailsForm,
  type CollegeStatus,
} from '../../lib/adminData';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusBanner } from './StatusBanner';

type EditorTab = 'details' | 'images' | 'courses' | 'ranks';

interface CollegeEditorProps {
  collegeId?: string;
}

const TABS: { id: EditorTab; label: string }[] = [
  { id: 'details', label: 'Details' },
  { id: 'images', label: 'Images' },
  { id: 'courses', label: 'Courses' },
  { id: 'ranks', label: 'Ranks' },
];

export function CollegeEditor({ collegeId }: CollegeEditorProps) {
  const navigate = useNavigate();
  const isCreate = !collegeId;

  const [tab, setTab] = useState<EditorTab>('details');
  const [form, setForm] = useState<CollegeDetailsForm>(EMPTY_COLLEGE_FORM);
  const [images, setImages] = useState<AdminCollegeImage[]>([]);
  const [courseRows, setCourseRows] = useState<AdminCollegeCourseRow[]>([]);
  const [rankRows, setRankRows] = useState<AdminCollegeRankRow[]>([]);

  const [states, setStates] = useState<AdminLookupOption[]>([]);
  const [cities, setCities] = useState<AdminLookupOption[]>([]);
  const [streams, setStreams] = useState<AdminStreamRecord[]>([]);
  const [allCourses, setAllCourses] = useState<{ id: string; name: string; streamId: string }[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  // Image upload state
  const [imageKind, setImageKind] = useState<'logo' | 'cover' | 'gallery'>('gallery');
  const [imageRestricted, setImageRestricted] = useState(false);
  const [imageCaption, setImageCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // New course tag state
  const [editingCourseOriginalId, setEditingCourseOriginalId] = useState<string | null>(null);
  const [tagCourseId, setTagCourseId] = useState('');
  const [tagFee, setTagFee] = useState('');
  const [tagQualification, setTagQualification] = useState('');
  const [tagMinPct, setTagMinPct] = useState('');
  const [tagExam, setTagExam] = useState('');
  const [tagSeats, setTagSeats] = useState('');
  const [savingTag, setSavingTag] = useState(false);

  // New rank entry state
  const [editingRankOriginalStreamId, setEditingRankOriginalStreamId] = useState<string | null>(null);
  const [rankStreamId, setRankStreamId] = useState('');
  const [rankNirf, setRankNirf] = useState('');
  const [rankYear, setRankYear] = useState(String(new Date().getFullYear()));
  const [rankPickOrder, setRankPickOrder] = useState('');
  const [savingRank, setSavingRank] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    const lookups = await fetchEditorLookups();
    setStates(lookups.states);
    setCities(lookups.cities);
    setStreams(lookups.streams);
    setAllCourses(lookups.courses);

    if (lookups.courses.length > 0 && !tagCourseId) {
      setTagCourseId(lookups.courses[0].id);
    }
    if (lookups.streams.length > 0 && !rankStreamId) {
      setRankStreamId(lookups.streams[0].id);
    }

    if (collegeId) {
      const data = await fetchCollegeForEdit(collegeId);
      if (data.error || !data.form) {
        setBanner({ type: 'error', message: data.error ?? 'College not found.' });
      } else {
        setForm(data.form);
        setImages(data.images);
        setCourseRows(data.courses);
        setRankRows(data.ranks);
      }
    }
    setIsLoading(false);
  }, [collegeId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredCities = useMemo(() => {
    if (!form.stateId) return cities;
    return cities.filter((c) => !c.stateId || c.stateId === form.stateId);
  }, [cities, form.stateId]);

  const updateField = <K extends keyof CollegeDetailsForm>(
    key: K,
    value: CollegeDetailsForm[K],
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'stateId' ? { cityId: '' } : {}),
    }));
  };

  const handleSaveStatus = async (nextStatus?: CollegeStatus) => {
    if (!form.name.trim()) {
      setBanner({ type: 'error', message: 'College name is required.' });
      return;
    }
    if (!form.cityId) {
      setBanner({ type: 'error', message: 'Please select a state and city.' });
      return;
    }
    setIsSaving(true);
    setBanner(null);

    if (!collegeId) {
      const res = await saveCollegeDetails(null, form, nextStatus ?? 'draft');
      setIsSaving(false);
      if (res.error || !res.id) {
        setBanner({ type: 'error', message: res.error ?? 'Could not save college.' });
        return;
      }
      navigate(`/admin/colleges/${encodeURIComponent(res.id)}`, { replace: true });
      return;
    }

    const res = await saveCollegeDetails(collegeId, form, nextStatus);
    setIsSaving(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setForm((prev) => ({ ...prev, status: nextStatus ?? prev.status }));
    setBanner({
      type: 'success',
      message:
        nextStatus === 'published'
          ? 'College published.'
          : nextStatus === 'draft'
            ? 'Draft saved.'
            : 'College details saved.',
    });
  };

  const handleConfirmArchive = async () => {
    if (!collegeId) return;
    setIsSaving(true);
    setBanner(null);
    const res = await updateCollegeStatus(collegeId, 'archived');
    setIsSaving(false);
    setArchiveOpen(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setForm((prev) => ({ ...prev, status: 'archived' }));
    setBanner({ type: 'success', message: 'College archived.' });
  };

  const handleUploadImage = async (e: FormEvent) => {
    e.preventDefault();
    if (!collegeId || !selectedFile) {
      setBanner({ type: 'error', message: 'Please select an image file.' });
      return;
    }
    setUploading(true);
    setBanner(null);
    const res = await uploadCollegeImage({
      collegeId,
      file: selectedFile,
      kind: imageKind,
      isPrivate: imageRestricted,
      caption: imageCaption,
    });
    setUploading(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setSelectedFile(null);
    setImageCaption('');
    setBanner({
      type: 'success',
      message: `Image uploaded to ${imageRestricted ? 'college-private' : 'college-media'}.`,
    });
    await loadAll();
  };

  const resetCourseTagForm = () => {
    setEditingCourseOriginalId(null);
    setTagCourseId(allCourses[0]?.id ?? '');
    setTagFee('');
    setTagQualification('');
    setTagMinPct('');
    setTagExam('');
    setTagSeats('');
  };

  const handleSaveCourseTag = async (e: FormEvent) => {
    e.preventDefault();
    if (!collegeId || !tagCourseId) {
      setBanner({ type: 'error', message: 'Select a course to tag.' });
      return;
    }
    setSavingTag(true);
    setBanner(null);
    const res = await saveCollegeCourseTag({
      originalCourseId: editingCourseOriginalId ?? undefined,
      collegeId,
      courseId: tagCourseId,
      annualFee: tagFee,
      qualification: tagQualification,
      minPercentage: tagMinPct,
      entranceExam: tagExam,
      seats: tagSeats,
    });
    setSavingTag(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingCourseOriginalId ? 'Course details updated.' : 'Course tagged to college.',
    });
    resetCourseTagForm();
    await loadAll();
  };

  const resetRankForm = () => {
    setEditingRankOriginalStreamId(null);
    setRankStreamId(streams[0]?.id ?? '');
    setRankNirf('');
    setRankYear(String(new Date().getFullYear()));
    setRankPickOrder('');
  };

  const handleSaveRank = async (e: FormEvent) => {
    e.preventDefault();
    if (!collegeId || !rankStreamId) {
      setBanner({ type: 'error', message: 'Select a stream for this ranking.' });
      return;
    }
    setSavingRank(true);
    setBanner(null);
    const res = await saveCollegeRankEntry({
      originalStreamId: editingRankOriginalStreamId ?? undefined,
      collegeId,
      streamId: rankStreamId,
      nirfRank: rankNirf,
      year: rankYear,
      ourPickOrder: rankPickOrder,
    });
    setSavingRank(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingRankOriginalStreamId ? 'Ranking updated.' : 'Ranking saved.',
    });
    resetRankForm();
    await loadAll();
  };

  const statusClasses =
    form.status === 'published'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : form.status === 'archived'
        ? 'border-line bg-[var(--color-surface)] text-[var(--color-muted)]'
        : 'border-[var(--color-gold-border)] bg-[var(--color-gold-soft)] text-[var(--color-ink)]';

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <Link
        to="/admin/colleges"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to colleges
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {isCreate ? 'New college' : form.name || 'Edit college'}
          </h1>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusClasses}`}
          >
            {form.status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSaveStatus('draft')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save draft
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSaveStatus('published')}
            className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
          >
            Publish
          </button>
          {!isCreate && form.status !== 'archived' && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setArchiveOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-60"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Archive
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div className="mt-5">
          <StatusBanner
            type={banner.type}
            message={banner.message}
            onDismiss={() => setBanner(null)}
          />
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="College editor sections"
        className="mt-6 flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs"
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? 'bg-navy text-white'
                  : 'text-ink-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="mt-6 h-72 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : tab === 'details' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSaveStatus();
          }}
          className="mt-6 space-y-6"
        >
          <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-ink">Basic details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="col-name" className="block text-xs font-semibold text-ink">
                  College name
                </label>
                <input
                  id="col-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateField('name', val);
                    if (isCreate) updateField('slug', slugify(val));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-short" className="block text-xs font-semibold text-ink">
                  Short name
                </label>
                <input
                  id="col-short"
                  type="text"
                  value={form.shortName}
                  onChange={(e) => updateField('shortName', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-slug" className="block text-xs font-semibold text-ink">
                  Slug
                </label>
                <input
                  id="col-slug"
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => updateField('slug', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-type" className="block text-xs font-semibold text-ink">
                  Institution type
                </label>
                <input
                  id="col-type"
                  type="text"
                  value={form.institutionType}
                  onChange={(e) => updateField('institutionType', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-accreditation" className="block text-xs font-semibold text-ink">
                  Accreditation
                </label>
                <input
                  id="col-accreditation"
                  type="text"
                  value={form.accreditation}
                  onChange={(e) => updateField('accreditation', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-est" className="block text-xs font-semibold text-ink">
                  Established year
                </label>
                <input
                  id="col-est"
                  type="number"
                  value={form.establishedYear}
                  onChange={(e) => updateField('establishedYear', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-state" className="block text-xs font-semibold text-ink">
                  State
                </label>
                <select
                  id="col-state"
                  required
                  value={form.stateId}
                  onChange={(e) => updateField('stateId', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                >
                  <option value="">Select state</option>
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="col-city" className="block text-xs font-semibold text-ink">
                  City
                </label>
                <select
                  id="col-city"
                  required
                  value={form.cityId}
                  onChange={(e) => updateField('cityId', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                >
                  <option value="">Select city</option>
                  {filteredCities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label htmlFor="col-desc" className="block text-xs font-semibold text-ink">
                  Description
                </label>
                <textarea
                  id="col-desc"
                  rows={4}
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="col-address" className="block text-xs font-semibold text-ink">
                  Address
                </label>
                <input
                  id="col-address"
                  type="text"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-transit" className="block text-xs font-semibold text-ink">
                  Landmark / Transit
                </label>
                <input
                  id="col-transit"
                  type="text"
                  value={form.transitNote}
                  onChange={(e) => updateField('transitNote', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="col-phone" className="block text-xs font-semibold text-ink">
                  Phone
                </label>
                <input
                  id="col-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="col-website" className="block text-xs font-semibold text-ink">
                  Website URL
                </label>
                <input
                  id="col-website"
                  type="url"
                  value={form.website}
                  onChange={(e) => updateField('website', e.target.value)}
                  placeholder="https://"
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 border-t border-line-subtle pt-4">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.showInStrip}
                  onChange={(e) => updateField('showInStrip', e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-navy"
                />
                <span>Show in homepage college logo marquee (show_in_strip)</span>
              </label>
            </div>
          </section>

          {/* Placement */}
          <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-ink">Placement</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="col-median" className="block text-xs font-semibold text-ink">
                  Median package
                </label>
                <input
                  id="col-median"
                  type="text"
                  value={form.placementMedian}
                  onChange={(e) => updateField('placementMedian', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="col-highest" className="block text-xs font-semibold text-ink">
                  Highest package
                </label>
                <input
                  id="col-highest"
                  type="text"
                  value={form.placementHighest}
                  onChange={(e) => updateField('placementHighest', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="col-rate" className="block text-xs font-semibold text-ink">
                  Placement rate (%)
                </label>
                <input
                  id="col-rate"
                  type="text"
                  value={form.placementRate}
                  onChange={(e) => updateField('placementRate', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="col-recruiters" className="block text-xs font-semibold text-ink">
                  Top recruiters
                </label>
                <input
                  id="col-recruiters"
                  type="text"
                  value={form.topRecruiters}
                  onChange={(e) => updateField('topRecruiters', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Hostel */}
          <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-ink">Hostel</h2>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={form.hasHostel}
                  onChange={(e) => updateField('hasHostel', e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-navy"
                />
                <span>Hostel available (has_hostel)</span>
              </label>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="col-hostel-fee" className="block text-xs font-semibold text-ink">
                  Hostel fee
                </label>
                <input
                  id="col-hostel-fee"
                  type="text"
                  value={form.hostelFee}
                  onChange={(e) => updateField('hostelFee', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="col-hostel-fac" className="block text-xs font-semibold text-ink">
                  Facilities
                </label>
                <input
                  id="col-hostel-fac"
                  type="text"
                  value={form.hostelFacilities}
                  onChange={(e) => updateField('hostelFacilities', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="col-hostel-sum" className="block text-xs font-semibold text-ink">
                  Hostel summary
                </label>
                <textarea
                  id="col-hostel-sum"
                  rows={3}
                  value={form.hostelSummary}
                  onChange={(e) => updateField('hostelSummary', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-navy px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-hover disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : isCreate ? 'Create draft' : 'Save details'}
            </button>
          </div>
        </form>
      ) : !collegeId ? (
        <div className="mt-6 rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          Save the college as a draft in the Details tab first to add images, courses, and ranks.
        </div>
      ) : tab === 'images' ? (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={(e) => void handleUploadImage(e)}
            className="rounded-2xl border border-line bg-surface p-6 shadow-xs"
          >
            <h2 className="font-display text-lg font-bold text-ink">Upload image</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Public images are stored in <code className="font-mono">college-media</code>. Restricted images are stored in <code className="font-mono">college-private</code> and viewed via signed URLs.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="img-kind" className="block text-xs font-semibold text-ink">
                  Image type
                </label>
                <select
                  id="img-kind"
                  value={imageKind}
                  onChange={(e) => {
                    const nextKind = e.target.value as 'logo' | 'cover' | 'gallery';
                    setImageKind(nextKind);
                    if (nextKind !== 'gallery') setImageRestricted(false);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                >
                  <option value="logo">Logo</option>
                  <option value="cover">Cover</option>
                  <option value="gallery">Gallery</option>
                </select>
              </div>

              <div>
                <label htmlFor="img-caption" className="block text-xs font-semibold text-ink">
                  Caption (optional)
                </label>
                <input
                  id="img-caption"
                  type="text"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="img-file" className="block text-xs font-semibold text-ink">
                  File (JPEG, PNG, WebP, SVG · max 5 MB)
                </label>
                <input
                  id="img-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="mt-1.5 block w-full text-xs text-ink-muted file:mr-3 file:rounded-md file:border-0 file:bg-gold-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-gold/30"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <label
                className={`inline-flex items-center gap-2 text-xs font-medium ${
                  imageKind === 'gallery'
                    ? 'cursor-pointer text-ink'
                    : 'cursor-not-allowed text-ink-subtle'
                }`}
              >
                <input
                  type="checkbox"
                  disabled={imageKind !== 'gallery'}
                  checked={imageKind === 'gallery' && imageRestricted}
                  onChange={(e) => setImageRestricted(e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-navy disabled:opacity-50"
                />
                <Lock className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                <span>
                  {imageKind === 'gallery'
                    ? 'Restricted image (upload to college-private)'
                    : 'Logos and covers are public (college-media)'}
                </span>
              </label>

              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-ink">Uploaded images</h2>
            {images.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">No images uploaded yet.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className="overflow-hidden rounded-xl border border-line bg-canvas"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-surface">
                      <FallbackImage
                        src={img.previewUrl}
                        alt={img.caption || `${img.kind} image`}
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center text-ink-subtle">
                            <ImageIcon className="h-7 w-7" aria-hidden="true" />
                          </div>
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold capitalize text-ink">{img.kind}</p>
                        {img.caption && (
                          <p className="truncate text-ink-muted">{img.caption}</p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          img.isPrivate
                            ? 'border border-gold-border bg-gold-soft text-ink'
                            : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {img.isPrivate ? 'college-private' : 'college-media'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'courses' ? (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                {editingCourseOriginalId ? 'Edit tagged course' : 'Tag existing course'}
              </h2>
              <Link
                to="/admin/courses"
                className="text-xs font-semibold text-ink underline hover:text-gold-hover"
              >
                Manage courses
              </Link>
            </div>

            <form
              onSubmit={(e) => void handleSaveCourseTag(e)}
              className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div>
                <label htmlFor="tag-course" className="block text-xs font-semibold text-ink">
                  Course
                </label>
                <select
                  id="tag-course"
                  required
                  value={tagCourseId}
                  onChange={(e) => setTagCourseId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                >
                  <option value="">Select course</option>
                  {allCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tag-fee" className="block text-xs font-semibold text-ink">
                  Annual fee (INR)
                </label>
                <input
                  id="tag-fee"
                  type="number"
                  min={0}
                  value={tagFee}
                  onChange={(e) => setTagFee(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="tag-qual" className="block text-xs font-semibold text-ink">
                  Qualification
                </label>
                <select
                  id="tag-qual"
                  value={tagQualification}
                  onChange={(e) => setTagQualification(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                >
                  <option value="">Not specified</option>
                  <option value="class10">Class 10</option>
                  <option value="class12">Class 12</option>
                  <option value="diploma">Diploma</option>
                  <option value="degree">Degree</option>
                </select>
              </div>

              <div>
                <label htmlFor="tag-pct" className="block text-xs font-semibold text-ink">
                  Minimum %
                </label>
                <input
                  id="tag-pct"
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={tagMinPct}
                  onChange={(e) => setTagMinPct(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="tag-exam" className="block text-xs font-semibold text-ink">
                  Entrance exam
                </label>
                <input
                  id="tag-exam"
                  type="text"
                  value={tagExam}
                  onChange={(e) => setTagExam(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="tag-seats" className="block text-xs font-semibold text-ink">
                  Seats
                </label>
                <input
                  id="tag-seats"
                  type="number"
                  min={0}
                  value={tagSeats}
                  onChange={(e) => setTagSeats(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  disabled={savingTag}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {savingTag
                    ? 'Saving...'
                    : editingCourseOriginalId
                      ? 'Update course'
                      : 'Add course'}
                </button>
                {editingCourseOriginalId && (
                  <button
                    type="button"
                    onClick={resetCourseTagForm}
                    className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                    <th className="px-6 py-3">Course</th>
                    <th className="px-6 py-3">Annual fee</th>
                    <th className="px-6 py-3">Qualification</th>
                    <th className="px-6 py-3">Min %</th>
                    <th className="px-6 py-3">Exam</th>
                    <th className="px-6 py-3 text-right">Seats</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {courseRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-xs text-ink-muted">
                        No courses tagged yet.
                      </td>
                    </tr>
                  ) : (
                    courseRows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-6 py-3 font-semibold text-ink">{row.courseName}</td>
                        <td className="px-6 py-3 tabular-nums text-ink-muted">
                          {row.annualFee || '—'}
                        </td>
                        <td className="px-6 py-3 text-ink-muted">{row.qualification || '—'}</td>
                        <td className="px-6 py-3 tabular-nums text-ink-muted">
                          {row.minPercentage ? `${row.minPercentage}%` : '—'}
                        </td>
                        <td className="px-6 py-3 text-ink-muted">{row.entranceExam || '—'}</td>
                        <td className="px-6 py-3 text-right tabular-nums text-ink-muted">
                          {row.seats || '—'}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourseOriginalId(row.courseId);
                              setTagCourseId(row.courseId);
                              setTagFee(row.annualFee);
                              setTagQualification(row.qualification);
                              setTagMinPct(row.minPercentage);
                              setTagExam(row.entranceExam);
                              setTagSeats(row.seats);
                            }}
                            className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Ranks tab */
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-ink">
              {editingRankOriginalStreamId ? 'Edit ranking' : 'Add ranking'}
            </h2>
            <form
              onSubmit={(e) => void handleSaveRank(e)}
              className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div>
                <label htmlFor="rk-stream" className="block text-xs font-semibold text-ink">
                  Stream
                </label>
                <select
                  id="rk-stream"
                  required
                  value={rankStreamId}
                  onChange={(e) => setRankStreamId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                >
                  <option value="">Select stream</option>
                  {streams.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rk-nirf" className="block text-xs font-semibold text-ink">
                  NIRF rank
                </label>
                <input
                  id="rk-nirf"
                  type="number"
                  min={1}
                  value={rankNirf}
                  onChange={(e) => setRankNirf(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rk-year" className="block text-xs font-semibold text-ink">
                  Year
                </label>
                <input
                  id="rk-year"
                  type="number"
                  min={2000}
                  max={2100}
                  value={rankYear}
                  onChange={(e) => setRankYear(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rk-pick" className="block text-xs font-semibold text-ink">
                  Our pick order
                </label>
                <input
                  id="rk-pick"
                  type="number"
                  min={1}
                  value={rankPickOrder}
                  onChange={(e) => setRankPickOrder(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
                <button
                  type="submit"
                  disabled={savingRank}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {savingRank ? 'Saving...' : editingRankOriginalStreamId ? 'Update rank' : 'Save rank'}
                </button>
                {editingRankOriginalStreamId && (
                  <button
                    type="button"
                    onClick={resetRankForm}
                    className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                    <th className="px-6 py-3">Stream</th>
                    <th className="px-6 py-3">NIRF rank</th>
                    <th className="px-6 py-3">Year</th>
                    <th className="px-6 py-3">Our pick order</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {rankRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                        No rankings added yet.
                      </td>
                    </tr>
                  ) : (
                    rankRows.map((rk) => (
                      <tr key={rk.id}>
                        <td className="px-6 py-3 font-semibold text-ink">{rk.streamName}</td>
                        <td className="px-6 py-3 tabular-nums text-ink-muted">
                          {rk.nirfRank ? `#${rk.nirfRank}` : '—'}
                        </td>
                        <td className="px-6 py-3 tabular-nums text-ink-muted">
                          {rk.year || '—'}
                        </td>
                        <td className="px-6 py-3 tabular-nums text-ink-muted">
                          {rk.ourPickOrder || '—'}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRankOriginalStreamId(rk.streamId);
                              setRankStreamId(rk.streamId);
                              setRankNirf(rk.nirfRank);
                              setRankYear(rk.year);
                              setRankPickOrder(rk.ourPickOrder);
                            }}
                            className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={archiveOpen}
        title="Archive college?"
        description={`"${form.name}" will be archived and removed from public views. Colleges are never permanently deleted.`}
        confirmLabel="Archive"
        isBusy={isSaving}
        onCancel={() => setArchiveOpen(false)}
        onConfirm={() => void handleConfirmArchive()}
      />
    </div>
  );
}
