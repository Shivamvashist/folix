import { z } from 'zod';

import { EMAIL_PATTERN, MESSAGE_ERRORS } from './message-rules';
import { cleanText } from './text';
import { WAITLIST_ERRORS, WAITLIST_LIMITS } from './waitlist-rules';

/** What the server accepts from the waitlist form. */
export const waitlistInputSchema = z.strictObject({
  name: z
    .string()
    .overwrite(cleanText)
    .trim()
    .min(1, MESSAGE_ERRORS.noName)
    .max(WAITLIST_LIMITS.nameMax, MESSAGE_ERRORS.longName),
  /** In small letters, so one address is on the list once. */
  email: z
    .string()
    .overwrite(cleanText)
    .trim()
    .toLowerCase()
    .min(1, { error: WAITLIST_ERRORS.noEmail, abort: true })
    // `abort`: the pattern is slow on a very long text, so it never sees one.
    .max(WAITLIST_LIMITS.emailMax, { error: MESSAGE_ERRORS.longEmail, abort: true })
    .regex(EMAIL_PATTERN, MESSAGE_ERRORS.badEmail),
  /** Null when the question was left alone. Never turned into a number: that would be an answer. */
  price: z.int().min(0).max(WAITLIST_LIMITS.priceMax).nullable(),
  feedback: z
    .string()
    .overwrite(cleanText)
    .trim()
    .max(WAITLIST_LIMITS.feedbackMax, WAITLIST_ERRORS.longFeedback),
  /** A field people never see. Bots that fill every field fill this one. */
  trap: z.string().max(200),
});
export type WaitlistInput = z.infer<typeof waitlistInputSchema>;
