import { useEffect, useState } from 'react';

import { ROUTES } from '@/config/routes';

/** How many people are on the list. Null until it is known, and when it cannot be found out. */
export function useWaitlistCount() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const leaving = new AbortController();
    fetch(ROUTES.api.waitlistCount, { signal: leaving.signal })
      .then((response) => response.json() as Promise<{ count?: unknown }>)
      .then((body) => {
        const found = body.count;
        // The stored number can be a minute old. It never takes back somebody who joined here.
        if (typeof found === 'number') setCount((known) => Math.max(known ?? 0, found));
      })
      // Not worth a word to somebody who came to join: the counter stays blank.
      .catch(() => undefined);
    return () => leaving.abort();
  }, []);

  return { count, addOne: () => setCount((known) => (known === null ? null : known + 1)) };
}
