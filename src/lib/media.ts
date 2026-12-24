import type { StorageBucket } from './database.types';
import { supabase } from './supabase';

/**
 * Validates that a dynamic URL uses a safe scheme (http/https or same-origin relative path).
 */
export function resolveSafeUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Resolves an image URL either from an explicit http(s)/relative URL or from
 * a Supabase Storage public bucket path.
 */
export function resolveBucketImageUrl(
  bucket: StorageBucket,
  rawValue: unknown,
): string | null {
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const direct = resolveSafeUrl(trimmed);
  if (direct && (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/'))) {
    return direct;
  }

  if (!supabase) return null;
  if (bucket !== 'college-private' && /^\/?college-private\//i.test(trimmed)) {
    return null;
  }
  const normalizedPath = trimmed.replace(/^\/+/, '').replace(new RegExp(`^${bucket}/`), '');
  if (!normalizedPath) return null;
  const { data } = supabase.storage.from(bucket).getPublicUrl(normalizedPath);
  return resolveSafeUrl(data?.publicUrl);
}

/**
 * Strips non-dialable characters from a phone number for safe `tel:` href attributes.
 */
export function sanitizeTelHref(phone: string): string | null {
  const cleaned = phone.trim().replace(/[^\d+]/g, '');
  const normalized = cleaned.startsWith('+')
    ? `+${cleaned.slice(1).replace(/\+/g, '')}`
    : cleaned.replace(/\+/g, '');
  return normalized.length >= 6 ? `tel:${normalized}` : null;
}

/**
 * Generates a short-lived signed URL for private Supabase Storage objects
 * (e.g. `college-private`). Requires an authenticated session permitted by RLS.
 */
export async function createSignedBucketUrl(
  bucket: StorageBucket,
  rawValue: unknown,
  expiresInSeconds = 3600,
): Promise<string | null> {
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  // Already a full http(s) URL (e.g. previously signed externally)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return resolveSafeUrl(trimmed);
  }

  if (!supabase) return null;
  const normalizedPath = trimmed
    .replace(/^\/+/, '')
    .replace(new RegExp(`^${bucket}/`), '');
  if (!normalizedPath) return null;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(normalizedPath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return null;
  }
  return resolveSafeUrl(data.signedUrl);
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

