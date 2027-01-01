import { ROUTES, WAITLIST_FORM_ROUTE } from '@/config/routes';
import type { TourEnding } from '@/content/tour';

/** Where the logo and the one key action of the tour lead. */
export const TOUR_EXITS = {
  account: { home: ROUTES.home, cta: ROUTES.login },
  waitlist: { home: ROUTES.waitlist, cta: WAITLIST_FORM_ROUTE },
} as const satisfies Record<TourEnding, { home: string; cta: string }>;
