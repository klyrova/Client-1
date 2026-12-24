import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Headphones } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchCounsellingOptions,
  submitCounsellingRequest,
  type CounsellingOptions,
} from '../../lib/studentData';

export function CounsellingPage() {
  const { user, fullName: profileName, phone: profilePhone, refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const collegeParam = searchParams.get('college')?.trim() ?? '';

  const [options, setOptions] = useState<CounsellingOptions>({ courses: [], states: [] });
  const [name, setName] = useState(profileName);
  const [phone, setPhone] = useState(profilePhone);
  const [courseId, setCourseId] = useState('');
  const [marks, setMarks] = useState('');
  const [stateId, setStateId] = useState('');
  const [message, setMessage] = useState(
    collegeParam ? `Interested in counselling for ${collegeParam}.` : '',
  );
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const prefilledNameRef = useRef(Boolean(profileName));
  const prefilledPhoneRef = useRef(Boolean(profilePhone));

  useEffect(() => {
    if (profileName && !prefilledNameRef.current) {
      setName(profileName);
      prefilledNameRef.current = true;
    }
    if (profilePhone && !prefilledPhoneRef.current) {
      setPhone(profilePhone);
      prefilledPhoneRef.current = true;
    }
  }, [profileName, profilePhone]);

  useEffect(() => {
    let cancelled = false;
    fetchCounsellingOptions()
      .then((res) => {
        if (!cancelled) setOptions(res);
      })
      .catch(() => {
        // Keep free-text fallback usable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('Please log in to request counselling.');
      return;
    }

    if (!consent) {
      setError('Please provide your consent so a counsellor can contact you.');
      return;
    }

    setSubmitting(true);
    const res = await submitCounsellingRequest({
      userId: user.id,
      name,
      phone,
      courseId,
      marks,
      stateId,
      message,
    });
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    await refreshProfile();
    setSubmitted(true);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-6 md:py-12 lg:py-16">
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs md:p-10">
        {submitted ? (
          <div className="py-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">
              Request submitted
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
              Thank you. Your profile contact details and counselling request have been saved, and an advisor will reach out soon.
            </p>
            <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to="/colleges"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-navy hover:bg-gold-hover md:min-h-0"
              >
                Browse colleges
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                  setConsent(false);
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line px-5 py-2.5 text-sm font-semibold text-ink hover:bg-canvas md:min-h-0"
              >
                Submit another request
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Request personal counselling
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Share your academic profile and preferences so an Arthaprakriya counsellor can guide your shortlist.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4 md:space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="counselling-name" className="block text-xs font-semibold text-ink">
                    Name
                  </label>
                  <input
                    id="counselling-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="counselling-phone" className="block text-xs font-semibold text-ink">
                    Phone
                  </label>
                  <input
                    id="counselling-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 00000 00000"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="counselling-course" className="block text-xs font-semibold text-ink">
                    Course
                  </label>
                  <select
                    id="counselling-course"
                    required
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
                  >
                    <option value="">Select a course</option>
                    {options.courses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="counselling-marks" className="block text-xs font-semibold text-ink">
                    Marks percentage (%)
                  </label>
                  <input
                    id="counselling-marks"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step="0.01"
                    required
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    placeholder="e.g. 88.5"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="counselling-state" className="block text-xs font-semibold text-ink">
                  Preferred state
                </label>
                <select
                  id="counselling-state"
                  required
                  value={stateId}
                  onChange={(e) => setStateId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink focus:border-navy focus:outline-none md:min-h-0 md:text-sm"
                >
                  <option value="">Select a state</option>
                  {options.states.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="counselling-message" className="block text-xs font-semibold text-ink">
                  Message
                </label>
                <textarea
                  id="counselling-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share entrance exam scores, budget range, or colleges you are considering."
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-subtle focus:border-navy focus:outline-none md:text-sm"
                />
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-1 text-xs leading-relaxed text-ink-muted md:min-h-0 md:gap-2.5 md:py-0">
                <input
                  type="checkbox"
                  required
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-line accent-navy md:h-4 md:w-4"
                />
                <span>
                  I consent to an Arthaprakriya counsellor contacting me by phone or email regarding my college shortlist, in accordance with the{' '}
                  <Link to="/privacy" className="font-semibold text-ink underline hover:text-gold-hover">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-gold px-5 py-3 text-sm font-semibold text-navy transition-colors hover:bg-gold-hover disabled:opacity-60"
              >
                <Headphones className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Submitting...' : 'Request counselling'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
