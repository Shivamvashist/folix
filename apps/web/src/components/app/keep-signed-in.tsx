'use client';

import { useEffect } from 'react';

/** A tab can stay open for weeks, so it asks again when someone returns to it. */
const ASK_AGAIN_AFTER_MS = 12 * 60 * 60 * 1000;

/**
 * Extends the session of someone who uses the app. A page cannot do it while it renders, because
 * it cannot set the cookie then, so the browser asks once the page is open. The server decides
 * whether it is time (session.ts). Shows nothing, and a failure only means trying again later.
 */
export function KeepSignedIn() {
  useEffect(() => {
    let askedAt = 0;
    function ask() {
      if (document.visibilityState !== 'visible' || Date.now() - askedAt < ASK_AGAIN_AFTER_MS) return;
      askedAt = Date.now();
      fetch('/api/auth/get-session', { cache: 'no-store' }).catch(() => {
        askedAt = 0;
      });
    }
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => document.removeEventListener('visibilitychange', ask);
  }, []);
  return null;
}
