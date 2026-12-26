import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  Headphones,
  MessageSquare,
  Users,
} from 'lucide-react';
import { StatusBanner } from '../../components/admin/StatusBanner';
import {
  fetchAdminOverview,
  type AdminOverviewData,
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

export function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData>({
    counts: { students: 0, colleges: 0, courses: 0, counsellors: 0, requests: 0 },
    recentSignups: [],
    recentRequests: [],
    errors: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchAdminOverview()
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = [
    { label: 'Students', value: data.counts.students, Icon: Users, to: '/admin/users' },
    { label: 'Colleges', value: data.counts.colleges, Icon: Building2, to: '/admin/colleges' },
    { label: 'Courses', value: data.counts.courses, Icon: BookOpen, to: '/admin/courses' },
    { label: 'Counsellors', value: data.counts.counsellors, Icon: Headphones, to: '/admin/counsellors' },
    { label: 'Requests', value: data.counts.requests, Icon: MessageSquare, to: '/admin/requests' },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Overview
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Live summary of students, colleges, courses, counsellors, and counselling requests.
        </p>
      </div>

      {data.errors.length > 0 && (
        <div className="mt-5">
          <StatusBanner
            type="error"
            message={`Some metrics could not be loaded: ${data.errors.join(', ')}.`}
          />
        </div>
      )}

      {/* Totals */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value, Icon, to }) => (
          <Link
            key={label}
            to={to}
            className="ap-card-hover rounded-2xl border border-line bg-surface p-5 shadow-xs transition-colors hover:border-navy/30"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">{label}</span>
              <Icon className="h-4 w-4 text-gold-hover" aria-hidden="true" />
            </div>
            {isLoading ? (
              <div className="mt-3 h-7 w-14 animate-pulse rounded bg-canvas" />
            ) : (
              <p className="mt-3 font-display text-2xl font-bold text-ink tabular-nums">
                {value}
              </p>
            )}
          </Link>
        ))}
      </div>

      {/* Recent signups + Recent requests */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
          <div className="flex items-center justify-between border-b border-line-subtle px-6 py-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Recent signups
            </h2>
            <Link
              to="/admin/users"
              className="text-xs font-semibold text-ink underline hover:text-gold-hover"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-line-subtle">
            {isLoading ? (
              <p className="px-6 py-10 text-center text-xs text-ink-muted">
                Loading signups...
              </p>
            ) : data.recentSignups.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-ink-muted">
                No recent signups found.
              </p>
            ) : (
              data.recentSignups.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-ink-muted">{user.email}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        user.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-800'
                      }`}
                    >
                      {user.isActive ? 'Active' : 'Disabled'}
                    </span>
                    <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
                      {formatDate(user.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
          <div className="flex items-center justify-between border-b border-line-subtle px-6 py-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Recent requests
            </h2>
            <Link
              to="/admin/requests"
              className="text-xs font-semibold text-ink underline hover:text-gold-hover"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-line-subtle">
            {isLoading ? (
              <p className="px-6 py-10 text-center text-xs text-ink-muted">
                Loading requests...
              </p>
            ) : data.recentRequests.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-ink-muted">
                No counselling requests yet.
              </p>
            ) : (
              data.recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {req.studentName}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {[req.course, req.state].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-full border border-gold-border bg-gold-soft px-2 py-0.5 text-[10px] font-semibold capitalize text-ink">
                      {req.status.replace('_', ' ')}
                    </span>
                    <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
                      {formatDate(req.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
