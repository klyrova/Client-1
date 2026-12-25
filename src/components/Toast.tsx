import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Info,
  LoaderCircle,
  X,
} from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
  exiting: boolean;
}

interface ToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

const toastStyles: Record<ToastKind, { icon: typeof CheckCircle; classes: string }> = {
  success: {
    icon: CheckCircle,
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-rose-200 bg-rose-50 text-rose-950',
  },
  warning: {
    icon: AlertTriangle,
    classes: 'border-amber-200 bg-amber-50 text-amber-950',
  },
  info: {
    icon: Info,
    classes: 'border-sky-200 bg-sky-50 text-sky-950',
  },
  loading: {
    icon: LoaderCircle,
    classes: 'border-line bg-surface text-ink',
  },
};

const iconStyles: Record<ToastKind, string> = {
  success: 'text-emerald-600',
  error: 'text-rose-600',
  warning: 'text-amber-600',
  info: 'text-sky-600',
  loading: 'animate-spin text-ink-muted',
};

export function Toast({ toast, onDismiss }: ToastProps) {
  const { icon: Icon, classes } = toastStyles[toast.kind];
  const isError = toast.kind === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`ap-toast-item flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 shadow-lg ${classes} ${
        toast.exiting ? 'ap-toast-exit' : 'ap-toast-enter'
      }`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconStyles[toast.kind]}`} aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm leading-5 font-medium">{toast.message}</p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-current/60 transition-colors hover:bg-black/5 hover:text-current"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
