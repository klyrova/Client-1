import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { StatusBanner } from '../../components/admin/StatusBanner';
import {
  fetchAdminUsers,
  setAdminUserActive,
  type AdminUserRecord,
} from '../../lib/adminOpsData';

function formatDate(raw: string): string {
  if (!raw) return '—';
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return raw;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}

export function AdminUsersPage() {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight')?.trim() ?? '';
  const highlightedRowRef = useRef<HTMLTableRowElement | null>(null);

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'disabled'>('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [pendingToggle, setPendingToggle] = useState<{
    user: AdminUserRecord;
    nextActive: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchAdminUsers();
    setUsers(res.users);
    if (res.error) setBanner({ type: 'error', message: res.error });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!highlightId) return;
    setFilter('all');
    setQuery('');
  }, [highlightId]);

  useEffect(() => {
    if (!highlightId || isLoading) return;
    highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightId, isLoading, users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === 'active' && !u.isActive) return false;
      if (filter === 'disabled' && u.isActive) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [users, query, filter]);

  const confirmToggle = async () => {
    if (!pendingToggle) return;
    setBusy(true);
    setBanner(null);
    const res = await setAdminUserActive(
      pendingToggle.user.id,
      pendingToggle.nextActive,
    );
    setBusy(false);
    setPendingToggle(null);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setBanner({
      type: 'success',
      message: `${pendingToggle.user.email} is now ${
        pendingToggle.nextActive ? 'active' : 'disabled'
      }.`,
    });
    await loadUsers();
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Users
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Manage registered accounts via <code className="font-mono text-xs">admin_list_users()</code> and <code className="font-mono text-xs">admin_set_user_active()</code>.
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

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs">
          {(['all', 'active', 'disabled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? 'bg-navy text-white'
                  : 'text-ink-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm text-ink focus:border-navy focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                <th className="px-6 py-3.5">Name</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Phone</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Verified</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-ink-muted">
                    Loading users...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-ink-muted">
                    No users found.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => {
                  const isHighlighted = Boolean(highlightId && user.id === highlightId);
                  return (
                  <tr
                    key={user.id}
                    ref={isHighlighted ? highlightedRowRef : undefined}
                    className={`scroll-mt-24 transition-colors ${
                      isHighlighted
                        ? 'bg-gold-soft/75 ring-1 ring-inset ring-gold-border'
                        : 'hover:bg-canvas/60'
                    }`}
                  >
                    <td className="px-6 py-3.5 font-semibold text-ink">{user.name}</td>
                    <td className="px-6 py-3.5 text-xs text-ink-muted">{user.email}</td>
                    <td className="px-6 py-3.5 text-xs text-ink-muted tabular-nums">
                      {user.phone}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-ink-muted tabular-nums">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-6 py-3.5 text-xs">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          user.verified
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-line bg-canvas text-ink-subtle'
                        }`}
                      >
                        {user.verified ? 'Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          user.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-rose-200 bg-rose-50 text-rose-800'
                        }`}
                      >
                        {user.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setPendingToggle({
                            user,
                            nextActive: !user.isActive,
                          })
                        }
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-60 ${
                          user.isActive
                            ? 'border border-rose-200 bg-surface text-rose-700 hover:bg-rose-50'
                            : 'bg-gold text-navy hover:bg-gold-hover'
                        }`}
                      >
                        {user.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={pendingToggle?.nextActive ? 'Enable user account?' : 'Disable user account?'}
        description={
          pendingToggle?.nextActive
            ? `Re-enable access for ${pendingToggle.user.email}.`
            : `${pendingToggle?.user.email ?? ''} will be signed out and blocked from accessing the app until re-enabled.`
        }
        confirmLabel={pendingToggle?.nextActive ? 'Enable' : 'Disable'}
        isBusy={busy}
        onCancel={() => setPendingToggle(null)}
        onConfirm={() => void confirmToggle()}
      />
    </div>
  );
}
