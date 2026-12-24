import type { GenericRow } from './database.types';
import { supabase } from './supabase';

export type AdminNotificationType = 'signup' | 'counselling_request';

export interface AdminNotificationItem {
  id: string;
  type: AdminNotificationType;
  personName: string;
  targetId: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

const MUTE_STORAGE_KEY = 'ap_admin_notifications_muted';

export function parseAdminNotificationRow(row: GenericRow): AdminNotificationItem | null {
  const idRaw = row.id;
  const id =
    typeof idRaw === 'string' && idRaw.trim()
      ? idRaw.trim()
      : typeof idRaw === 'number' && Number.isFinite(idRaw)
        ? String(idRaw)
        : '';
  if (!id) return null;

  const typeRaw = typeof row.type === 'string' ? row.type : '';
  const type: AdminNotificationType =
    typeRaw === 'counselling_request' ? 'counselling_request' : 'signup';

  const personName =
    typeof row.person_name === 'string' && row.person_name.trim()
      ? row.person_name.trim()
      : type === 'signup'
        ? 'New student'
        : 'Student';

  const targetId =
    typeof row.target_id === 'string'
      ? row.target_id.trim()
      : typeof row.target_id === 'number' && Number.isFinite(row.target_id)
        ? String(row.target_id)
        : '';

  const createdAt = typeof row.created_at === 'string' ? row.created_at : '';
  const readAt = typeof row.read_at === 'string' ? row.read_at : null;

  return {
    id,
    type,
    personName,
    targetId,
    isRead: row.is_read === true,
    readAt,
    createdAt,
  };
}

export function getNotificationTargetUrl(item: AdminNotificationItem): string {
  if (item.type === 'signup') {
    return item.targetId
      ? `/admin/users?highlight=${encodeURIComponent(item.targetId)}`
      : '/admin/users';
  }
  return item.targetId
    ? `/admin/requests?highlight=${encodeURIComponent(item.targetId)}`
    : '/admin/requests';
}

export function getNotificationTypeLabel(type: AdminNotificationType): string {
  return type === 'signup' ? 'New user signup' : 'Counselling request';
}

export function formatNotificationDateTime(raw: string): string {
  if (!raw) return 'Just now';
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return raw;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(parsed));
}

export function isMissingNotificationsTableError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('admin_notifications') &&
    (lower.includes('does not exist') ||
      lower.includes('schema cache') ||
      lower.includes('could not find'))
  );
}

export async function fetchAdminNotifications(limit = 50): Promise<{
  items: AdminNotificationItem[];
  error: string | null;
  tableMissing: boolean;
}> {
  if (!supabase) {
    return { items: [], error: 'Supabase is not configured.', tableMissing: false };
  }

  const { data, error } = await supabase
    .from('admin_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return {
      items: [],
      error: error.message,
      tableMissing: isMissingNotificationsTableError(error.message),
    };
  }

  const items = ((data ?? []) as GenericRow[])
    .map(parseAdminNotificationRow)
    .filter((item): item is AdminNotificationItem => item !== null);

  return { items, error: null, tableMissing: false };
}

export async function markAdminNotificationRead(id: string): Promise<string | null> {
  if (!supabase || !id) return null;
  const numericId = Number(id);
  const matchId: string | number = Number.isFinite(numericId) && /^\d+$/.test(id) ? numericId : id;
  const { error } = await supabase
    .from('admin_notifications')
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq('id', matchId);
  return error ? error.message : null;
}

export async function markAllAdminNotificationsRead(ids: string[]): Promise<string | null> {
  if (!supabase || ids.length === 0) return null;
  const matchIds = ids.map((id) =>
    /^\d+$/.test(id) ? Number(id) : id,
  );
  const { error } = await supabase
    .from('admin_notifications')
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .in('id', matchIds);
  return error ? error.message : null;
}

// --- Sound preferences & lightweight Web Audio chime (no external assets) ---

export function getSavedSoundMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSavedSoundMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

export function isAudioUnlocked(): boolean {
  return Boolean(sharedAudioCtx && sharedAudioCtx.state === 'running');
}

function playTwoNoteChime(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const notes = [
    { freq: 659.25, start: 0, dur: 0.14 }, // E5
    { freq: 880, start: 0.12, dur: 0.22 }, // A5
  ];

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note.freq, now + note.start);

    gain.gain.setValueAtTime(0.0001, now + note.start);
    gain.gain.exponentialRampToValueAtTime(0.14, now + note.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + note.start);
    osc.stop(now + note.start + note.dur + 0.02);
  }
}

export async function enableNotificationSound(): Promise<boolean> {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state === 'running') {
      playTwoNoteChime(ctx);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function playNotificationChime(): void {
  try {
    const ctx = sharedAudioCtx;
    if (!ctx || ctx.state !== 'running') return;
    playTwoNoteChime(ctx);
  } catch {
    // Ignore playback errors cleanly
  }
}
