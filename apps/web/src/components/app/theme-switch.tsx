'use client';

import { Moon, Sun } from 'lucide-react';

import { toggleTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

const HALF =
  'z-10 flex flex-1 items-center justify-center gap-2 text-xs font-medium transition-colors duration-200 [&_svg]:size-4';

/**
 * Light or dark, with both names in view: for places with room for more than an icon. Folded with
 * the sidebar it shows only the theme that is on. Like `ThemeToggle`, it holds no state.
 */
export function ThemeSwitch({ isFoldable = false, className }: { isFoldable?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark theme"
      className={cn(
        'relative flex h-11 w-full rounded-xl bg-foreground/7 p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        isFoldable && 'rail:mx-auto rail:w-11',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-card shadow-soft transition-transform duration-300 ease-out-expo dark:translate-x-full dark:bg-foreground/14',
          isFoldable && 'rail:w-[calc(100%-0.5rem)] rail:dark:translate-x-0',
        )}
      />
      <span className={cn(HALF, 'dark:text-muted-foreground', isFoldable && 'rail:dark:hidden')}>
        <Sun aria-hidden="true" />
        <span className={isFoldable ? 'rail:hidden' : undefined}>Light</span>
      </span>
      <span
        className={cn(
          HALF,
          'text-muted-foreground dark:text-foreground',
          isFoldable && 'rail:hidden rail:dark:flex',
        )}
      >
        <Moon aria-hidden="true" />
        <span className={isFoldable ? 'rail:hidden' : undefined}>Dark</span>
      </span>
    </button>
  );
}
