const COMPARE_STORAGE_KEY = 'ap_compare_slugs_v1';
export const MAX_COMPARE_COLLEGES = 3;

export function getCompareSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .slice(0, MAX_COMPARE_COLLEGES);
  } catch {
    return [];
  }
}

export function saveCompareSlugs(slugs: string[]): string[] {
  const unique = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean))).slice(
    0,
    MAX_COMPARE_COLLEGES,
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(unique));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  return unique;
}

export function addCompareSlug(slug: string): {
  slugs: string[];
  limitReached: boolean;
} {
  const current = getCompareSlugs();
  const normalized = slug.trim();
  if (!normalized || current.includes(normalized)) {
    return { slugs: current, limitReached: false };
  }
  if (current.length >= MAX_COMPARE_COLLEGES) {
    return { slugs: current, limitReached: true };
  }
  return { slugs: saveCompareSlugs([...current, normalized]), limitReached: false };
}

export function removeCompareSlug(slug: string): string[] {
  const next = getCompareSlugs().filter((item) => item !== slug);
  return saveCompareSlugs(next);
}
