/** Light and dark theme: the storage key and the attribute. Applied before paint by before-paint.ts. */

export type ThemeName = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'folix-theme';
export const THEME_ATTRIBUTE = 'data-theme';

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

/** Light becomes dark, and dark light. */
export function toggleTheme(): void {
  applyTheme(getAppliedTheme() === 'dark' ? 'light' : 'dark');
}
