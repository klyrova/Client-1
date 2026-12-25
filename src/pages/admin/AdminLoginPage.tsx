import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import {
  fetchProfileStatus,
  INACTIVE_ACCOUNT_MESSAGE,
  useAuth,
} from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getSafeRedirectPath } from '../../lib/navigation';
import { supabase } from '../../lib/supabase';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { authMessage, clearAuthMessage, setAuthMessage, isConfigured } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rawFrom = getSafeRedirectPath(
    (location.state as { from?: unknown } | null)?.from,
    '/admin/overview',
  );
  const returnTo = rawFrom.startsWith('/admin') && rawFrom !== '/admin/login'
    ? rawFrom
    : '/admin/overview';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    clearAuthMessage();

    if (!supabase) {
      setError('Supabase is not configured yet. Add your project URL and anon key.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.user) {
        const isInvalidCredentials =
          signInError?.code === 'invalid_credentials' ||
          signInError?.message === 'Invalid login credentials';
        const message = isInvalidCredentials
          ? 'Invalid email or password.'
          : signInError?.message ?? 'Invalid email or password.';
        setError(message);
        toast.error(message);
        setSubmitting(false);
        return;
      }

      const status = await fetchProfileStatus(data.user.id);
      if (!status.isActive) {
        await supabase.auth.signOut();
        setAuthMessage(INACTIVE_ACCOUNT_MESSAGE);
        toast.warning(INACTIVE_ACCOUNT_MESSAGE);
        setSubmitting(false);
        return;
      }

      if (status.role !== 'admin') {
        await supabase.auth.signOut();
        const message = 'Access denied. Only administrator accounts can sign in here.';
        setError(message);
        toast.error(message);
        setSubmitting(false);
        return;
      }

      const metadataName = data.user.user_metadata?.full_name;
      const userName =
        status.fullName ||
        (typeof metadataName === 'string' ? metadataName.trim() : '') ||
        data.user.email?.split('@')[0] ||
        'there';
      toast.success(`Welcome Back, ${userName}!`);
      navigate(returnTo, { replace: true });
    } catch (signInError) {
      const message =
        signInError instanceof Error
          ? signInError.message
          : 'Unable to sign in right now. Please try again.';
      setError(message);
      toast.error(message);
      setSubmitting(false);
    }
  };

  const bannerMessage = error ?? authMessage;

  return (
    <div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-border bg-gold-soft px-3 py-0.5 text-xs font-semibold text-ink">
        <ShieldCheck className="h-3.5 w-3.5 text-gold-hover" aria-hidden="true" />
        Admin Console
      </span>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink">
        Administrator sign in
      </h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        Sign in with an account whose profile role is set to admin.
      </p>

      {!isConfigured && (
        <div className="mt-5 rounded-lg border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink">
          Connect your Supabase project (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) to enable admin sign-in.
        </div>
      )}

      {bannerMessage && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {bannerMessage}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
        <div>
          <label htmlFor="admin-email" className="block text-xs font-semibold text-ink">
            Email address
          </label>
          <input
            id="admin-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="admin-password" className="block text-xs font-semibold text-ink">
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg border border-line bg-surface py-2.5 pl-3.5 pr-10 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover disabled:opacity-60"
        >
          {submitting ? 'Signing in...' : 'Sign in to Admin'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-ink-muted">
        <Link to="/" className="font-semibold text-ink underline hover:text-gold-hover">
          Return to main site
        </Link>
      </p>
    </div>
  );
}
