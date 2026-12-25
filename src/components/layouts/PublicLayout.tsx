import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Database, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AnnouncementMarquee } from '../AnnouncementMarquee';
import { BrandMark } from '../BrandMark';
import { SupabaseConnectModal } from '../SupabaseConnectModal';
import { isSupabaseConfigured } from '../../lib/supabase';
import { PageTransition, Presence } from '../motion/MotionPrimitives';

const baseNavItems = [
  { label: 'Home', to: '/', end: true },
  { label: 'Courses', to: '/courses', end: false },
  { label: 'Colleges', to: '/colleges', end: false },
];

const studentNavItems = [
  { label: 'Saved', to: '/saved', end: false },
  { label: 'Compare', to: '/compare', end: false },
  { label: 'Counselling', to: '/counselling', end: false },
];

export function PublicLayout() {
  const { user, isAdmin, signOut } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);

  const navItems = user ? [...baseNavItems, ...studentNavItems] : baseNavItems;
  const currentYear = new Date().getFullYear();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'whitespace-nowrap shrink-0 text-sm font-medium text-gold transition-colors'
      : 'whitespace-nowrap shrink-0 text-sm font-medium text-white/80 transition-colors hover:text-white';

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-gold transition-colors'
      : 'flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-white/85 transition-colors hover:bg-white/5 hover:text-white';

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Sticky dark navy navbar + announcement marquee */}
      <div className="sticky top-0 z-40">
      <header className="relative bg-navy text-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 md:gap-4 md:px-4 lg:gap-8 lg:px-6">
          <Link
            to="/"
            className="flex min-h-[44px] min-w-0 items-center gap-2 md:min-h-0 md:shrink lg:shrink-0 lg:gap-2.5"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="truncate font-display text-sm font-bold tracking-tight text-white md:text-[13px] lg:text-[15px]">
              Arthaprakriya Advisors LLP
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden items-center md:flex md:gap-3.5 lg:gap-6"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center md:flex md:gap-2 lg:gap-3">
            <button
              type="button"
              onClick={() => setSupabaseModalOpen(true)}
              className="ap-btn inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-2.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10"
              title="Connect Supabase"
            >
              <Database className={`h-3.5 w-3.5 ${isSupabaseConfigured ? 'text-emerald-400' : 'text-gold'}`} />
              <span className="hidden xl:inline">{isSupabaseConfigured ? 'Supabase Connected' : 'Connect Supabase'}</span>
              <span className="xl:hidden">Supabase</span>
            </button>
            {isAdmin && (
              <Link
                to="/admin/overview"
                className="whitespace-nowrap text-sm font-medium text-white/80 transition-colors hover:text-white"
              >
                Admin
              </Link>
            )}
            {user ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="ap-btn whitespace-nowrap rounded-lg border border-white/25 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10 lg:px-4 lg:py-2"
              >
                Logout
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="ap-btn whitespace-nowrap text-sm font-medium text-white/90 hover:text-white"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="ap-btn whitespace-nowrap rounded-lg bg-gold px-3 py-1.5 text-sm font-semibold text-navy hover:bg-gold-hover lg:px-4 lg:py-2"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="ap-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/10 md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <Presence show={menuOpen}>
          {(state) => (
            <nav
              aria-label="Mobile navigation"
              className={`max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 bg-navy-deep px-4 py-3 md:hidden ${
                state === 'entering' ? 'ap-menu-enter' : 'ap-menu-exit'
              }`}
            >
              <div className="flex flex-col gap-0.5">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={mobileLinkClass}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                ))}
                <div className="mt-2 flex flex-col gap-2 border-t border-white/10 pt-3">
                  {isAdmin && (
                    <Link
                      to="/admin/overview"
                      className="flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-white/85 hover:bg-white/5 hover:text-white"
                      onClick={() => setMenuOpen(false)}
                    >
                      Admin
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSupabaseModalOpen(true);
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2 text-sm font-medium text-gold hover:bg-white/5"
                  >
                    <Database className="h-4 w-4" />
                    <span>{isSupabaseConfigured ? 'Supabase Connected' : 'Connect Supabase'}</span>
                  </button>
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="ap-btn inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-white/25 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
                    >
                      Logout
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <Link
                        to="/login"
                        className="ap-btn inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/25 px-4 py-2 text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white"
                        onClick={() => setMenuOpen(false)}
                      >
                        Login
                      </Link>
                      <Link
                        to="/signup"
                        className="ap-btn inline-flex min-h-[44px] items-center justify-center rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy hover:bg-gold-hover"
                        onClick={() => setMenuOpen(false)}
                      >
                        Sign up
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </nav>
          )}
        </Presence>
      </header>

      {/* Announcement marquee from `announcements` table */}
      <AnnouncementMarquee />
      </div>

      <main className="min-w-0 flex-1">
        <PageTransition transitionKey={pathname}>
          <Outlet />
        </PageTransition>
      </main>

      {/* Dark navy footer */}
      <footer className="bg-[#070D21] text-white border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6 md:py-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <Link to="/" className="inline-flex items-center gap-2">
                <BrandMark className="h-7 w-7 shrink-0" />
                <span className="font-display text-sm font-bold text-white">
                  Arthaprakriya Advisors LLP
                </span>
              </Link>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                402, Prabhat Chambers, FC Road, Pune 411004 · guidance@arthaprakriya.in
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 md:gap-3">
              <Link to="/#top-colleges" className="rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10">
                Top 10
              </Link>
              <Link to="/#choose-city" className="rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10">
                Cities
              </Link>
              <Link to="/#counsellors" className="rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10">
                Counsellors
              </Link>
              <Link to="/privacy" className="rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10">
                Privacy
              </Link>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-slate-400 md:flex-row md:items-center md:justify-between">
            <p>&copy; {currentYear} Arthaprakriya Advisors LLP. All rights reserved.</p>
            <p>Transparent, student-first counselling.</p>
          </div>
        </div>
      </footer>

      <SupabaseConnectModal isOpen={supabaseModalOpen} onClose={() => setSupabaseModalOpen(false)} />
    </div>
  );
}
