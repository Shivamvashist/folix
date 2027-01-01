import { isPremiumTemplate, type PassId, type TemplateId } from '@folix/schema';

/**
 * The one switch for premium (`NEXT_PUBLIC_PREMIUM`, see docs/engineering/environment.md). While it is off
 * nothing is offered, named or noted down, and premium templates are coming soon. A pass that is running
 * goes on working, so nobody loses what they have.
 *
 * Read here and not through `env`, which would bring Zod into every screen (decision 185). `env.ts` still
 * checks the value when the app is built and when it starts.
 */
// eslint-disable-next-line no-restricted-syntax -- see above
export const IS_PREMIUM_ON = process.env.NEXT_PUBLIC_PREMIUM === 'on';

/** A premium template while nobody can get a pass: it can be looked at, not chosen. */
export const isComingSoon = (templateId: TemplateId, isPremium: boolean): boolean =>
  !IS_PREMIUM_ON && !isPremium && isPremiumTemplate(templateId);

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
