import { Suspense, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, ShieldCheck, Users, X } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { PageTransition } from '../motion/MotionPrimitives';
import { RouteLoadingFallback } from '../RouteLoadingFallback';

function getPanelCopy(pathname: string) {
  if (pathname.startsWith('/signup')) {
    return {
      description:
        'Create your free student or parent account to compare colleges, view fee structures, and request personalised counselling.',
      noteTitle: 'Built for students & parents',
      noteBody:
        'Parents and students can collaborate on college shortlists and counselling sessions together.',
      Icon: Users,
    };
  }
  if (pathname.startsWith('/forgot-password')) {
    return {
      description:
        'We will send a secure password reset link to your registered email address so you can get back to your shortlist.',
      noteTitle: 'Account recovery',
      noteBody: 'Use the email address you registered with to receive your reset link.',
      Icon: ShieldCheck,
    };
  }
  if (pathname.startsWith('/reset-password')) {
    return {
      description:
        'Choose a new password for your Arthaprakriya account to continue exploring colleges and counselling.',
      noteTitle: 'Password tips',
      noteBody: 'Use at least 8 characters with a mix of letters and numbers.',
      Icon: ShieldCheck,
    };
  }
  return {
    description:
      'Access fee structures, eligibility criteria, saved shortlists, and one-on-one counselling across India.',
    noteTitle: 'Student-first & transparent',
    noteBody: 'Trusted by students and parents for calm, structured admissions guidance.',
    Icon: ShieldCheck,
  };
}

