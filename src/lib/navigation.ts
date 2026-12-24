/**
 * Ensures post-login redirects remain strictly same-origin relative paths.
 */
export function getSafeRedirectPath(target: unknown, fallback: string): string {
  if (typeof target !== 'string') {
    return fallback;
  }
  const trimmed = target.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}
