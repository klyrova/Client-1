import { useCallback, useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

const INTRO_STORAGE_KEY = 'ap_intro_seen_v1';

function shouldShowIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

export function IntroCurtain() {
  const [visible, setVisible] = useState<boolean>(() => shouldShowIntro());

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) return;

    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        dismiss();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(dismiss, 1320);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Welcome intro"
      onClick={dismiss}
      className="ap-intro-curtain fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-navy px-6 text-white"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <BrandMark className="h-12 w-12 rounded-xl" />
        <p className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Arthaprakriya Advisors LLP
        </p>
        <p className="max-w-md text-sm text-white/75">
          Clear guidance for choosing the right college and course.
        </p>
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          dismiss();
        }}
        className="absolute bottom-8 rounded-lg border border-white/25 px-4 py-1.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/10"
      >
        Skip intro
      </button>
    </div>
  );
}
