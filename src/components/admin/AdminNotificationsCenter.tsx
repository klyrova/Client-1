import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Headphones,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  enableNotificationSound,
  fetchAdminNotifications,
  formatNotificationDateTime,
  getNotificationTargetUrl,
  getNotificationTypeLabel,
  getSavedSoundMuted,
  isAudioUnlocked,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
  parseAdminNotificationRow,
  playNotificationChime,
  setSavedSoundMuted,
  type AdminNotificationItem,
} from '../../lib/adminNotifications';
import {
  disableAdminPushNotifications,
  enableAdminPushNotifications,
  hasAdminPushSubscription,
  hasVapidPublicKey,
  isAdminPushSupported,
} from '../../lib/adminPushNotifications';
import type { GenericRow } from '../../lib/database.types';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

export function AdminNotificationsCenter() {
  const { user, isAdmin } = useAuth();
  const toastApi = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tableMissing, setTableMissing] = useState(false);
  const [toast, setToast] = useState<AdminNotificationItem | null>(null);

  const [muted, setMuted] = useState<boolean>(() => getSavedSoundMuted());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isAudioUnlocked());
  const [pushStatus, setPushStatus] = useState<
    'checking' | 'enabled' | 'disabled' | 'unsupported'
  >('checking');
  const [pushBusy, setPushBusy] = useState(false);
  const [pushStatusMessage, setPushStatusMessage] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const mutedRef = useRef(muted);
  const soundEnabledRef = useRef(soundEnabled);
  const toastTimerRef = useRef<number | null>(null);
  const hasSubscribedRef = useRef(false);

  mutedRef.current = muted;
  soundEnabledRef.current = soundEnabled;

  const unreadIds = useMemo(
    () => items.filter((item) => !item.isRead).map((item) => item.id),
    [items],
  );
  const unreadCount = unreadIds.length;

  const showToast = useCallback((item: AdminNotificationItem) => {
    setToast(item);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === item.id ? null : prev));
      toastTimerRef.current = null;
    }, 8000);
  }, []);

  const loadNotifications = useCallback(async (seedOnly: boolean) => {
    if (!isAdmin || !user) return;
    if (seedOnly) setLoading(true);
    const res = await fetchAdminNotifications(50);
    if (seedOnly) setLoading(false);

    if (res.tableMissing) {
      setTableMissing(true);
      setError(null);
      return;
    }

    setTableMissing(false);
    setError(res.error);
    if (!res.error) {
      for (const item of res.items) {
        seenIdsRef.current.add(item.id);
      }
      setItems(res.items);
    }
  }, [isAdmin, user]);

  // Initial fetch (never plays sound for existing rows) + Realtime subscription
  useEffect(() => {
    if (!isAdmin || !user || !supabase) return;

    let active = true;
    seenIdsRef.current = new Set();
    hasSubscribedRef.current = false;

    void loadNotifications(true);

    const channel = supabase
      .channel(`admin-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'admin_notifications',
        },
        (payload) => {
          if (!active) return;
          const next = parseAdminNotificationRow((payload.new ?? {}) as GenericRow);
          if (!next) return;
          if (seenIdsRef.current.has(next.id)) return;

          seenIdsRef.current.add(next.id);
          setTableMissing(false);
          setError(null);
          setItems((prev) => {
            if (prev.some((existing) => existing.id === next.id)) return prev;
            return [next, ...prev].slice(0, 50);
          });

          showToast(next);
          if (
            document.visibilityState === 'visible' &&
            soundEnabledRef.current &&
            !mutedRef.current
          ) {
            playNotificationChime();
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'admin_notifications',
        },
        (payload) => {
          if (!active) return;
          const updated = parseAdminNotificationRow((payload.new ?? {}) as GenericRow);
          if (!updated) return;
          setItems((prev) =>
            prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)),
          );
        },
      )
      .subscribe((status) => {
        if (!active) return;
        if (status === 'SUBSCRIBED') {
          if (hasSubscribedRef.current) {
            // Re-sync silently after reconnect without playing sound for old rows
            void loadNotifications(false);
          } else {
            hasSubscribedRef.current = true;
          }
        }
      });

    return () => {
      active = false;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      void supabase!.removeChannel(channel);
    };
  }, [isAdmin, user, loadNotifications, showToast]);

  useEffect(() => {
    let active = true;

    if (!isAdmin || !user) {
      setPushStatus('disabled');
      setPushStatusMessage('');
      return () => {
        active = false;
      };
    }

    if (!isAdminPushSupported()) {
      setPushStatus('unsupported');
      setPushStatusMessage('Push notifications require HTTPS and a supported browser.');
      return () => {
        active = false;
      };
    }

    if (!hasVapidPublicKey()) {
      setPushStatus('disabled');
      setPushStatusMessage('Set VITE_VAPID_PUBLIC_KEY and rebuild the app to enable push.');
      return () => {
        active = false;
      };
    }

    setPushStatus('checking');
    setPushStatusMessage('');
    void hasAdminPushSubscription(user.id)
      .then((enabled) => {
        if (active) setPushStatus(enabled ? 'enabled' : 'disabled');
      })
      .catch((pushError: unknown) => {
        if (!active) return;
        setPushStatus('disabled');
        setPushStatusMessage(
          pushError instanceof Error
            ? pushError.message
            : 'Could not check the browser push subscription.',
        );
      });

    return () => {
      active = false;
    };
  }, [isAdmin, user?.id]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleEnableSound = async () => {
    const ok = await enableNotificationSound();
    if (ok) {
      setSoundEnabled(true);
      setMuted(false);
      setSavedSoundMuted(false);
    }
  };

  const handleToggleMute = async () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setSavedSoundMuted(nextMuted);
    if (!nextMuted && !soundEnabled) {
      const ok = await enableNotificationSound();
      if (ok) setSoundEnabled(true);
    }
  };

  const handleTogglePush = async () => {
    if (!user || pushBusy) return;
    setPushBusy(true);
    setPushStatusMessage('');

    try {
      if (pushStatus === 'enabled') {
        await disableAdminPushNotifications(user.id);
        setPushStatus('disabled');
        toastApi.info('Browser notifications disabled on this device.');
      } else {
        await enableAdminPushNotifications(user.id);
        setPushStatus('enabled');
        toastApi.success('Browser notifications enabled on this device.');
      }
    } catch (pushError) {
      const message =
        pushError instanceof Error
          ? pushError.message
          : 'Could not update browser notification settings.';
      setPushStatusMessage(message);
      toastApi.error(message);
    } finally {
      setPushBusy(false);
    }
  };

  const handleNotificationClick = async (item: AdminNotificationItem) => {
    setOpen(false);
    setToast((prev) => (prev?.id === item.id ? null : prev));

    if (!item.isRead) {
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, isRead: true, readAt: nowIso } : row,
        ),
      );
      await markAdminNotificationRead(item.id);
    }

    navigate(getNotificationTargetUrl(item));
  };

  const handleMarkAllRead = async () => {
    if (unreadIds.length === 0) return;
    const idsToMark = [...unreadIds];
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((row) => (row.isRead ? row : { ...row, isRead: true, readAt: nowIso })),
    );
    await markAllAdminNotificationsRead(idsToMark);
  };

  if (!isAdmin || !user) return null;

  return (
    <>
      <div ref={containerRef} className="relative flex shrink-0 items-center gap-2">
        {!soundEnabled ? (
          <button
            type="button"
            onClick={() => void handleEnableSound()}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 md:min-h-[36px] md:border-[var(--color-gold-border)] md:bg-[var(--color-gold-soft)] md:px-3 md:text-[var(--color-ink)] md:hover:bg-[var(--color-gold]/25)"
          >
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Enable sound</span>
          </button>
        ) : (
          <button
            type="button"
            aria-label={muted ? 'Unmute notification sound' : 'Mute notification sound'}
            aria-pressed={muted}
            onClick={() => void handleToggleMute()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/20 text-xs font-medium text-white/90 transition-colors hover:bg-white/10 md:min-h-[36px] md:min-w-0 md:border-line md:px-2.5 md:text-ink-muted md:hover:bg-canvas md:hover:text-ink"
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">Sound on</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => {
            setOpen((prev) => {
              const next = !prev;
              if (next) void loadNotifications(false);
              return next;
            });
          }}
          className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 md:min-h-[36px] md:min-w-[36px] md:border md:border-line md:text-ink md:hover:bg-canvas"
        >
          <Bell className="h-5 w-5 md:h-4 md:w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--color-gold)] px-1 text-[10px] leading-[18px] font-bold text-[var(--color-bg)] tabular-nums md:-right-1.5 md:-top-1.5">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div
            role="region"
            aria-label="Admin notifications"
            className="ap-dropdown-enter fixed left-3 right-3 top-[3.75rem] z-50 flex max-h-[min(75dvh,28rem)] flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-lg md:absolute md:left-auto md:right-0 md:top-full md:mt-2 md:w-96"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-bold text-ink">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full border border-[var(--color-gold-border)] bg-[var(--color-gold-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-ink)] tabular-nums">
                    {unreadCount} new
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-md px-2 text-xs font-semibold text-navy hover:bg-canvas md:min-h-[36px]"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line-subtle bg-canvas/45 px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">Browser notifications</p>
                <p role="status" aria-live="polite" className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                  {pushStatus === 'checking'
                    ? 'Checking this device...'
                    : pushStatus === 'enabled'
                      ? 'Enabled on this device'
                      : pushStatus === 'unsupported'
                        ? 'Not supported by this browser'
                        : 'Receive alerts when the admin page is closed'}
                </p>
                {pushStatusMessage && (
                  <p className="mt-1 break-words text-[11px] leading-4 text-rose-700">
                    {pushStatusMessage}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label={
                  pushStatus === 'enabled'
                    ? 'Disable browser push notifications'
                    : 'Enable browser push notifications'
                }
                aria-pressed={pushStatus === 'enabled'}
                disabled={
                  pushBusy ||
                  pushStatus === 'checking' ||
                  pushStatus === 'unsupported' ||
                  (!hasVapidPublicKey() && pushStatus !== 'enabled')
                }
                onClick={() => void handleTogglePush()}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pushBusy
                  ? 'Saving...'
                  : pushStatus === 'enabled'
                    ? 'Disable'
                    : pushStatus === 'unsupported'
                      ? 'Unavailable'
                      : 'Enable'}
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {tableMissing ? (
                <div className="px-4 py-8 text-center text-xs leading-relaxed text-ink-muted">
                  <p className="font-semibold text-ink">
                    Notifications table not set up yet
                  </p>
                  <p className="mt-1.5">
                    Run <code className="font-mono text-[11px]">supabase/admin_notifications.sql</code> in your Supabase SQL Editor to enable real-time alerts.
                  </p>
                </div>
              ) : error ? (
                <div className="px-4 py-6 text-center text-xs text-rose-700">
                  {error}
                </div>
              ) : loading && items.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-ink-muted">
                  Loading notifications...
                </div>
              ) : items.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-ink-muted">
                  No notifications yet. New signups and counselling requests will appear here live.
                </div>
              ) : (
                <ul className="divide-y divide-line-subtle">
                  {items.map((item) => {
                    const isSignup = item.type === 'signup';
                    const Icon = isSignup ? UserPlus : Headphones;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => void handleNotificationClick(item)}
                          className={`flex min-h-[56px] w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas ${
                            item.isRead ? 'bg-surface' : 'bg-gold-soft/45'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              isSignup
                                ? 'bg-navy text-gold'
                                : 'bg-gold-soft text-gold-hover'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
                                {getNotificationTypeLabel(item.type)}
                              </span>
                              {!item.isRead && (
                                <span
                                  aria-label="Unread"
                                  className="h-2 w-2 shrink-0 rounded-full bg-gold-hover"
                                />
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-sm font-semibold text-ink">
                              {item.personName}
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                              {formatNotificationDateTime(item.createdAt)}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live toast popup for newly arrived notifications */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-3 left-3 right-3 z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-gold-border bg-surface text-ink shadow-lg md:bottom-5 md:left-auto md:right-5 md:w-96"
        >
          <div className="flex items-start gap-3 p-4">
            <button
              type="button"
              onClick={() => void handleNotificationClick(toast)}
              className="flex min-h-[44px] min-w-0 flex-1 items-start gap-3 text-left"
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  toast.type === 'signup'
                    ? 'bg-navy text-gold'
                    : 'bg-gold-soft text-gold-hover'
                }`}
              >
                {toast.type === 'signup' ? (
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Headphones className="h-4 w-4" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold tracking-wide text-gold-hover uppercase">
                  {getNotificationTypeLabel(toast.type)}
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-ink">
                  {toast.personName}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                  {formatNotificationDateTime(toast.createdAt)}
                </p>
              </div>
            </button>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-ink-subtle hover:bg-canvas hover:text-ink md:min-h-[36px] md:min-w-[36px]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
