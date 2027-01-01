import type { TemplateId } from './theme-options';

/**
 * What is free and what needs a pass. The one place that says so: the server checks against it and every
 * screen reads it. The thinking behind it: docs/planning/PREMIUM-PLAN.md. No Zod in this file.
 */

/** The things a pass opens. */
export const PREMIUM_FEATURES = ['templates', 'address', 'badge', 'portfolios', 'stats'] as const;
export type PremiumFeature = (typeof PREMIUM_FEATURES)[number];

/** Finished and released like the others, but only a pass can publish them. Anybody can try them on. */
export const PREMIUM_TEMPLATE_IDS: readonly TemplateId[] = ['nova', 'pond', 'alcove', 'cameo', 'weft'];

export const isPremiumTemplate = (id: TemplateId): boolean => PREMIUM_TEMPLATE_IDS.includes(id);

export type PremiumLimits = {
  /** The most an account can make. Those it has already always stay. */
  portfolios: number;
  /** How far back the figures about visits can be looked at, in days. */
  statsDays: number;
};

const LIMITS = {
  free: { portfolios: 2, statsDays: 30 },
  premium: { portfolios: 10, statsDays: 90 },
} as const satisfies Record<string, PremiumLimits>;

export const FREE_LIMITS: PremiumLimits = LIMITS.free;
export const PREMIUM_LIMITS: PremiumLimits = LIMITS.premium;

export const getLimits = (isPremium: boolean): PremiumLimits => (isPremium ? LIMITS.premium : LIMITS.free);

/** A pass is paid once and ends by itself. The length is in calendar months. */
export const PASS_IDS = ['month', 'quarter'] as const;
export type PassId = (typeof PASS_IDS)[number];
export const PASS_MONTHS: Readonly<Record<PassId, number>> = { month: 1, quarter: 3 };

/** Where a pass came from. */
export const PASS_SOURCES = ['gift', 'payment'] as const;
export type PassSource = (typeof PASS_SOURCES)[number];

/** How long an own address goes on working after the pass has ended. */
export const PREMIUM_GRACE_DAYS = 14;

/** Until when own addresses work, from the end of the pass. Null when there never was one. */
export const getAddressEnd = (premiumEnd: Date | null): Date | null =>
  premiumEnd && new Date(premiumEnd.getTime() + PREMIUM_GRACE_DAYS * 24 * 60 * 60 * 1000);

/** From how many days before the end the app mentions it. */
export const PREMIUM_REMIND_DAYS = 7;

/** Where in the app somebody met a premium feature. */
export const PREMIUM_PLACES = [
  'sidebar',
  'menu',
  'home',
  'new',
  'gallery',
  'template',
  'editor',
  'publish',
  'launch',
  'dashboard',
  'settings',
  'premium',
] as const;
export type PremiumPlace = (typeof PREMIUM_PLACES)[number];

/** How far somebody went: a window opened, on to the Premium page, or pressed to get a pass. */
export const PREMIUM_STEPS = ['seen', 'opened', 'wanted'] as const;
export type PremiumStep = (typeof PREMIUM_STEPS)[number];
