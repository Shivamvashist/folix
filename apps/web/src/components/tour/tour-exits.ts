import { ROUTES, WAITLIST_FORM_ROUTE } from '@/config/routes';
import type { TourEnding } from '@/content/tour';

/**
 * Where the logo and the one key action of the tour lead. Until Folix opens, both tours end at the
 * waitlist form (decision 298).
 */
export const TOUR_EXITS = {
  account: { home: ROUTES.home, cta: WAITLIST_FORM_ROUTE },
  waitlist: { home: ROUTES.waitlist, cta: WAITLIST_FORM_ROUTE },
} as const satisfies Record<TourEnding, { home: string; cta: string }>;
