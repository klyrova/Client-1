import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  ChevronDown,
  CirclePlus,
  FileText,
  Headphones,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const desktopNavItems = [
  { label: 'Overview', to: '/admin/overview', Icon: LayoutDashboard },
  { label: 'Colleges', to: '/admin/colleges', Icon: Building2, end: true },
  { label: 'New College', to: '/admin/colleges/new', Icon: CirclePlus },
  { label: 'Courses', to: '/admin/courses', Icon: BookOpen },
  { label: 'Users', to: '/admin/users', Icon: Users },
  { label: 'Counsellors', to: '/admin/counsellors', Icon: Headphones },
  { label: 'Requests', to: '/admin/requests', Icon: MessageSquare },
  { label: 'Content', to: '/admin/content', Icon: FileText },
];

function initialsOf(name: string, email: string) {
  const source = name.trim() || email.trim();
  if (!source) return 'A';
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => [...part][0] ?? '')
    .join('')
    .toUpperCase();
}

export function DesktopAdminAccountMenu() {
  const { user, fullName, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const name = fullName.trim() || 'Administrator';
  const email = user?.email ?? '';

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    const signedOut = await signOut();
    if (signedOut) navigate('/admin/login', { replace: true });
  };

  return (
    <div ref={wrapperRef} className="relative hidden md:block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-11 items-center gap-2.5 rounded-xl border border-line bg-white px-2 py-1.5 text-left text-ink shadow-xs transition-colors hover:border-navy/20 hover:bg-canvas focus-visible:ring-2 focus-visible:ring-gold"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-bold tracking-wide text-white">
          {initialsOf(name, email)}
        </span>
        <span className="hidden min-w-0 w-36 flex-col lg:flex">
          <span className="truncate text-sm font-semibold leading-5">{name}</span>
          <span className="truncate text-xs text-ink-muted leading-4">{email}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Admin navigation"
          className="ap-dropdown-enter absolute right-0 top-[calc(100%+10px)] z-50 w-72 origin-top-right rounded-2xl border border-line bg-white p-1.5 shadow-[0_16px_40px_rgba(13,27,42,0.16)]"
        >
          <div className="flex items-center gap-3 px-3 py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white">
              {initialsOf(name, email)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">{name}</span>
              <span className="block truncate text-xs text-ink-muted">{email}</span>
            </span>
          </div>

          <div className="my-1 h-px bg-line-subtle" />

          <nav className="grid gap-0.5" aria-label="Desktop admin navigation">
            {desktopNavItems.map(({ label, to, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-gold-soft font-semibold text-navy'
                      : 'font-medium text-ink-muted hover:bg-canvas hover:text-ink'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="my-1 h-px bg-line-subtle" />

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleLogout()}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