export function AuthLayout() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const copy = getPanelCopy(pathname);
  const NoteIcon = copy.Icon;
  const currentYear = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-[#e8e6df] bg-[#fdfcf8]/95 text-[#1b1d20] backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] w-full max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          <Link to="/" className="inline-flex min-h-[44px] min-w-0 items-center gap-2.5 md:min-h-0">
            <BrandMark className="h-9 w-9 shrink-0" />
            <span className="font-display text-xs leading-[1.05] font-bold tracking-tight text-[#242629] sm:text-sm">
              <span className="block">Arthaprakriya</span>
              <span className="mt-1 block text-[8px] font-medium tracking-normal text-[#575a60] sm:text-[9px]">
                Advisors LLP
              </span>
            </span>
          </Link>

          <nav className="hidden items-center rounded-full border border-[#cbcdd2] bg-white p-1 shadow-[0_2px_12px_rgba(20,24,32,0.05)] md:flex">
            <Link to="/" className="rounded-full px-4 py-2 text-xs font-semibold text-[#5f6269] transition-colors hover:bg-[#f1f2f4] hover:text-[#111827]">
              Home
            </Link>
            <Link to="/colleges" className="rounded-full px-4 py-2 text-xs font-semibold text-[#5f6269] transition-colors hover:bg-[#f1f2f4] hover:text-[#111827]">
              Colleges
            </Link>
            <Link to="/courses" className="rounded-full px-4 py-2 text-xs font-semibold text-[#5f6269] transition-colors hover:bg-[#f1f2f4] hover:text-[#111827]">
              Courses
            </Link>
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 md:flex">
            <Link to="/login" className="whitespace-nowrap px-2 text-sm font-medium text-[#34363b] transition-colors hover:text-[#111827]">
              Login
            </Link>
            <Link
              to="/signup"
              className="whitespace-nowrap rounded-full bg-[#f3a712] px-5 py-2.5 text-sm font-bold text-[#17191d] shadow-[0_5px_16px_rgba(243,167,18,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#ffb51e]"
            >
              Sign up →
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/signup"
              className="whitespace-nowrap rounded-full bg-[#f3a712] px-4 py-2 text-sm font-bold text-[#17191d]"
              onClick={() => setMenuOpen(false)}
            >
              Sign up →
            </Link>
            <button
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#dedfe3] bg-white text-[#34363b] transition-colors hover:bg-[#f2f3f5] md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="max-h-[calc(100dvh-4.75rem)] overflow-y-auto border-t border-[#ecebe6] bg-[#fdfcf8] px-4 py-3 text-[#34363b] md:hidden"
          >
            <div className="flex flex-col gap-0.5">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#34363b] transition-colors hover:bg-[#efefec]"
              >
                Home
              </Link>
              <Link
                to="/courses"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#34363b] transition-colors hover:bg-[#efefec]"
              >
                Courses
              </Link>
              <Link
                to="/colleges"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#34363b] transition-colors hover:bg-[#efefec]"
              >
                Colleges
              </Link>
              <div className="mt-2 grid grid-cols-2 gap-2.5 border-t border-[#e8e6df] pt-3">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d5d7dc] bg-white px-4 py-2 text-sm font-semibold text-[#34363b] transition-colors hover:bg-[#f2f3f5]"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#f3a712] px-4 py-2 text-sm font-semibold text-[#17191d] transition-colors hover:bg-[#ffb51e]"
                >
                  Sign up
                </Link>
              </div>
            </div>
          </nav>
        )}
      </header>

      <main className="flex min-w-0 flex-1 items-start justify-center px-4 py-6 md:items-center md:px-6 md:py-10 lg:py-14">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-line bg-surface shadow-sm md:grid-cols-12">
          {/* Left brand panel (compact top strip on mobile) */}
          <div className="flex min-w-0 flex-col justify-between bg-navy p-5 text-white md:col-span-5 md:p-9">
            <div>
              <Link to="/" className="inline-flex min-h-[44px] items-center gap-2.5 md:min-h-0">
                <BrandMark className="h-8 w-8 md:h-9 md:w-9" />
                <span className="font-display text-sm font-bold text-white">
                  Arthaprakriya Advisors LLP
                </span>
              </Link>

              <h2 className="mt-4 font-display text-xl leading-tight font-bold tracking-tight text-white md:mt-8 md:text-[26px]">
                Clear guidance for choosing the right college and course.
              </h2>

              <p className="mt-4 hidden text-sm leading-relaxed text-white/75 md:block">
                {copy.description}
              </p>
            </div>

            <div className="mt-3 md:mt-10 md:border-t md:border-white/15 md:pt-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-gold">
                <NoteIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.noteTitle}</span>
              </p>
              <p className="mt-1.5 hidden text-xs leading-relaxed text-white/70 md:block">
                {copy.noteBody}
              </p>
            </div>
          </div>

          {/* Right form panel */}
          <div className="min-w-0 p-5 md:col-span-7 md:p-9">
            <Suspense fallback={<RouteLoadingFallback />}>
              <PageTransition transitionKey={pathname}>
                <Outlet />
              </PageTransition>
            </Suspense>
          </div>
        </div>
      </main>

      {/* Stacked mobile footer matching PDF */}
      <footer className="bg-[var(--color-bg)] text-[var(--color-ink)] md:hidden">
        <div className="mx-auto w-full max-w-6xl px-5 py-10">
          <div className="grid grid-cols-1 gap-8">
            <div className="space-y-3">
              <Link to="/" className="inline-flex min-h-[44px] items-center gap-2.5">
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
              <ul className="mt-1.5 text-sm text-white/75">
                <li>
                  <Link to="/" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/#top-colleges" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Top 10 Colleges
                  </Link>
                </li>
                <li>
                  <Link to="/#choose-city" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Choose Your City
                  </Link>
                </li>
                <li>
                  <Link to="/#counsellors" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Counsellors
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs font-semibold tracking-wider text-gold uppercase">
                Explore
              </h2>
              <ul className="mt-1.5 text-sm text-white/75">
                <li>
                  <Link to="/courses" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Courses
                  </Link>
                </li>
                <li>
                  <Link to="/colleges" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Colleges
                  </Link>
                </li>
                <li>
                  <Link to="/saved" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Saved Colleges
                  </Link>
                </li>
                <li>
                  <Link to="/compare" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Compare Colleges
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs font-semibold tracking-wider text-gold uppercase">
                Legal &amp; privacy
              </h2>
              <ul className="mt-1.5 text-sm text-white/75">
                <li>
                  <Link to="/privacy" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/counselling" className="inline-flex min-h-[44px] items-center hover:text-white">
                    Counselling
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-1.5 border-t border-white/10 pt-5 text-center text-xs text-white/60">
            <p>&copy; {currentYear} Arthaprakriya Advisors LLP. All rights reserved.</p>
            <p>Clear guidance for choosing the right college and course.</p>
          </div>
        </div>
      </footer>

      {/* Existing compact footer on tablet/desktop */}
      <footer className="hidden bg-navy py-5 text-xs text-white/60 md:block">
        <div className="mx-auto flex w-full max-w-6xl flex-row items-center justify-between gap-2 px-6">
          <p>&copy; {currentYear} Arthaprakriya Advisors LLP. All rights reserved.</p>
          <Link to="/privacy" className="hover:text-white">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
}
