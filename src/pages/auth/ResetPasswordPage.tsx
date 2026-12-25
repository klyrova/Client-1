import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';

export function ResetPasswordPage() {
  const { session } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase) {
      setError('Supabase is not configured yet.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        toast.error(updateError.message);
        setSubmitting(false);
        return;
      }
      toast.success('Password updated successfully.');
      setDone(true);
    } catch (updateError) {
      const message =
        updateError instanceof Error
          ? updateError.message
          : 'Unable to update password. Please request a new reset link.';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="py-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">
          Password updated
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Your password has been updated successfully.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block rounded-lg bg-gold px-6 py-2.5 text-sm font-semibold text-navy hover:bg-gold-hover"
        >
          Go to login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
        Set a new password
      </h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        Enter and confirm your new password below.
      </p>

      {!session && (
        <div className="mt-5 rounded-lg border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink">
          Open the password reset link from your email to verify this session before updating your password.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
        <div>
          <label htmlFor="reset-password" className="block text-xs font-semibold text-ink">
            New password
          </label>
          <div className="relative mt-1.5">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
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

        <div>
          <label htmlFor="reset-confirm" className="block text-xs font-semibold text-ink">
            Confirm password
          </label>
          <input
            id="reset-confirm"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] w-full rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-hover disabled:opacity-60 md:min-h-0"
        >
          {submitting ? 'Updating password...' : 'Update password'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-ink-muted">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-ink underline hover:text-gold-hover">
          Back to Login
        </Link>
      </p>
    </div>
  );
}
