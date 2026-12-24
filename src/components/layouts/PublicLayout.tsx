import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AnnouncementMarquee } from '../AnnouncementMarquee';
import { BrandMark } from '../BrandMark';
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

          <div className="hidden shrink-0 items-center md:flex md:gap-2.5 lg:gap-4">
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
      <footer className="bg-navy text-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-10 md:px-6 md:py-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10 lg:grid-cols-4">
            <div className="space-y-3">
              <Link to="/" className="inline-flex min-h-[44px] items-center gap-2.5 md:min-h-0">
                <BrandMark className="h-8 w-8 shrink-0" />
                <span className="font-display text-sm font-bold text-white">
                  Arthaprakriya Advisors LLP
                </span>
              </Link>
              <p className="max-w-xs text-xs leading-relaxed text-white/70">
                Clear guidance for choosing the right college and course.
              </p>
            </div>

            <div>
              <h2 className="font-sans text-xs font-semibold tracking-wider text-gold uppercase">
                Quick links
              </h2>
              <ul className="mt-1.5 space-y-0 text-sm text-white/75 md:mt-4 md:space-y-2.5">
                <li>
                  <Link to="/" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/#top-colleges" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Top 10 Colleges
                  </Link>
                </li>
                <li>
                  <Link to="/#choose-city" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Choose Your City
                  </Link>
                </li>
                <li>
                  <Link to="/#counsellors" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Counsellors
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs font-semibold tracking-wider text-gold uppercase">
                Explore
              </h2>
              <ul className="mt-1.5 space-y-0 text-sm text-white/75 md:mt-4 md:space-y-2.5">
                <li>
                  <Link to="/courses" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Courses
                  </Link>
                </li>
                <li>
                  <Link to="/colleges" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Colleges
                  </Link>
                </li>
                <li>
                  <Link to="/saved" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Saved Colleges
                  </Link>
                </li>
                <li>
                  <Link to="/compare" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Compare Colleges
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs font-semibold tracking-wider text-gold uppercase">
                Legal &amp; privacy
              </h2>
              <ul className="mt-1.5 space-y-0 text-sm text-white/75 md:mt-4 md:space-y-2.5">
                <li>
                  <Link to="/privacy" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/counselling" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white md:inline md:min-h-0">
                    Counselling
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-1.5 border-t border-white/10 pt-5 text-center text-xs text-white/60 md:mt-10 md:flex-row md:items-center md:justify-between md:gap-2 md:pt-6 md:text-left">
            <p>&copy; {currentYear} Arthaprakriya Advisors LLP. All rights reserved.</p>
            <p>Clear guidance for choosing the right college and course.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
