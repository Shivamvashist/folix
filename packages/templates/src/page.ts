/** What templates share about the page they are on: its address, its keys and the bars over it. */

/** Space above whatever a link leads to, below any bars of the app's own. */
export const SCROLL_TOP = 'scroll-mt-[calc(var(--page-top,0px)+2rem)]';

/** What the address points at after `#`, or null. A broken address is no reason to crash. */
export function readHash(): string | null {
  try {
    return decodeURIComponent(window.location.hash.slice(1)) || null;
  } catch {
    return null;
  }
}

/** Where keys and pointers belong to somebody writing: fields, editable text and whole forms. */
export const WRITING =
  'form, input, textarea, select, [contenteditable="true"], [contenteditable="plaintext-only"]';

/**
 * Whether a key pressed anywhere in the window may move this template. Not while somebody
 * writes, not with a modifier, and never from a small preview, which is `inert`.
 */
export function isPageKey(event: KeyboardEvent, root: HTMLElement | null): boolean {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return false;
  if (!root || root.closest('[inert]')) return false;
  return !(event.target instanceof Element && event.target.closest(WRITING));
}
