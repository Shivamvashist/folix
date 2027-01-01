import type { AccentId } from '@folix/schema';

import { ACCENT_HEX, INK_HEX } from '@/lib/accent-hex';

/**
 * The picture in the browser's tab for a page at an address of its own: the first letter of the name, in the
 * colour of the page. At such an address our own icon would be somebody else's sign on their door.
 */
export function getInitialIcon(name: string, accent: AccentId): string {
  const letter = /[\p{L}\p{N}]/u.exec(name)?.[0].toLocaleUpperCase('en') ?? '•';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="${ACCENT_HEX[accent]}"/>` +
    `<text x="32" y="33" fill="${INK_HEX}" font-family="system-ui,sans-serif" font-size="38" font-weight="700" text-anchor="middle" dominant-baseline="central">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
