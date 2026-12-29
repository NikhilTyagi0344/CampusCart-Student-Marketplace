/**
 * Converts a title into a URL-safe slug and appends a short random suffix
 * when needed to guarantee uniqueness across similar listings.
 */
export function createSlug(text, withRandomSuffix = false) {
  const base = String(text || 'item')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);

  if (!withRandomSuffix) {
    return base || 'item';
  }
  const suffix = Math.random().toString(36).substring(2, 7);
  return `${base || 'item'}-${suffix}`;
}

/**
 * Escapes user-provided strings before using them inside RegExp queries
 * to prevent ReDoS attacks and malformed regex errors.
 */
export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
