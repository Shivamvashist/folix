import { forgetSignedIn } from '@/lib/before-paint';

/** Every key Folix saves drafts under starts with this. The light or dark choice does not. */
const DRAFT_PREFIX = 'folix:';

/**
 * Removes what this browser kept about a person: unfinished forms, CV details, and that they were
 * signed in. For when someone signs out or deletes their account.
 */
export function forgetAccount(): void {
  forgetSignedIn();
  for (const getStorage of [() => window.localStorage, () => window.sessionStorage]) {
    try {
      const storage = getStorage();
      for (const key of Object.keys(storage)) {
        if (key.startsWith(DRAFT_PREFIX)) storage.removeItem(key);
      }
    } catch {
      // Storage can be blocked (private modes). Then there is nothing saved to remove.
    }
  }
}
