/** Light and dark theme: the storage key, the attribute, and the script that applies them before paint. */

export type ThemeName = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'folix-theme';
export const THEME_ATTRIBUTE = 'data-theme';

/**
 * Runs in <head> before the page paints, so there is no flash of the wrong theme.
 * Uses the saved choice, or the system setting when the visitor has not chosen.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)},t)}catch(e){}})()`;

/** The theme currently applied to the document. Browser only. */
export function getAppliedTheme(): ThemeName {
  return document.documentElement.getAttribute(THEME_ATTRIBUTE) === 'dark' ? 'dark' : 'light';
}

/** Applies a theme and remembers it. Storage can be unavailable (private mode): the theme still applies. */
export function applyTheme(theme: ThemeName): void {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Not remembered for the next visit, which is acceptable.
  }
}
