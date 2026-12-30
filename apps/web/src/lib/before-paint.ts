/**
 * What this browser remembers that changes how a page looks: the theme, the folded sidebar and
 * whether somebody is signed in here. All three are attributes on <html>, set by one small script
 * before the page paints, so nothing flashes and the pages themselves stay the same for everyone.
 */

import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '@/lib/theme';

const SIDEBAR_STORAGE_KEY = 'folix-sidebar';
const SIDEBAR_ATTRIBUTE = 'data-sidebar';
const SIDEBAR_FOLDED = 'rail';

const SIGNED_IN_STORAGE_KEY = 'folix-signed-in';
const SIGNED_IN_ATTRIBUTE = 'data-signed-in';

/** Runs in <head>. The theme falls back to the system setting when the visitor has not chosen. */
export const BEFORE_PAINT_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage,t=s.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)},t);if(s.getItem(${JSON.stringify(SIDEBAR_STORAGE_KEY)})===${JSON.stringify(SIDEBAR_FOLDED)})d.setAttribute(${JSON.stringify(SIDEBAR_ATTRIBUTE)},${JSON.stringify(SIDEBAR_FOLDED)});if(s.getItem(${JSON.stringify(SIGNED_IN_STORAGE_KEY)}))d.setAttribute(${JSON.stringify(SIGNED_IN_ATTRIBUTE)},"")}catch(e){}})()`;

/** Sets or removes a remembered value. Storage can be blocked: then it lasts until the page is left. */
function remember(key: string, attribute: string, value: string | null) {
  const root = document.documentElement;
  if (value === null) root.removeAttribute(attribute);
  else root.setAttribute(attribute, value);
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value || '1');
  } catch {
    // Not remembered for the next visit, which is acceptable.
  }
}

/** Folds the sidebar to its icons, or opens it again. Returns whether it is folded now. */
export function toggleSidebar(): boolean {
  const isFolded = document.documentElement.getAttribute(SIDEBAR_ATTRIBUTE) === SIDEBAR_FOLDED;
  remember(SIDEBAR_STORAGE_KEY, SIDEBAR_ATTRIBUTE, isFolded ? null : SIDEBAR_FOLDED);
  return !isFolded;
}

/**
 * Only decides which button the public pages show ("Start free" or "Continue to dashboard"). It
 * proves nothing: every page under /app asks the server who is there.
 */
export function rememberSignedIn() {
  remember(SIGNED_IN_STORAGE_KEY, SIGNED_IN_ATTRIBUTE, '');
}

export function forgetSignedIn() {
  remember(SIGNED_IN_STORAGE_KEY, SIGNED_IN_ATTRIBUTE, null);
}
