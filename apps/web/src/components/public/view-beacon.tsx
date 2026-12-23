'use client';

import { useEffect } from 'react';

import { ROUTES } from '@/config/routes';

/**
 * Counts this visit, once per browser session per page. Sent as a beacon so it never delays
 * the page or blocks leaving it. The server ignores the owner's own visits and bots.
 */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `folix:viewed:${slug}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
    } catch {
      // Storage can be blocked (private modes). Count the visit anyway.
    }
    const body = JSON.stringify({ slug });
    const sent = navigator.sendBeacon?.(ROUTES.api.views, new Blob([body], { type: 'application/json' }));
    if (!sent) {
      void fetch(ROUTES.api.views, {
        method: 'POST',
        body,
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
      }).catch(() => undefined);
    }
  }, [slug]);
  return null;
}
