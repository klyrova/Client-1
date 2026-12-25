import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import {
  fetchProfileStatus,
  INACTIVE_ACCOUNT_MESSAGE,
  useAuth,
} from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getSafeRedirectPath } from '../../lib/navigation';
import { supabase } from '../../lib/supabase';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { authMessage, clearAuthMessage, setAuthMessage, isConfigured } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const returnTo = getSafeRedirectPath(
    (location.state as { from?: unknown } | null)?.from,
    '/',
  );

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
    } catch (loginError) {
      const message =
        loginError instanceof Error
          ? loginError.message
          : 'Unable to log in right now. Please try again.';
      setError(message);
      toast.error(message);
      setSubmitting(false);
    }
  };

  const bannerMessage = error ?? authMessage;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
        Log in to your account
      </h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        Welcome back. Enter your email and password to continue.
      </p>

      {!isConfigured && (
        <div className="mt-5 rounded-lg border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink">
          Connect your Supabase project (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) to enable sign-in.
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
          <label htmlFor="login-email" className="block text-xs font-semibold text-ink">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="block text-xs font-semibold text-ink">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="inline-flex min-h-[44px] items-center text-xs font-semibold text-ink-muted hover:text-ink hover:underline md:min-h-0"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-0.5 md:mt-1.5">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="min-h-[44px] w-full rounded-lg border border-line bg-surface py-2.5 pl-3.5 pr-11 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0 md:pr-10"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-0.5 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center text-ink-subtle hover:text-ink md:right-3 md:min-h-0 md:min-w-0"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] w-full rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-hover disabled:opacity-60 md:min-h-0"
        >
          {submitting ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-ink-muted">
        New to Arthaprakriya?{' '}
        <Link
          to="/signup"
          state={{ from: returnTo }}
          className="font-semibold text-ink underline hover:text-gold-hover"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
