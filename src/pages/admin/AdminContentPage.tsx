import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { StatusBanner } from '../../components/admin/StatusBanner';
import { FallbackImage } from '../../components/FallbackImage';
import { slugify } from '../../lib/adminData';
import {
  deleteAnnouncement,
  deleteCityIfUnused,
  deleteStateIfUnused,
  fetchAdminContentData,
  saveAnnouncement,
  saveCityRecord,
  saveStateRecord,
  setCollegeStripFlag,
  uploadCityImage,
  type AdminAnnouncementRecord,
  type AdminCityRecord,
  type AdminStateRecord,
  type AdminStripCollegeRecord,
} from '../../lib/adminOpsData';

type ContentTab = 'announcements' | 'locations' | 'strip';
type DeleteTarget =
  | { kind: 'announcement'; id: string; label: string }
  | { kind: 'state'; id: string; label: string }
  | { kind: 'city'; id: string; label: string }
  | null;

export function AdminContentPage() {
  const [tab, setTab] = useState<ContentTab>('announcements');
  const [announcements, setAnnouncements] = useState<AdminAnnouncementRecord[]>([]);
  const [states, setStates] = useState<AdminStateRecord[]>([]);
  const [cities, setCities] = useState<AdminCityRecord[]>([]);
  const [stripColleges, setStripColleges] = useState<AdminStripCollegeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Announcement form
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annMessage, setAnnMessage] = useState('');
  const [annLink, setAnnLink] = useState('');
  const [annOrder, setAnnOrder] = useState('');
  const [annActive, setAnnActive] = useState(true);

  // State form
  const [editingStateId, setEditingStateId] = useState<string | null>(null);
  const [stateName, setStateName] = useState('');
  const [stateSlug, setStateSlug] = useState('');
  const [stateSortOrder, setStateSortOrder] = useState('0');
  const [stateFeatured, setStateFeatured] = useState(false);

  // City form
  const [editingCityId, setEditingCityId] = useState<string | null>(null);
  const [cityStateId, setCityStateId] = useState('');
  const [cityName, setCityName] = useState('');
  const [citySlug, setCitySlug] = useState('');
  const [cityImagePath, setCityImagePath] = useState('');
  const [cityImageFile, setCityImageFile] = useState<File | null>(null);
  const [cityFeatured, setCityFeatured] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchAdminContentData();
    setAnnouncements(res.announcements);
    setStates(res.states);
    setCities(res.cities);
    setStripColleges(res.stripColleges);
    if (res.error) setBanner({ type: 'error', message: res.error });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!cityStateId && states.length > 0) {
      setCityStateId(states[0].id);
    }
  }, [states, cityStateId]);

  const handleSaveAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    const res = await saveAnnouncement({
      id: editingAnnId ?? undefined,
      message: annMessage,
      linkUrl: annLink,
      sortOrder: annOrder,
      isActive: annActive,
    });
    setSaving(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingAnnId ? 'Announcement updated.' : 'Announcement added.',
    });
    setEditingAnnId(null);
    setAnnMessage('');
    setAnnLink('');
    setAnnOrder('');
    setAnnActive(true);
    await loadData();
  };

  const handleSaveState = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    const res = await saveStateRecord({
      id: editingStateId ?? undefined,
      name: stateName,
      slug: stateSlug || slugify(stateName),
      isFeatured: stateFeatured,
      sortOrder: Number(stateSortOrder) || 0,
    });
    setSaving(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingStateId ? 'State updated.' : 'State added.',
    });
    setEditingStateId(null);
    setStateName('');
    setStateSlug('');
    setStateSortOrder('0');
    setStateFeatured(false);
    await loadData();
  };

  const handleToggleFeaturedState = async (state: AdminStateRecord) => {
    setBanner(null);
    setSaving(true);
    const res = await saveStateRecord({
      id: state.id,
      name: state.name,
      slug: state.slug,
      isFeatured: !state.isFeatured,
      sortOrder: state.sortOrder,
    });
    setSaving(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: `${state.name} ${state.isFeatured ? 'removed from' : 'featured on'} the homepage.`,
    });
    await loadData();
  };

  const handleSaveCity = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);

    let nextImagePath = cityImagePath;
    if (cityImageFile) {
      const up = await uploadCityImage(cityImageFile);
      if (up.error || !up.path) {
        setSaving(false);
        setBanner({ type: 'error', message: up.error ?? 'City image upload failed.' });
        return;
      }
      nextImagePath = up.path;
    }

    const res = await saveCityRecord({
      id: editingCityId ?? undefined,
      stateId: cityStateId,
      name: cityName,
      slug: citySlug || slugify(cityName),
      imagePath: nextImagePath,
      isFeatured: cityFeatured,
    });
    setSaving(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingCityId ? 'City updated.' : 'City added.',
    });
    setEditingCityId(null);
    setCityName('');
    setCitySlug('');
    setCityImagePath('');
    setCityImageFile(null);
    setCityFeatured(false);
    await loadData();
  };

  const handleToggleFeaturedCity = async (city: AdminCityRecord) => {
    setBanner(null);
    const res = await saveCityRecord({
      id: city.id,
      stateId: city.stateId,
      name: city.name,
      slug: city.slug,
      imagePath: city.imagePath,
      isFeatured: !city.isFeatured,
    });
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: `${city.name} ${!city.isFeatured ? 'featured' : 'unfeatured'}.`,
    });
    await loadData();
  };

  const handleToggleStrip = async (college: AdminStripCollegeRecord) => {
    setBanner(null);
    const res = await setCollegeStripFlag(college.id, !college.showInStrip);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setStripColleges((prev) =>
      prev.map((c) =>
        c.id === college.id ? { ...c, showInStrip: !college.showInStrip } : c,
      ),
    );
    setBanner({
      type: 'success',
      message: `${college.name} ${!college.showInStrip ? 'added to' : 'removed from'} the logo strip.`,
    });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setBanner(null);
    const res =
      deleteTarget.kind === 'announcement'
        ? await deleteAnnouncement(deleteTarget.id)
        : deleteTarget.kind === 'state'
          ? await deleteStateIfUnused(deleteTarget.id)
          : await deleteCityIfUnused(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({ type: 'success', message: `"${deleteTarget.label}" deleted.` });
    await loadData();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Content
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Manage announcements, states and featured cities, and homepage logo strip choices.
        </p>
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
        className="mt-6 flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs"
      >
        {(
          [
            { id: 'announcements', label: 'Announcements' },
            { id: 'locations', label: 'States & Cities' },
            { id: 'strip', label: 'Logo strip' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              tab === t.id
                ? 'bg-navy text-white'
                : 'text-ink-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'announcements' ? (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSaveAnnouncement(e)}
            className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-4"
          >
            <h2 className="font-display text-lg font-bold text-ink">
              {editingAnnId ? 'Edit announcement' : 'Add announcement'}
            </h2>
            <div>
              <label htmlFor="ann-msg" className="block text-xs font-semibold text-ink">
                Message
              </label>
              <textarea
                id="ann-msg"
                required
                rows={3}
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ann-link" className="block text-xs font-semibold text-ink">
                Link URL (optional)
              </label>
              <input
                id="ann-link"
                type="text"
                value={annLink}
                onChange={(e) => setAnnLink(e.target.value)}
                placeholder="/colleges or https://"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ann-order" className="block text-xs font-semibold text-ink">
                Sort order
              </label>
              <input
                id="ann-order"
                type="number"
                value={annOrder}
                onChange={(e) => setAnnOrder(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={annActive}
                onChange={(e) => setAnnActive(e.target.checked)}
                className="h-4 w-4 rounded border-line accent-navy"
              />
              <span>Active</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {editingAnnId ? 'Update' : 'Add'}
              </button>
              {editingAnnId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAnnId(null);
                    setAnnMessage('');
                    setAnnLink('');
                    setAnnOrder('');
                    setAnnActive(true);
                  }}
                  className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs lg:col-span-8">
            <div className="border-b border-line-subtle px-6 py-4">
              <h2 className="font-display text-lg font-bold text-ink">Announcements</h2>
            </div>
            {isLoading ? (
              <p className="px-6 py-10 text-center text-xs text-ink-muted">Loading...</p>
            ) : announcements.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-ink-muted">
                No announcements yet.
              </p>
            ) : (
              <ul className="divide-y divide-line-subtle">
                {announcements.map((ann) => (
                  <li
                    key={ann.id}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{ann.message}</p>
                      {ann.linkUrl && (
                        <p className="mt-0.5 truncate text-xs text-ink-subtle">
                          {ann.linkUrl}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          ann.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-line bg-canvas text-ink-subtle'
                        }`}
                      >
                        {ann.isActive ? 'Active' : 'Hidden'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnnId(ann.id);
                          setAnnMessage(ann.message);
                          setAnnLink(ann.linkUrl);
                          setAnnOrder(ann.sortOrder);
                          setAnnActive(ann.isActive);
                        }}
                        className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'announcement',
                            id: ann.id,
                            label: ann.message.slice(0, 40),
                          })
                        }
                        className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : tab === 'locations' ? (
        <div className="mt-6 space-y-8">
          {/* States */}
          <section className="grid items-start gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => void handleSaveState(e)}
              className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-4"
            >
              <h2 className="font-display text-lg font-bold text-ink">
                {editingStateId ? 'Edit state' : 'Add state'}
              </h2>
              <div>
                <label htmlFor="st-name" className="block text-xs font-semibold text-ink">
                  State name
                </label>
                <input
                  id="st-name"
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => {
                    setStateName(e.target.value);
                    if (!editingStateId) setStateSlug(slugify(e.target.value));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="st-slug" className="block text-xs font-semibold text-ink">
                  Slug
                </label>
                <input
                  id="st-slug"
                  type="text"
                  required
                  value={stateSlug}
                  onChange={(e) => setStateSlug(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="st-order" className="block text-xs font-semibold text-ink">
                  Homepage display order
                </label>
                <input
                  id="st-order"
                  type="number"
                  min="0"
                  step="1"
                  value={stateSortOrder}
                  onChange={(e) => setStateSortOrder(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={stateFeatured}
                  onChange={(e) => setStateFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-navy"
                />
                <span>Featured on homepage</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
                >
                  {editingStateId ? 'Update state' : 'Add state'}
                </button>
                {editingStateId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingStateId(null);
                      setStateName('');
                      setStateSlug('');
                      setStateSortOrder('0');
                      setStateFeatured(false);
                    }}
                    className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs lg:col-span-8">
              <div className="border-b border-line-subtle px-6 py-4">
                <h2 className="font-display text-lg font-bold text-ink">States</h2>
              </div>
              <ul className="divide-y divide-line-subtle">
                {states.length === 0 ? (
                  <li className="px-6 py-8 text-center text-xs text-ink-muted">No states yet.</li>
                ) : (
                  states.map((st) => (
                    <li
                      key={st.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{st.name}</p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          Order {st.sortOrder} ·{' '}
                          {st.usageCount > 0 ? `In use (${st.usageCount} refs)` : 'Unused'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleToggleFeaturedState(st)}
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold disabled:opacity-60 ${
                            st.isFeatured
                              ? 'border-gold-border bg-gold-soft text-ink'
                              : 'border-line bg-canvas text-ink-subtle hover:text-ink'
                          }`}
                        >
                          {st.isFeatured ? 'Featured' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStateId(st.id);
                            setStateName(st.name);
                            setStateSlug(st.slug);
                            setStateSortOrder(String(st.sortOrder));
                            setStateFeatured(st.isFeatured);
                          }}
                          className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={st.usageCount > 0}
                          title={
                            st.usageCount > 0
                              ? 'Cannot delete a state that is in use'
                              : 'Delete state'
                          }
                          onClick={() =>
                            setDeleteTarget({ kind: 'state', id: st.id, label: st.name })
                          }
                          className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </section>

          {/* Cities */}
          <section className="grid items-start gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => void handleSaveCity(e)}
              className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-4"
            >
              <h2 className="font-display text-lg font-bold text-ink">
                {editingCityId ? 'Edit city' : 'Add city'}
              </h2>
              <div>
                <label htmlFor="ct-state" className="block text-xs font-semibold text-ink">
                  State
                </label>
                <select
                  id="ct-state"
                  required
                  value={cityStateId}
                  onChange={(e) => setCityStateId(e.target.value)}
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
                <label htmlFor="ct-name" className="block text-xs font-semibold text-ink">
                  City name
                </label>
                <input
                  id="ct-name"
                  type="text"
                  required
                  value={cityName}
                  onChange={(e) => {
                    setCityName(e.target.value);
                    if (!editingCityId) setCitySlug(slugify(e.target.value));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ct-slug" className="block text-xs font-semibold text-ink">
                  Slug
                </label>
                <input
                  id="ct-slug"
                  type="text"
                  required
                  value={citySlug}
                  onChange={(e) => setCitySlug(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ct-image" className="block text-xs font-semibold text-ink">
                  Image (uploads to city-images)
                </label>
                <input
                  id="ct-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={(e) => setCityImageFile(e.target.files?.[0] ?? null)}
                  className="mt-1.5 block w-full text-xs text-ink-muted file:mr-3 file:rounded-md file:border-0 file:bg-gold-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={cityFeatured}
                  onChange={(e) => setCityFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-navy"
                />
                <span>Featured on home page (is_featured)</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
                >
                  {editingCityId ? 'Update city' : 'Add city'}
                </button>
                {editingCityId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCityId(null);
                      setCityName('');
                      setCitySlug('');
                      setCityImagePath('');
                      setCityImageFile(null);
                      setCityFeatured(false);
                    }}
                    className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs lg:col-span-8">
              <div className="border-b border-line-subtle px-6 py-4">
                <h2 className="font-display text-lg font-bold text-ink">Cities</h2>
              </div>
              <ul className="divide-y divide-line-subtle">
                {cities.length === 0 ? (
                  <li className="px-6 py-8 text-center text-xs text-ink-muted">No cities yet.</li>
                ) : (
                  cities.map((ct) => (
                    <li
                      key={ct.id}
                      className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-canvas">
                          <FallbackImage
                            src={ct.imageUrl}
                            alt={ct.name}
                            className="h-full w-full object-cover"
                            fallback={
                              <div className="flex h-full w-full items-center justify-center text-ink-subtle">
                                <Building2 className="h-4 w-4" aria-hidden="true" />
                              </div>
                            }
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{ct.name}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {ct.stateName || '—'} ·{' '}
                            {ct.usageCount > 0 ? `In use (${ct.usageCount})` : 'Unused'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleFeaturedCity(ct)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            ct.isFeatured
                              ? 'border-gold-border bg-gold-soft text-ink'
                              : 'border-line bg-canvas text-ink-subtle hover:text-ink'
                          }`}
                        >
                          <Star className="h-3 w-3" aria-hidden="true" />
                          {ct.isFeatured ? 'Featured' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCityId(ct.id);
                            setCityStateId(ct.stateId);
                            setCityName(ct.name);
                            setCitySlug(ct.slug);
                            setCityImagePath(ct.imagePath);
                            setCityImageFile(null);
                            setCityFeatured(ct.isFeatured);
                          }}
                          className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={ct.usageCount > 0}
                          title={
                            ct.usageCount > 0
                              ? 'Cannot delete a city that is in use'
                              : 'Delete city'
                          }
                          onClick={() =>
                            setDeleteTarget({ kind: 'city', id: ct.id, label: ct.name })
                          }
                          className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </section>
        </div>
      ) : (
        /* Logo strip choices */
        <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
          <div className="border-b border-line-subtle px-6 py-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Homepage logo strip
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Toggle which colleges appear in the marquee strip (<code className="font-mono">show_in_strip</code>).
            </p>
          </div>
          {isLoading ? (
            <p className="px-6 py-10 text-center text-xs text-ink-muted">Loading...</p>
          ) : stripColleges.length === 0 ? (
            <p className="px-6 py-10 text-center text-xs text-ink-muted">
              No colleges available yet.
            </p>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {stripColleges.map((col) => (
                <li
                  key={col.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-sm"
                >
                  <span className="min-w-0 font-semibold text-ink">{col.name}</span>
                  <button
                    type="button"
                    onClick={() => void handleToggleStrip(col)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      col.showInStrip
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-line bg-canvas text-ink-subtle hover:text-ink'
                    }`}
                  >
                    {col.showInStrip ? 'Shown in strip' : 'Hidden'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind ?? 'item'}?`}
        description={`Are you sure you want to delete "${deleteTarget?.label ?? ''}"?`}
        confirmLabel="Delete"
        isBusy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
