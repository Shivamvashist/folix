import { type PremiumFeature, type PremiumPlace, PREMIUM_REMIND_DAYS, type PremiumStep } from '@folix/schema';

/** What an account may do now, as the browser gets it. Worked out on the server, and checked there again. */
export type Access = {
  isPremium: boolean;
  /** When the pass ends, or ended. Null when there never was one. */
  endsAt: string | null;
};

export const FREE_ACCESS: Access = { isPremium: false, endsAt: null };

const DAY_MS = 24 * 60 * 60 * 1000;

export function toAccess(end: Date | null, now: Date): Access {
  return { isPremium: end !== null && end > now, endsAt: end?.toISOString() ?? null };
}

/** How many days a running pass has left, the last one included. Null while there is none. */
export function getDaysLeft({ isPremium, endsAt }: Access, now: number): number | null {
  if (!isPremium || !endsAt) return null;
  return Math.max(1, Math.ceil((Date.parse(endsAt) - now) / DAY_MS));
}

export const isEndingSoon = (daysLeft: number | null): boolean =>
  daysLeft !== null && daysLeft <= PREMIUM_REMIND_DAYS;

/** Somebody met something premium: what, where, and how far they went. */
export type PremiumMoment = {
  feature: PremiumFeature | null;
  place: PremiumPlace;
  step: PremiumStep;
  detail?: string;
};
