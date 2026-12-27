import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Toast, type ToastItem, type ToastKind } from '../components/Toast';

interface ToastContextValue {
  success: (message: string, duration?: number) => string;
  error: (message: string, duration?: number) => string;
  warning: (message: string, duration?: number) => string;
  info: (message: string, duration?: number) => string;
  loading: (message: string) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const EXIT_ANIMATION_MS = 220;
const DEFAULT_DURATION_MS = 3500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastsRef = useRef<ToastItem[]>([]);
  const nextIdRef = useRef(0);
  const dismissTimersRef = useRef<Map<string, number>>(new Map());
  const exitTimersRef = useRef<Map<string, number>>(new Map());
  const audioContextRef = useRef<AudioContext | null>(null);

  const playNotificationSound = useCallback((kind: ToastKind) => {
    if (
      kind === 'loading' ||
      typeof window === 'undefined' ||
      typeof window.AudioContext === 'undefined'
    ) {
      return;
    }

    try {
      let audioContext = audioContextRef.current;
      if (!audioContext || audioContext.state === 'closed') {
        audioContext = new window.AudioContext();
        audioContextRef.current = audioContext;
      }

      const playTone = () => {
        if (audioContext.state !== 'running') return;

        const frequencies: Record<Exclude<ToastKind, 'loading'>, number> = {
          success: 740,
          error: 330,
          warning: 520,
          info: 620,
        };
        const now = audioContext.currentTime;
        const oscillator = audioContext.createOscillator();
        const volume = audioContext.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequencies[kind], now);
        volume.gain.setValueAtTime(0.0001, now);
        volume.gain.exponentialRampToValueAtTime(0.035, now + 0.015);
        volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        oscillator.connect(volume);
        volume.connect(audioContext.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.17);
      };

      if (audioContext.state === 'running') {
        playTone();
      } else {
        void audioContext.resume().then(playTone).catch(() => {
          // Browsers may block audio until the user interacts with the page.
        });
      }
    } catch {
      // Audio support is optional; the visual notification should still appear.
    }
  }, []);

  const dismiss = useCallback((id: string) => {
    const item = toastsRef.current.find((toast) => toast.id === id);
    if (!item || item.exiting) return;

    const next = toastsRef.current.map((toast) =>
      toast.id === id ? { ...toast, exiting: true } : toast,
    );
    toastsRef.current = next;
    setToasts(next);

    const dismissTimer = dismissTimersRef.current.get(id);
    if (dismissTimer !== undefined) {
      window.clearTimeout(dismissTimer);
      dismissTimersRef.current.delete(id);
    }

    const exitTimer = window.setTimeout(() => {
      const remaining = toastsRef.current.filter((toast) => toast.id !== id);
      toastsRef.current = remaining;
      setToasts(remaining);
      exitTimersRef.current.delete(id);
    }, EXIT_ANIMATION_MS);
    exitTimersRef.current.set(id, exitTimer);
  }, []);

  const addToast = useCallback(
    (kind: ToastKind, message: string, duration = DEFAULT_DURATION_MS) => {
      const existing = toastsRef.current.find(
        (toast) => toast.kind === kind && toast.message === message && !toast.exiting,
      );
      if (existing) return existing.id;

      playNotificationSound(kind);
      const id = `toast-${++nextIdRef.current}`;
      const item: ToastItem = { id, kind, message, exiting: false };
      const next = [...toastsRef.current, item];
      toastsRef.current = next;
      setToasts(next);

      if (duration > 0) {
        dismissTimersRef.current.set(id, window.setTimeout(() => dismiss(id), duration));
      }
      return id;
    },
    [dismiss, playNotificationSound],
  );

  const success = useCallback(
    (message: string, duration?: number) => addToast('success', message, duration),
    [addToast],
  );
  const error = useCallback(
    (message: string, duration?: number) => addToast('error', message, duration),
    [addToast],
  );
  const warning = useCallback(
    (message: string, duration?: number) => addToast('warning', message, duration),
    [addToast],
  );
  const info = useCallback(
    (message: string, duration?: number) => addToast('info', message, duration),
    [addToast],
  );
  const loading = useCallback(
    (message: string) => addToast('loading', message, 0),
    [addToast],
  );

  useEffect(
    () => () => {
      dismissTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      exitTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  const value = useMemo(
    () => ({ success, error, warning, info, loading, dismiss }),
    [success, error, warning, info, loading, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed right-3 top-3 z-[100] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
      >
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <Toast toast={toast} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}
