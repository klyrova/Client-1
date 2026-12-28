import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../BrandMark';
import { AdminNotificationsCenter } from '../admin/AdminNotificationsCenter';
import { DesktopAdminAccountMenu } from '../admin/DesktopAdminAccountMenu';
import { PageTransition } from '../motion/MotionPrimitives';
import { RouteLoadingFallback } from '../RouteLoadingFallback';

const adminNavItems = [
  { label: 'Overview', to: '/admin/overview' },
  { label: 'Colleges', to: '/admin/colleges', end: true },
  { label: 'New College', to: '/admin/colleges/new' },
  { label: 'Courses', to: '/admin/courses' },
  { label: 'Users', to: '/admin/users' },
  { label: 'Counsellors', to: '/admin/counsellors' },
  { label: 'Requests', to: '/admin/requests' },
  { label: 'Content', to: '/admin/content' },
];

export function AdminLayout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const handleLogout = async () => {
    const signedOut = await signOut();
    if (signedOut) navigate('/admin/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex min-h-[44px] items-center rounded-lg bg-gold px-3 py-2 text-sm font-semibold text-navy md:min-h-0'
      : 'flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white md:min-h-0';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--color-bg)] text-[var(--color-ink)]">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <Link
          to="/admin/overview"
          onClick={() => setSidebarOpen(false)}
          className="inline-flex min-h-[44px] items-center gap-2.5 md:min-h-0"
        >
          <BrandMark className="h-7 w-7 shrink-0" />
          <span className="truncate font-display text-sm font-bold text-white">
            Admin Console
          </span>
        </Link>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white md:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
        {adminNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white md:min-h-0"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <button
            type="button"
            aria-label="Dismiss sidebar"
            className="fixed inset-0 bg-navy-deep/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 h-dvh w-[min(16rem,82vw)] max-w-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-navy px-4 text-white md:h-16 md:border-b md:border-line md:bg-surface md:px-6 md:text-ink">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate font-display text-sm font-bold md:text-base">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <AdminNotificationsCenter />
            <DesktopAdminAccountMenu />
          </div>
        </header>

        <main className="min-w-0 flex-1 bg-canvas">
          <Suspense fallback={<RouteLoadingFallback />}>
            <PageTransition transitionKey={pathname}>
              <Outlet />
            </PageTransition>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
