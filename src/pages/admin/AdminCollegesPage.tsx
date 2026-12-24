import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Pencil, Plus, Search } from 'lucide-react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { StatusBanner } from '../../components/admin/StatusBanner';
import {
  fetchAdminCollegesList,
  updateCollegeStatus,
  type AdminCollegeListItem,
  type CollegeStatus,
} from '../../lib/adminData';

const STATUS_TABS: { value: 'all' | CollegeStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

export function AdminCollegesPage() {
  const [items, setItems] = useState<AdminCollegeListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CollegeStatus>('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<AdminCollegeListItem | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchAdminCollegesList();
    setItems(res.items);
    if (res.error) setBanner({ type: 'error', message: res.error });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.state.toLowerCase().includes(q)
      );
    });
  }, [items, query, statusFilter]);

  const handleStatusChange = async (college: AdminCollegeListItem, next: CollegeStatus) => {
    setBusy(true);
    setBanner(null);
    const res = await updateCollegeStatus(college.id, next);
    setBusy(false);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: `"${college.name}" updated to ${next}.`,
    });
    await loadData();
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    await handleStatusChange(archiveTarget, 'archived');
    setArchiveTarget(null);
  };

  const statusBadge = (status: CollegeStatus) => {
    if (status === 'published') {
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    }
    if (status === 'archived') {
      return 'border-line bg-canvas text-ink-subtle';
    }
    return 'border-gold-border bg-gold-soft text-ink';
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Colleges
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Add, edit, save drafts, publish, or archive colleges. Colleges are never permanently deleted.
          </p>
        </div>

        <Link
          to="/admin/colleges/new"
          className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy hover:bg-gold-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add college
        </Link>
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

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter colleges by status"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-navy text-white'
                    : 'text-ink-muted hover:bg-canvas hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search colleges..."
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                <th className="px-6 py-3.5">College</th>
                <th className="px-6 py-3.5">Location</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Logo strip</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                    Loading colleges...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                    No colleges match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((college) => (
                  <tr key={college.id} className="hover:bg-canvas/60">
                    <td className="px-6 py-3.5">
                      <Link
                        to={`/admin/colleges/${encodeURIComponent(college.id)}`}
                        className="font-semibold text-ink hover:text-gold-hover"
                      >
                        {college.name}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-ink-muted">
                      {[college.city, college.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadge(college.status)}`}
                      >
                        {college.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-ink-muted">
                      {college.showInStrip ? 'Shown' : 'Hidden'}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/colleges/${encodeURIComponent(college.id)}`}
                          className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </Link>
                        {college.status !== 'published' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleStatusChange(college, 'published')}
                            className="rounded-md bg-gold px-2.5 py-1 text-xs font-semibold text-navy hover:bg-gold-hover disabled:opacity-60"
                          >
                            Publish
                          </button>
                        )}
                        {college.status === 'published' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleStatusChange(college, 'draft')}
                            className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas disabled:opacity-60"
                          >
                            Move to draft
                          </button>
                        )}
                        {college.status !== 'archived' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setArchiveTarget(college)}
                            className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-60"
                          >
                            <Archive className="h-3 w-3" aria-hidden="true" />
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive college?"
        description={`"${archiveTarget?.name ?? ''}" will be archived and removed from public listings. Colleges are never permanently deleted.`}
        confirmLabel="Archive"
        isBusy={busy}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => void confirmArchive()}
      />
    </div>
  );
}
