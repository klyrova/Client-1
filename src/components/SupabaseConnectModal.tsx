import { useState } from 'react';
import { Database, X, CheckCircle, AlertCircle } from 'lucide-react';
import { isSupabaseConfigured, setSupabaseCredentials, clearSupabaseCredentials } from '../lib/supabase';

export function SupabaseConnectModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !key.trim()) return;
    setSupabaseCredentials(url, key);
  };

  const handleClear = () => {
    clearSupabaseCredentials();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="ap-modal-enter w-full max-w-lg rounded-2xl bg-surface p-6 shadow-2xl border border-line">
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-gold">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Connect Supabase</h2>
              <p className="text-xs text-ink-muted">Configure your Supabase project credentials</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-subtle hover:bg-canvas hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="py-4">
          <div className={`mb-4 flex items-center gap-2 rounded-xl p-3 text-xs ${isSupabaseConfigured ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
            {isSupabaseConfigured ? (
              <>
                <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Supabase is currently connected and active.</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Supabase is not configured. Enter your Project URL and Anon/Publishable Key below.</span>
              </>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Supabase URL</label>
              <input
                type="text"
                placeholder="https://your-project.supabase.co"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Supabase Anon Key</label>
              <input
                type="password"
                placeholder="eyJhbGciOi..."
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-gold focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {isSupabaseConfigured ? (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Disconnect / Clear
                </button>
              ) : <div />}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-canvas"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!url.trim() || !key.trim()}
                  className="rounded-xl bg-navy px-4 py-2 text-xs font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
                >
                  Connect & Reload
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
