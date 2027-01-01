import type { PassId } from '@folix/schema';

/**
 * How the passes are sold. There is no price yet: until there is one, the button notes the interest and
 * says so. Set both prices, and they show everywhere (docs/planning/PREMIUM-PLAN.md, section 8).
 */
export const PASSES: Readonly<Record<PassId, { name: string; line: string; price: string | null }>> = {
  month: { name: '1 month', line: 'For one application, done properly.', price: null },
  quarter: { name: '3 months', line: 'Room for a whole job search.', price: null },
};

/** The one that is chosen when the page opens. */
export const SUGGESTED_PASS: PassId = 'quarter';
