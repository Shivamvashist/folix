import { MESSAGE_ERRORS, MESSAGE_LIMITS } from './message-rules';

/**
 * What an entry on the waitlist may be. This file must not import Zod: the form on a public page uses
 * it (decision 185). `waitlistInputSchema` in `waitlist.ts` is what the server checks.
 */
export const WAITLIST_LIMITS = {
  nameMax: MESSAGE_LIMITS.nameMax,
  emailMax: MESSAGE_LIMITS.emailMax,
  feedbackMax: 1000,
  /** In Indian rupees, a month. The highest answer stands for this much or more. */
  priceMax: 1000,
} as const;

/**
 * A plain address and nothing around it. Stricter than for a message: we write to these ourselves, so
 * `1<somebody@example.com>` and `2<somebody@example.com>` must not be two people. It starts with a letter,
 * a digit or an underscore, because a spreadsheet runs what starts with a sign.
 */
export const WAITLIST_EMAIL_PATTERN =
  /^[a-z0-9_][a-z0-9_+~'-]*(?:\.[a-z0-9_+~'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;

/**
 * What no name has and a link does. Anyone can type anyone's address, and we greet people by name: without
 * this our own letter would carry a stranger's advertising.
 */
const LINK_PATTERN =
  /[/\\<>@=]|www\.|[a-z0-9-]{3,}\.(?:com|net|org|info|biz|io|co|xyz|top|ru|cn|link|site|online|shop|app|click)\b/i;

/** From, up to, and in steps of. Small amounts lie closer together: that is where answers differ. */
const PRICE_RANGES = [
  [0, 500, 25],
  [550, WAITLIST_LIMITS.priceMax, 50],
] as const;

/** Every price the slider can stop at, in rupees a month. */
export const WAITLIST_PRICES: readonly number[] = PRICE_RANGES.flatMap(([from, to, step]) =>
  Array.from({ length: (to - from) / step + 1 }, (_, index) => from + index * step),
);

export type WaitlistField = 'name' | 'email' | 'feedback';
export type WaitlistErrors = Partial<Record<WaitlistField, string>>;
export type WaitlistDraft = {
  name: string;
  email: string;
  /** Null means the question was not answered. Zero is an answer: nothing at all. */
  price: number | null;
  feedback: string;
};

export const WAITLIST_ERRORS = {
  noEmail: 'Add your email.',
  linkInName: 'Just your name, without links or signs.',
  longFeedback: `Keep it under ${WAITLIST_LIMITS.feedbackMax.toLocaleString('en')} characters.`,
} as const;

export const hasLink = (name: string) => LINK_PATTERN.test(name);

/** The same rules as `waitlistInputSchema`, so the form can answer at once. A test keeps them in step. */
export function findWaitlistErrors(draft: Omit<WaitlistDraft, 'price'>): WaitlistErrors {
  const [name, email, feedback] = [draft.name.trim(), draft.email.trim(), draft.feedback.trim()];
  const errors: WaitlistErrors = {};
  if (name === '') errors.name = MESSAGE_ERRORS.noName;
  else if (name.length > WAITLIST_LIMITS.nameMax) errors.name = MESSAGE_ERRORS.longName;
  else if (hasLink(name)) errors.name = WAITLIST_ERRORS.linkInName;
  if (email === '') errors.email = WAITLIST_ERRORS.noEmail;
  else if (email.length > WAITLIST_LIMITS.emailMax) errors.email = MESSAGE_ERRORS.longEmail;
  else if (!WAITLIST_EMAIL_PATTERN.test(email)) errors.email = MESSAGE_ERRORS.badEmail;
  if (feedback.length > WAITLIST_LIMITS.feedbackMax) errors.feedback = WAITLIST_ERRORS.longFeedback;
  return errors;
}
