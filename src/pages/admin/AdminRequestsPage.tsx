import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { StatusBanner } from '../../components/admin/StatusBanner';
import {
  fetchAdminRequests,
  REQUEST_STATUSES,
  updateAdminRequest,
  type AdminRequestRecord,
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

export function AdminRequestsPage() {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight')?.trim() ?? '';
  const highlightedRowRef = useRef<HTMLTableRowElement | null>(null);

  const [requests, setRequests] = useState<AdminRequestRecord[]>([]);
  const [counsellors, setCounsellors] = useState<{ id: string; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchAdminRequests();
    setRequests(res.requests);
    setCounsellors(res.counsellors);
    if (res.error) setBanner({ type: 'error', message: res.error });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!highlightId || isLoading) return;
    highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightId, isLoading, requests]);

  const handleUpdate = async (
    id: string,
    updates: { status?: string; counsellorId?: string },
  ) => {
    setUpdatingId(id);
    setBanner(null);
    const res = await updateAdminRequest(id, updates);
    setUpdatingId(null);
    if (res.error) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setRequests((prev) =>
      prev.map((req) =>
        req.id === id
          ? {
              ...req,
              ...(updates.status !== undefined ? { status: updates.status } : {}),
              ...(updates.counsellorId !== undefined
                ? {
                    counsellorId: updates.counsellorId,
                    counsellorName:
                      counsellors.find((c) => c.id === updates.counsellorId)?.name ?? '',
                  }
                : {}),
            }
          : req,
      ),
    );
    setBanner({ type: 'success', message: 'Counselling request updated.' });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Counselling requests
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Review student requests, update status, and assign an active counsellor.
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

      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line-subtle text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                <th className="px-6 py-3.5">Student</th>
                <th className="px-6 py-3.5">Course &amp; profile</th>
                <th className="px-6 py-3.5">Message</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Assigned counsellor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                    Loading requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                    No counselling requests yet.
                  </td>
                </tr>
              ) : (
                requests.map((req) => {
                  const isHighlighted = Boolean(highlightId && req.id === highlightId);
                  return (
                  <tr
                    key={req.id}
                    ref={isHighlighted ? highlightedRowRef : undefined}
                    className={`scroll-mt-24 align-top transition-colors ${
                      isHighlighted
                        ? 'bg-gold-soft/75 ring-1 ring-inset ring-gold-border'
                        : 'hover:bg-canvas/50'
                    }`}
                  >
                    <td className="px-6 py-4">
                      <p className="font-semibold text-ink">{req.studentName}</p>
                      {req.studentPhone && (
                        <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                          {req.studentPhone}
                        </p>
                      )}
                      {req.createdAt && (
                        <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
                          {formatDate(req.createdAt)}
                        </p>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs">
                      <p className="font-semibold text-ink">{req.course || '—'}</p>
                      <p className="mt-0.5 text-ink-muted">
                        {[req.marks ? `Marks: ${req.marks}` : '', req.state]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </p>
                    </td>

                    <td className="max-w-xs px-6 py-4 text-xs leading-relaxed text-ink-muted">
                      {req.message || '—'}
                    </td>

                    <td className="px-6 py-4">
                      <select
                        aria-label={`Status for ${req.studentName}`}
                        disabled={updatingId === req.id}
                        value={req.status}
                        onChange={(e) =>
                          void handleUpdate(req.id, { status: e.target.value })
                        }
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium capitalize text-ink focus:border-navy focus:outline-none disabled:opacity-60"
                      >
                        {REQUEST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-6 py-4">
                      <select
                        aria-label={`Assign counsellor for ${req.studentName}`}
                        disabled={updatingId === req.id}
                        value={req.counsellorId}
                        onChange={(e) =>
                          void handleUpdate(req.id, { counsellorId: e.target.value })
                        }
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink focus:border-navy focus:outline-none disabled:opacity-60"
                      >
                        <option value="">Unassigned</option>
                        {counsellors.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
