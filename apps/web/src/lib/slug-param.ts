import { normalizeSlug, SLUG_PATTERN } from '@folix/schema';

/** The address in a URL, or null when it cannot be one. Only well-formed ones reach the database. */
export function toLookupSlug(raw: string): string | null {
  try {
    const slug = normalizeSlug(decodeURIComponent(raw));
    return SLUG_PATTERN.test(slug) ? slug : null;
  } catch {
    // A stray "%" that stands for nothing.
    return null;
  }
}
