import { lazy, Suspense, useCallback, useLayoutEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { RequireAdmin } from './components/guards/RequireAdmin';
import { RequireStudent } from './components/guards/RequireStudent';
import { PublicLayout } from './components/layouts/PublicLayout';
import { RouteLoadingFallback } from './components/RouteLoadingFallback';
import { IntroCurtain } from './components/IntroCurtain';

import { HomePage } from './pages/public/HomePage';

const AdminLayout = lazy(() =>
  import('./components/layouts/AdminLayout').then(({ AdminLayout }) => ({
    default: AdminLayout,
  })),
);
const AuthLayout = lazy(() =>
  import('./components/layouts/AuthLayout').then(({ AuthLayout }) => ({
    default: AuthLayout,
  })),
);
const PageShell = lazy(() =>
  import('./components/PageShell').then(({ PageShell }) => ({ default: PageShell })),
);
const CoursesPage = lazy(() =>
  import('./pages/public/CoursesPage').then(({ CoursesPage }) => ({ default: CoursesPage })),
);
const CollegesPage = lazy(() =>
  import('./pages/public/CollegesPage').then(({ CollegesPage }) => ({ default: CollegesPage })),
);
const CollegeDetailPage = lazy(() =>
  import('./pages/public/CollegeDetailPage').then(({ CollegeDetailPage }) => ({
    default: CollegeDetailPage,
  })),
);
const PrivacyPage = lazy(() =>
  import('./pages/public/PrivacyPage').then(({ PrivacyPage }) => ({ default: PrivacyPage })),
);
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then(({ LoginPage }) => ({ default: LoginPage })),
);
const SignupPage = lazy(() =>
  import('./pages/auth/SignupPage').then(({ SignupPage }) => ({ default: SignupPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then(({ ForgotPasswordPage }) => ({
    default: ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then(({ ResetPasswordPage }) => ({
    default: ResetPasswordPage,
  })),
);
const SavedPage = lazy(() =>
  import('./pages/student/SavedPage').then(({ SavedPage }) => ({ default: SavedPage })),
);
const ComparePage = lazy(() =>
  import('./pages/student/ComparePage').then(({ ComparePage }) => ({ default: ComparePage })),
);
const CounsellingPage = lazy(() =>
  import('./pages/student/CounsellingPage').then(({ CounsellingPage }) => ({
    default: CounsellingPage,
  })),
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then(({ AdminLoginPage }) => ({
    default: AdminLoginPage,
  })),
);
const AdminOverviewPage = lazy(() =>
  import('./pages/admin/AdminOverviewPage').then(({ AdminOverviewPage }) => ({
    default: AdminOverviewPage,
  })),
);
const AdminCollegesPage = lazy(() =>
  import('./pages/admin/AdminCollegesPage').then(({ AdminCollegesPage }) => ({
    default: AdminCollegesPage,
  })),
);
const AdminNewCollegePage = lazy(() =>
  import('./pages/admin/AdminNewCollegePage').then(({ AdminNewCollegePage }) => ({
    default: AdminNewCollegePage,
  })),
);
const AdminCollegeDetailPage = lazy(() =>
  import('./pages/admin/AdminCollegeDetailPage').then(({ AdminCollegeDetailPage }) => ({
    default: AdminCollegeDetailPage,
  })),
);
const AdminCoursesPage = lazy(() =>
  import('./pages/admin/AdminCoursesPage').then(({ AdminCoursesPage }) => ({
    default: AdminCoursesPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then(({ AdminUsersPage }) => ({
    default: AdminUsersPage,
  })),
);
const AdminCounsellorsPage = lazy(() =>
  import('./pages/admin/AdminCounsellorsPage').then(({ AdminCounsellorsPage }) => ({
    default: AdminCounsellorsPage,
  })),
);
const AdminRequestsPage = lazy(() =>
  import('./pages/admin/AdminRequestsPage').then(({ AdminRequestsPage }) => ({
    default: AdminRequestsPage,
  })),
);
const AdminContentPage = lazy(() =>
  import('./pages/admin/AdminContentPage').then(({ AdminContentPage }) => ({
    default: AdminContentPage,
  })),
);

function RouteScrollManager() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    let frame = 0;
    if (!hash) {
      window.scrollTo(0, 0);
    } else {
      frame = window.requestAnimationFrame(() => {
        const target = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname, hash]);

  return null;
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const completeIntro = useCallback(() => setShowIntro(false), []);

  return (
    <BrowserRouter>
      <div inert={showIntro} aria-hidden={showIntro}>
        <RouteScrollManager />
        <ToastProvider>
          <AuthProvider>
            <Routes>
              {/* Public & student routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/colleges" element={<CollegesPage />} />
                <Route path="/colleges/:slug" element={<CollegeDetailPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />

                <Route element={<RequireStudent />}>
                  <Route path="/saved" element={<SavedPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/counselling" element={<CounsellingPage />} />
                </Route>

                <Route path="*" element={<PageShell title="Page Not Found" />} />
              </Route>

              {/* Auth routes */}
              <Route
                element={
                  <Suspense fallback={<RouteLoadingFallback />}>
                    <AuthLayout />
                  </Suspense>
                }
              >
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
              </Route>

              {/* Admin routes (profiles.role = 'admin' required) */}
              <Route element={<RequireAdmin />}>
                <Route
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <AdminLayout />
                    </Suspense>
                  }
                >
                  <Route
                    path="/admin"
                    element={<Navigate to="/admin/overview" replace />}
                  />
                  <Route path="/admin/overview" element={<AdminOverviewPage />} />
                  <Route path="/admin/colleges" element={<AdminCollegesPage />} />
                  <Route
                    path="/admin/colleges/new"
                    element={<AdminNewCollegePage />}
                  />
                  <Route
                    path="/admin/colleges/:id"
                    element={<AdminCollegeDetailPage />}
                  />
                  <Route path="/admin/courses" element={<AdminCoursesPage />} />
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                  <Route
                    path="/admin/counsellors"
                    element={<AdminCounsellorsPage />}
                  />
                  <Route path="/admin/requests" element={<AdminRequestsPage />} />
                  <Route path="/admin/content" element={<AdminContentPage />} />
                </Route>
              </Route>
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </div>
      {showIntro && <IntroCurtain onComplete={completeIntro} />}
    </BrowserRouter>
  );
}
