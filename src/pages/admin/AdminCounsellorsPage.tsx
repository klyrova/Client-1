import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, User } from 'lucide-react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { StatusBanner } from '../../components/admin/StatusBanner';
import { FallbackImage } from '../../components/FallbackImage';
import {
  deleteAdminCounsellor,
  fetchAdminCounsellors,
  saveAdminCounsellor,
  setCounsellorActive,
  uploadCounsellorPhoto,
  type AdminCounsellorRecord,
} from '../../lib/adminOpsData';

export function AdminCounsellorsPage() {
  const [items, setItems] = useState<AdminCounsellorRecord[]>([]);
  const [states, setStates] = useState<{ id: string; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [stateId, setStateId] = useState('');
  const [workPhone, setWorkPhone] = useState('');
  const [photoPath, setPhotoPath] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminCounsellorRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchAdminCounsellors();
    setItems(res.items);
    setStates(res.states);
    if (res.error) setBanner({ type: 'error', message: res.error });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDesignation('');
    setStateId('');
    setWorkPhone('');
    setPhotoPath('');
    setPhotoFile(null);
    setIsActive(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);

    let nextPhotoPath = photoPath;
    if (photoFile) {
      const uploadRes = await uploadCounsellorPhoto(photoFile);
      if (uploadRes.error || !uploadRes.path) {
        setSaving(false);
        setBanner({ type: 'error', message: uploadRes.error ?? 'Photo upload failed.' });
        return;
      }
      nextPhotoPath = uploadRes.path;
    }

    const res = await saveAdminCounsellor({
      id: editingId ?? undefined,
      name,
      designation,
      stateId,
      workPhone,
      photoPath: nextPhotoPath,
      isActive,
    });
    setSaving(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: editingId ? 'Counsellor updated.' : 'Counsellor added.',
    });
    resetForm();
    await loadData();
  };

  const handleToggleActive = async (item: AdminCounsellorRecord) => {
    setBusy(true);
    setBanner(null);
    const res = await setCounsellorActive(item.id, !item.isActive);
    setBusy(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: `${item.name} is now ${!item.isActive ? 'active' : 'inactive'}.`,
    });
    await loadData();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setBanner(null);
    const res = await deleteAdminCounsellor(deleteTarget.id);
    setBusy(false);
    setDeleteTarget(null);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({ type: 'success', message: `${deleteTarget.name} deleted.` });
    await loadData();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Counsellors
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Add, edit, delete, upload photos to <code className="font-mono text-xs">counsellor-photos</code>, and toggle active status.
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

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl border border-line bg-surface p-6 shadow-xs lg:col-span-4 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-ink">
            {editingId ? 'Edit counsellor' : 'Add counsellor'}
          </h2>

          <div>
            <label htmlFor="cn-name" className="block text-xs font-semibold text-ink">
              Name
            </label>
            <input
              id="cn-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cn-designation" className="block text-xs font-semibold text-ink">
              Designation
            </label>
            <input
              id="cn-designation"
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cn-state" className="block text-xs font-semibold text-ink">
              State
            </label>
            <select
              id="cn-state"
              value={stateId}
              onChange={(e) => setStateId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            >
              <option value="">Select state</option>
              {states.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cn-phone" className="block text-xs font-semibold text-ink">
              Work phone
            </label>
            <input
              id="cn-phone"
              type="tel"
              value={workPhone}
              onChange={(e) => setWorkPhone(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cn-photo" className="block text-xs font-semibold text-ink">
              Photo (JPEG, PNG, WebP · max 5 MB)
            </label>
            <input
              id="cn-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              className="mt-1.5 block w-full text-xs text-ink-muted file:mr-3 file:rounded-md file:border-0 file:bg-gold-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-navy"
            />
            <span>Active on site</span>
          </label>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {saving ? 'Saving...' : editingId ? 'Update' : 'Add counsellor'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs lg:col-span-8">
          <div className="border-b border-line-subtle px-6 py-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Counsellor directory
            </h2>
          </div>

          {isLoading ? (
            <p className="px-6 py-10 text-center text-xs text-ink-muted">
              Loading counsellors...
            </p>
          ) : items.length === 0 ? (
            <p className="px-6 py-10 text-center text-xs text-ink-muted">
              No counsellors added yet.
            </p>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line-subtle bg-canvas">
                      <FallbackImage
                        src={item.photoUrl}
                        alt={item.name}
                        className="h-full w-full object-cover object-top"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center text-ink-subtle">
                            <User className="h-5 w-5" aria-hidden="true" />
                          </div>
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{item.name}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {[item.designation, item.state].filter(Boolean).join(' · ') || '—'}
                      </p>
                      {item.workPhone && (
                        <p className="text-xs text-ink-subtle tabular-nums">{item.workPhone}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleActive(item)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        item.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'border-line bg-canvas text-ink-subtle hover:text-ink'
                      }`}
                    >
                      {item.isActive ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setName(item.name);
                        setDesignation(item.designation);
                        setStateId(item.stateId);
                        setWorkPhone(item.workPhone);
                        setPhotoPath(item.photoPath);
                        setPhotoFile(null);
                        setIsActive(item.isActive);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete counsellor?"
        description={`Remove "${deleteTarget?.name ?? ''}" from the counsellors list? This cannot be undone.`}
        confirmLabel="Delete"
        isBusy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
