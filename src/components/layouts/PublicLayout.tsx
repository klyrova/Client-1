import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, Database, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AnnouncementMarquee } from '../AnnouncementMarquee';
import { BrandMark } from '../BrandMark';
import ProfileDropdown from '../kokonutui/profile-dropdown';
import { SupabaseConnectModal } from '../SupabaseConnectModal';
import { isSupabaseConfigured } from '../../lib/supabase';
import { PageTransition, Presence } from '../motion/MotionPrimitives';
import { RouteLoadingFallback } from '../RouteLoadingFallback';

export function PublicLayout() {
  const { user, fullName, isAdmin, signOut } = useAuth();
  const { pathname, hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileCollegesOpen, setMobileCollegesOpen] = useState(false);
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);

  const currentYear = new Date().getFullYear();
  const collegesNavActive =
    pathname.startsWith('/colleges') ||
    pathname === '/saved' ||
    pathname === '/compare';

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex min-h-[44px] items-center rounded-lg bg-[#111827] px-3 text-sm font-semibold text-white transition-colors'
      : 'flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#34363b] transition-colors hover:bg-[#efefec]';

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Sticky dark navy navbar + announcement marquee */}
      <div className="sticky top-0 z-40">
      <header className="relative z-20 border-b border-[#e8e6df] bg-[#fdfcf8]/95 text-[#1b1d20] backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] w-full max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          <Link
            to="/"
            className="flex min-h-[44px] min-w-0 items-center gap-2 md:min-h-0 md:shrink lg:shrink-0 lg:gap-2.5"
          >
            <BrandMark className="h-9 w-9 shrink-0" />
            <span className="font-display text-xs leading-[1.05] font-bold tracking-tight text-[#242629] sm:text-sm md:text-[13px] lg:text-[15px]">
              <span className="block">Arthaprakriya</span>
              <span className="mt-1 block text-[8px] font-medium tracking-normal text-[#575a60] sm:text-[9px] lg:text-[10px]">
                Advisors LLP
              </span>
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-0.5 rounded-full border border-[#cbcdd2] bg-white p-1 shadow-[0_2px_12px_rgba(20,24,32,0.05)] md:flex"
          >
            <Link
              to="/"
              className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-300 ease-out lg:px-5 ${
                pathname === '/' && !hash
                  ? 'bg-[#111827] text-white shadow-sm'
                  : 'text-[#5f6269] hover:bg-[#f1f2f4] hover:text-[#111827]'
              }`}
            >
              Home
            </Link>
            <div className="group relative">
              <Link
                to="/colleges"
                aria-haspopup={user ? 'true' : undefined}
                className={`relative inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-300 ease-out lg:px-5 ${
                  collegesNavActive
                    ? 'bg-[#111827] text-white shadow-sm'
                    : 'text-[#5f6269] hover:bg-[#f1f2f4] hover:text-[#111827]'
                }`}
              >
                Colleges
                {user && <ChevronDown className="h-3 w-3" aria-hidden="true" />}
              </Link>
              {user && (
                <div className="invisible absolute left-1/2 top-full z-50 w-40 -translate-x-1/2 pt-2 opacity-0 transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="rounded-xl border border-[#e4e3df] bg-white p-1.5 shadow-[0_10px_28px_rgba(20,24,32,0.14)]">
                    {[
                      { label: 'All colleges', to: '/colleges' },
                      { label: 'Saved colleges', to: '/saved' },
                      { label: 'Compare colleges', to: '/compare' },
                    ].map((item) => {
                      const isActive =
                        item.to === '/colleges'
                          ? pathname.startsWith('/colleges')
                          : pathname === item.to;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className={`block rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-[#111827] text-white'
                              : 'text-[#454850] hover:bg-[#f1f2f4] hover:text-[#111827]'
                          }`}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <Link
              to="/courses"
              className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-300 ease-out lg:px-5 ${
                pathname === '/courses'
                  ? 'bg-[#111827] text-white shadow-sm'
                  : 'text-[#5f6269] hover:bg-[#f1f2f4] hover:text-[#111827]'
              }`}
            >
              Courses
            </Link>
            <Link
              to="/counselling"
              className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-300 ease-out lg:px-5 ${
                pathname === '/counselling'
                  ? 'bg-[#111827] text-white shadow-sm'
                  : 'text-[#5f6269] hover:bg-[#f1f2f4] hover:text-[#111827]'
              }`}
            >
              Request Counselling
            </Link>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2.5">
            {isAdmin && (
              <Link
                to="/admin/overview"
                className="hidden whitespace-nowrap text-sm font-medium text-[#34363b] transition-colors hover:text-[#111827] md:inline-flex"
              >
                Admin
              </Link>
            )}
            {user ? (
              <>
                <button
                  type="button"
                  aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="ap-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#dedfe3] bg-white text-[#34363b] transition-all hover:bg-[#f2f3f5] md:hidden"
                >
                  {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
                <ProfileDropdown
                  accounts={[
                    {
                      id: user.id,
                      name: fullName.trim() || user.email?.split('@')[0] || 'Account',
                      email: user.email ?? '',
                    },
                  ]}
                  items={[]}
                  onSignOut={() => {
                    void signOut();
                  }}
                />
              </>
            ) : (
              <>
                <div className="hidden items-center gap-2.5 md:flex">
                  <Link
                    to="/login"
                    className="ap-btn whitespace-nowrap px-2 text-sm font-medium text-[#34363b] transition-colors hover:text-[#111827]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className="ap-btn whitespace-nowrap rounded-full bg-[#f3a712] px-5 py-2.5 text-sm font-bold text-[#17191d] shadow-[0_5px_16px_rgba(243,167,18,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#ffb51e]"
                  >
                    Sign up →
                  </Link>
                </div>
                <Link
                  to="/signup"
                  className="ap-btn whitespace-nowrap rounded-full bg-[#f3a712] px-4 py-2 text-sm font-bold text-[#17191d] md:hidden"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign up →
                </Link>
                <button
                  type="button"
                  aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="ap-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#dedfe3] bg-white text-[#34363b] transition-all hover:bg-[#f2f3f5] md:hidden"
                >
                  {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </>
            )}
          </div>
        </div>

        <Presence show={menuOpen}>
          {(state) => (
            <nav
              aria-label="Mobile navigation"
              className={`max-h-[calc(100dvh-4.75rem)] overflow-y-auto border-t border-[#ecebe6] bg-[#fdfcf8] px-4 py-3 text-[#34363b] md:hidden ${
                state === 'entering' ? 'ap-menu-enter' : 'ap-menu-exit'
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <NavLink
                  to="/"
                  end
                  className={mobileLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  Home
                </NavLink>
                {user ? (
                  <div>
                    <button
                      type="button"
                      aria-expanded={mobileCollegesOpen}
                      onClick={() => setMobileCollegesOpen((open) => !open)}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors ${
                        collegesNavActive
                          ? 'bg-[#111827] font-semibold text-white'
                          : 'text-[#34363b] hover:bg-[#efefec]'
                      }`}
                    >
                      Colleges
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          mobileCollegesOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {mobileCollegesOpen && (
                      <div className="ml-3 flex flex-col gap-0.5 border-l border-[#d9d8d2] py-1 pl-2">
                        {[
                          { label: 'All colleges', to: '/colleges' },
                          { label: 'Saved colleges', to: '/saved' },
                          { label: 'Compare colleges', to: '/compare' },
                        ].map((item) => (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            className={mobileLinkClass}
                            onClick={() => setMenuOpen(false)}
                          >
                            {item.label}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <NavLink
                    to="/colleges"
                    className={mobileLinkClass}
                    onClick={() => setMenuOpen(false)}
                  >
                    Colleges
                  </NavLink>
                )}
                <NavLink
                  to="/courses"
                  className={mobileLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  Courses
                </NavLink>
                <NavLink
                  to="/counselling"
                  className={mobileLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  Request Counselling
                </NavLink>
                <div className="mt-2 flex flex-col gap-2 border-t border-[#e8e6df] pt-3">
                  {isAdmin && (
                    <Link
                      to="/admin/overview"
                      className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#34363b] transition-colors hover:bg-[#efefec]"
                      onClick={() => setMenuOpen(false)}
                    >
                      Admin
                    </Link>
                  )}

                  {!user && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <Link
                        to="/login"
                        className="ap-btn inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d5d7dc] bg-white px-4 py-2 text-sm font-semibold text-[#34363b] transition-colors hover:bg-[#f2f3f5]"
                        onClick={() => setMenuOpen(false)}
                      >
                        Login
                      </Link>
                      <Link
                        to="/signup"
                        className="ap-btn inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#f3a712] px-4 py-2 text-sm font-semibold text-[#17191d] transition-colors hover:bg-[#ffb51e]"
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
        <Suspense fallback={<RouteLoadingFallback />}>
          <PageTransition
            transitionKey={pathname}
            className={pathname.startsWith('/colleges/') ? 'ap-college-detail-enter' : ''}
          >
            <Outlet />
          </PageTransition>
        </Suspense>
      </main>

      {/* Dark navy footer */}
      <footer className="bg-[#070D21] text-white border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-5 py-10 md:px-6 md:pt-12 md:pb-8">
          <div className="grid gap-8 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-3">
              <Link to="/" className="inline-flex items-start gap-2.5">
                <BrandMark className="h-8 w-8 shrink-0" />
                <span className="font-display text-sm font-bold leading-tight text-white">
                  Arthaprakriya Advisors LLP
                </span>
              </Link>
              <p className="mt-4 max-w-xs text-xs leading-relaxed text-slate-300">
                Clear guidance for choosing the right college and course. Transparent, student-first admissions counselling across India.
              </p>
            </div>

            <div className="md:col-span-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">Quick links</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                <li><Link className="hover:text-white" to="/">Home</Link></li>
                <li><Link className="hover:text-white" to="/#top-colleges">Top 10 Colleges</Link></li>
                <li><Link className="hover:text-white" to="/#choose-city">Choose Your City</Link></li>
                <li><Link className="hover:text-white" to="/#counsellors">Counsellors</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">Office contact</h2>
              <div className="mt-3 space-y-2.5 text-sm text-slate-300">
                <p>402, Prabhat Chambers, FC Road, Pune 411004</p>
                <p><a className="hover:text-white" href="tel:+912248901120">+91 22 4890 1120</a></p>
                <p><a className="hover:text-white" href="mailto:guidance@arthaprakriya.in">guidance@arthaprakriya.in</a></p>
              </div>
            </div>

            <div className="md:col-span-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">Legal &amp; privacy</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                <li><Link className="hover:text-white" to="/privacy">Privacy Policy</Link></li>
                <li><Link className="hover:text-white" to="/terms">Terms of Use</Link></li>
                <li><Link className="hover:text-white" to="/ethics">Counselling Ethics Charter</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-9 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-slate-400 md:flex-row md:items-center md:justify-between">
            <p>&copy; {currentYear} Arthaprakriya Advisors LLP. All rights reserved.</p>
            <p>Transparent, student-first college counselling.</p>
          </div>
        </div>
      </footer>

      <SupabaseConnectModal isOpen={supabaseModalOpen} onClose={() => setSupabaseModalOpen(false)} />
    </div>
  );
}
