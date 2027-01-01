'use client';

import type { VisitArea } from '@folix/schema';
import { useEffect } from 'react';

import { ROUTES } from '@/config/routes';
import { getVisitSource } from '@/lib/visit-source';
import { takeNovelty } from '@/lib/visitor-novelty';

/** True the first time today, in this browser session. */
function isFirstToday(what: 'visit' | 'app'): boolean {
  const key = `folix:counted:${what}`;
  const today = new Date().toISOString().slice(0, 10);
  try {
    if (window.sessionStorage.getItem(key) === today) return false;
    window.sessionStorage.setItem(key, today);
    return true;
  } catch {
    // Storage is blocked. Better to miss this visitor than to count them on every page.
    return false;
  }
}

/**
 * Counts a visit to Folix itself: once a day per browser session, for the part of the site where it
 * began. Inside the app it also says that the account was used today. Shows nothing.
 */
export function VisitBeacon({ area }: { area: VisitArea }) {
  useEffect(() => {
    function count() {
      if (document.visibilityState !== 'visible') return;
      const isVisit = isFirstToday('visit');
      const isFirstInApp = area === 'app' && isFirstToday('app');
      if (!isVisit && !isFirstInApp) return;
      const source = getVisitSource(document.referrer, window.location.origin);
      fetch(ROUTES.api.visits, {
        method: 'POST',
        body: JSON.stringify({ area, source, isVisit, novelty: isVisit ? takeNovelty() : null }),
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
      }).catch(() => undefined);
    }
    count();
    // A tab can stay open for days.
    document.addEventListener('visibilitychange', count);
    return () => document.removeEventListener('visibilitychange', count);
  }, [area]);
  return null;
}
