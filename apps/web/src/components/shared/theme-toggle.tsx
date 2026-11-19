'use client';

import { Moon, Sun } from 'lucide-react';
import { useLayoutEffect } from 'react';

import { applyTheme, getAppliedTheme, THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '@/lib/theme';
import { cn } from '@/lib/utils';

type ThemeToggleProps = {
  className?: string;
};

/**
 * Switches between light and dark. It holds no React state: the icons are shown and hidden
 * by CSS from the attribute on <html>, so the server and client always render the same markup.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  // In development, React Strict Mode resets attributes on <html> that it does not manage,
  // which drops the theme set by the inline script. Re-apply it. A no-op in production.
  useLayoutEffect(() => {
    if (document.documentElement.hasAttribute(THEME_ATTRIBUTE)) return;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      // Storage unavailable: fall through to the system setting.
    }
    const isDark =
      saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute(THEME_ATTRIBUTE, isDark ? 'dark' : 'light');
  }, []);

  function handleToggle() {
    applyTheme(getAppliedTheme() === 'dark' ? 'light' : 'dark');
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Switch between light and dark theme"
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      <Sun aria-hidden="true" className="size-[1.125rem] dark:hidden" />
      <Moon aria-hidden="true" className="hidden size-[1.125rem] dark:block" />
    </button>
  );
}
