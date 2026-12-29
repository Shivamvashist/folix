/**
 * Product limits. One definition, used by the database layer, server actions and UI copy.
 * Changing a number here is a product decision: record it in docs/decisions/DECISIONS.md.
 */

/** Plan: "Maximum 2 portfolios per user". */
export const MAX_PORTFOLIOS_PER_USER = 2;

/** Plan: a released slug redirects, and stays unclaimable, for 30 days. */
export const SLUG_HOLD_DAYS = 30;

/** Decision 62: an account can change its addresses 3 times in any 30 days. */
export const SLUG_CHANGES_PER_WINDOW = 3;
export const SLUG_CHANGE_WINDOW_DAYS = 30;

/** Addresses an account can give up in the same window by any means, deleting included. */
export const SLUG_RELEASES_PER_WINDOW = 10;

export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 30;
