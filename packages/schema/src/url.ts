import { TEXT_LIMITS } from './content';

/**
 * Turns a typed address into a safe link: adds https:// when the scheme is missing, and
 * returns an empty string for anything that is not a plain web address.
 */
export function normalizeWebAddress(raw: string): string {
  const value = raw.trim();
  if (value === '') return '';
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value.replace(/^\/+/, '')}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (!url.hostname.includes('.')) return '';
    // Too long to keep whole, and a cut address leads nowhere.
    return url.toString().length <= TEXT_LIMITS.url ? url.toString() : '';
  } catch {
    return '';
  }
}

/** A typed address as a safe link, or an empty string when it is not one. Email links are allowed. */
export function toImportUrl(raw: string): string {
  const value = raw.trim();
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(value)) return value.length <= TEXT_LIMITS.url ? value : '';
  return normalizeWebAddress(value);
}
