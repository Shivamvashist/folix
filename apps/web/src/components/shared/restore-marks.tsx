'use client';

import { useLayoutEffect } from 'react';

import { BEFORE_PAINT_SCRIPT } from '@/lib/before-paint';
import { THEME_ATTRIBUTE } from '@/lib/theme';

/**
 * Development only. React Strict Mode resets attributes on <html> that it does not manage, which
 * drops what the script in <head> has set. This runs the same script again.
 */
export function RestoreMarks() {
  useLayoutEffect(() => {
    if (document.documentElement.hasAttribute(THEME_ATTRIBUTE)) return;
    const script = document.createElement('script');
    script.textContent = BEFORE_PAINT_SCRIPT;
    document.head.append(script);
    script.remove();
  }, []);
  return null;
}
