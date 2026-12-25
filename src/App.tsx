import { useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { RequireAdmin } from './components/guards/RequireAdmin';
import { RequireStudent } from './components/guards/RequireStudent';
import { AdminLayout } from './components/layouts/AdminLayout';
import { AuthLayout } from './components/layouts/AuthLayout';
import { PublicLayout } from './components/layouts/PublicLayout';
import { PageShell } from './components/PageShell';

import { HomePage } from './pages/public/HomePage';
import { CoursesPage } from './pages/public/CoursesPage';
import { CollegesPage } from './pages/public/CollegesPage';
import { CollegeDetailPage } from './pages/public/CollegeDetailPage';
import { PrivacyPage } from './pages/public/PrivacyPage';

import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

import { SavedPage } from './pages/student/SavedPage';
import { ComparePage } from './pages/student/ComparePage';
import { CounsellingPage } from './pages/student/CounsellingPage';

import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminCollegesPage } from './pages/admin/AdminCollegesPage';
import { AdminNewCollegePage } from './pages/admin/AdminNewCollegePage';
import { AdminCollegeDetailPage } from './pages/admin/AdminCollegeDetailPage';
import { AdminCoursesPage } from './pages/admin/AdminCoursesPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminCounsellorsPage } from './pages/admin/AdminCounsellorsPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';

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
  return (
    <BrowserRouter>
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

            {/* Student routes (login required) */}
            <Route element={<RequireStudent />}>
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/counselling" element={<CounsellingPage />} />
            </Route>

            <Route path="*" element={<PageShell title="Page Not Found" />} />
          </Route>

          {/* Auth routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
          </Route>

          {/* Admin routes (profiles.role = 'admin' required) */}
          <Route element={<RequireAdmin />}>
            <Route element={<AdminLayout />}>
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
    </BrowserRouter>
  );
}
