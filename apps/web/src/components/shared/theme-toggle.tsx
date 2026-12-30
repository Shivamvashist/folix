'use client';

import { Moon, Sun } from 'lucide-react';

import { toggleTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

type ThemeToggleProps = {
  className?: string;
};

/**
 * Switches between light and dark. It holds no React state: the icons are shown and hidden
 * by CSS from the attribute on <html>, so the server and client always render the same markup.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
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
