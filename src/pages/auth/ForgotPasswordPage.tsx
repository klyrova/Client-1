import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';

export function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase) {
      setError('Supabase is not configured yet. Add your project URL and anon key.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        },
      );

      if (resetError) {
        setError(resetError.message);
        toast.error(resetError.message);
        setSubmitting(false);
        return;
      }

      toast.info('If an account exists for this email, we sent a password reset link.');
      setSent(true);
    } catch (resetError) {
      const message =
        resetError instanceof Error
          ? resetError.message
          : 'Unable to send reset link right now. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Link
        to="/login"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink md:min-h-0"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to login
      </Link>

      {sent ? (
        <div className="mt-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold-hover">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink">
            Check your email
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            If an account exists for <strong className="font-semibold text-ink">{email}</strong>, we have sent a password reset link.
          </p>
        </div>
      ) : (
        <>
          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-ink">
            Forgot your password?
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            Enter the email address linked to your account and we will send you a reset link.
          </p>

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
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-ink">
                Email address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-hover disabled:opacity-60 md:min-h-0"
            >
              {submitting ? 'Sending link...' : 'Send reset link'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
