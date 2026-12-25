import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getSafeRedirectPath } from '../../lib/navigation';
import { supabase } from '../../lib/supabase';

export function SignupPage() {
  const location = useLocation();
  const { isConfigured } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [parentPhone, setParentPhone] = useState('');
  const [consent, setConsent] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const returnTo = getSafeRedirectPath(
    (location.state as { from?: unknown } | null)?.from,
    '/',
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase) {
      setError('Supabase is not configured yet. Add your project URL and anon key.');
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

    if (isMinor && !parentPhone.trim()) {
      setError('Please enter a parent or guardian phone number.');
      return;
    }

    if (!consent) {
      setError('Please accept the consent statement and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            is_minor: isMinor,
            parent_phone: isMinor ? parentPhone.trim() : null,
            consent: true,
          },
        },
      });

      if (
        signUpError ||
        !data.user ||
        (Array.isArray(data.user.identities) && data.user.identities.length === 0)
      ) {
        const message =
          signUpError?.message ??
          'Could not create your account. If you already have an account, please log in.';
        setError(message);
        toast.error(message);
        setSubmitting(false);
        return;
      }

      toast.success('Account Created Successfully!');
      setSuccess(true);
    } catch (signUpError) {
      const message =
        signUpError instanceof Error
          ? signUpError.message
          : 'Unable to create your account right now. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="py-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold-hover">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">
          Check your email
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
          We sent a verification link to <strong className="font-semibold text-ink">{email}</strong>. Open the link to activate your account, then log in.
        </p>
        <Link
          to="/login"
          state={{ from: returnTo }}
          className="mt-6 inline-block rounded-lg bg-gold px-6 py-2.5 text-sm font-semibold text-navy hover:bg-gold-hover"
        >
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
        Create your account
      </h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        Start shortlisting colleges and courses with clear guidance.
      </p>

      {!isConfigured && (
        <div className="mt-5 rounded-lg border border-gold-border bg-gold-soft px-4 py-3 text-xs text-ink">
          Connect your Supabase project (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) to enable registration.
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

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="signup-name" className="block text-xs font-semibold text-ink">
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter full name"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
            />
          </div>

          <div>
            <label htmlFor="signup-phone" className="block text-xs font-semibold text-ink">
              Phone number
            </label>
            <input
              id="signup-phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 00000 00000"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-xs font-semibold text-ink">
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="signup-password" className="block text-xs font-semibold text-ink">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="min-h-[44px] w-full rounded-lg border border-line bg-surface py-2.5 pl-3.5 pr-11 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0 md:pr-9"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-0.5 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center text-ink-subtle hover:text-ink md:right-2.5 md:min-h-0 md:min-w-0"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="signup-confirm" className="block text-xs font-semibold text-ink">
              Confirm password
            </label>
            <input
              id="signup-confirm"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
            />
          </div>
        </div>

        <div className="rounded-xl border border-line-subtle bg-canvas p-3.5">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-xs text-ink md:min-h-0 md:items-start">
            <input
              type="checkbox"
              checked={isMinor}
              onChange={(e) => setIsMinor(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-navy md:mt-0.5"
            />
            <span className="font-medium">I am under 18 years old</span>
          </label>

          {isMinor && (
            <div className="mt-3">
              <label htmlFor="signup-parent-phone" className="block text-xs font-semibold text-ink">
                Parent / guardian phone number
              </label>
              <input
                id="signup-parent-phone"
                type="tel"
                required
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="+91 00000 00000"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0"
              />
            </div>
          )}
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-ink-muted md:min-h-0">
          <input
            type="checkbox"
            required
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-navy"
          />
          <span>
            I agree to receive admissions updates and accept the{' '}
            <Link to="/privacy" className="font-semibold text-ink underline hover:text-gold-hover">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] w-full rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-hover disabled:opacity-60 md:min-h-0"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-ink-muted">
        Already have an account?{' '}
        <Link
          to="/login"
          state={{ from: returnTo }}
          className="font-semibold text-ink underline hover:text-gold-hover"
        >
          Login
        </Link>
      </p>
    </div>
  );
}
