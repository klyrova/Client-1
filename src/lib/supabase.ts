import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

function getStoredConfig() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

  if (envUrl && envKey) {
    return { url: envUrl, key: envKey };
  }

  try {
    const localUrl = localStorage.getItem('AP_SUPABASE_URL')?.trim() ?? '';
    const localKey = localStorage.getItem('AP_SUPABASE_ANON_KEY')?.trim() ?? '';
    if (localUrl && localKey) {
      return { url: localUrl, key: localKey };
    }
  } catch {
    // ignore
  }

  return { url: envUrl, key: envKey };
}

const config = getStoredConfig();

/**
 * Only the public anon/publishable key is permitted in the browser.
 * Never place a service-role or secret key in client code or VITE_* variables.
 */
export const isSupabaseConfigured = Boolean(config.url && config.key);

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(config.url, config.key, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function setSupabaseCredentials(url: string, key: string) {
  localStorage.setItem('AP_SUPABASE_URL', url.trim());
  localStorage.setItem('AP_SUPABASE_ANON_KEY', key.trim());
  window.location.reload();
}

export function clearSupabaseCredentials() {
  localStorage.removeItem('AP_SUPABASE_URL');
  localStorage.removeItem('AP_SUPABASE_ANON_KEY');
  window.location.reload();
}
