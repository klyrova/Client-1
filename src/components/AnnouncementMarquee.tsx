import { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import type { GenericRow } from '../lib/database.types';
import type { AnnouncementItem } from '../lib/homeData';
import { resolveSafeUrl } from '../lib/media';
import { supabase } from '../lib/supabase';

function parseActiveAnnouncements(rows: GenericRow[]): AnnouncementItem[] {
  const now = Date.now();
  return rows
    .filter((row) => {
      if (row.is_active === false || row.active === false) return false;
      const start = row.starts_at ?? row.start_date;
      const end = row.ends_at ?? row.end_date;
      if (typeof start === 'string') {
        const t = Date.parse(start);
        if (Number.isFinite(t) && t > now) return false;
      }
      if (typeof end === 'string') {
        const t = Date.parse(end);
        if (Number.isFinite(t) && t < now) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const orderA = Number(a.sort_order ?? a.display_order ?? Number.MAX_SAFE_INTEGER);
      const orderB = Number(b.sort_order ?? b.display_order ?? Number.MAX_SAFE_INTEGER);
      return orderA - orderB;
    })
    .map((row, idx) => {
      const rawText = row.message ?? row.title ?? row.content ?? row.text ?? row.body;
      const text = typeof rawText === 'string' ? rawText.trim() : '';
      if (!text) return null;
      return {
        id:
          typeof row.id === 'string' && row.id
            ? row.id
            : typeof row.id === 'number' && Number.isFinite(row.id)
              ? String(row.id)
              : `ann-${idx}`,
        text,
        href: resolveSafeUrl(row.link ?? row.link_url ?? row.url ?? row.href),
      };
    })
    .filter((item): item is AnnouncementItem => item !== null);
}

export function AnnouncementMarquee() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(supabase));
  const [isTouchPaused, setIsTouchPaused] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const { data, error } = await supabase!.from('announcements').select('*');
        if (cancelled) return;
        if (!error && data) {
          setItems(parseActiveAnnouncements(data as GenericRow[]));
        }
      } catch {
        // Leave empty state on network or access failure
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const repeatedItems =
    items.length === 0
      ? []
      : Array.from(
          { length: Math.max(1, Math.ceil(6 / items.length)) },
          (_, copyIdx) => items.map((item) => ({ item, copyIdx })),
        ).flat();

  const renderItem = (
    item: AnnouncementItem,
    keyPrefix: string,
    isDuplicate: boolean,
  ) => {
    const content = (
      <span className="inline-flex items-center gap-2 whitespace-nowrap text-xs font-medium text-white">
        <Megaphone className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
        <span>{item.text}</span>
      </span>
    );

    if (item.href) {
      const isExternal = item.href.startsWith('http://') || item.href.startsWith('https://');
      return (
        <a
          key={`${keyPrefix}-${item.id}`}
          href={item.href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          tabIndex={isDuplicate ? -1 : undefined}
          className="shrink-0 px-8 transition-colors hover:text-gold hover:underline"
        >
          {content}
        </a>
      );
    }

    return (
      <span key={`${keyPrefix}-${item.id}`} className="shrink-0 px-8">
        {content}
      </span>
    );
  };

  return (
    <div
      role="region"
      aria-label="Announcements"
      data-paused={isTouchPaused ? 'true' : undefined}
      onTouchStart={() => setIsTouchPaused(true)}
      onTouchEnd={() => setIsTouchPaused(false)}
      onTouchCancel={() => setIsTouchPaused(false)}
      onPointerDown={() => setIsTouchPaused(true)}
      onPointerUp={() => setIsTouchPaused(false)}
      onPointerCancel={() => setIsTouchPaused(false)}
      onPointerLeave={() => setIsTouchPaused(false)}
      className="ap-marquee-group overflow-hidden border-b border-[var(--color-muted)] bg-[var(--color-surface)]"
    >
      {isLoading ? (
        <div className="mx-auto flex h-9 w-full max-w-6xl items-center justify-center px-4 sm:px-6">
          <div className="ap-skeleton h-2.5 w-64 rounded bg-white/15" />
        </div>
      ) : items.length === 0 ? (
        <div className="mx-auto flex h-9 w-full max-w-6xl items-center justify-center px-4 text-xs text-white/70 sm:px-6">
          <span>No announcements at the moment.</span>
        </div>
      ) : (
        <div className="flex h-9 w-full items-center overflow-hidden">
          <div className="ap-marquee-track items-center">
            <div className="flex shrink-0 flex-nowrap items-center">
              {repeatedItems.map(({ item, copyIdx }) =>
                renderItem(item, `a-${copyIdx}`, copyIdx > 0),
              )}
            </div>
            <div
              className="flex shrink-0 flex-nowrap items-center"
              aria-hidden="true"
            >
              {repeatedItems.map(({ item, copyIdx }) =>
                renderItem(item, `b-${copyIdx}`, true),
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
