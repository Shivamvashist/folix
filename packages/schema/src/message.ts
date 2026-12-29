import { z } from 'zod';

import { EMAIL_PATTERN, MESSAGE_ERRORS, MESSAGE_LIMITS } from './message-rules';
import { cleanText } from './text';

/** What the server accepts, for the action and the database write. */
export const messageInputSchema = z.strictObject({
  slug: z.string().max(100),
  name: z
    .string()
    .overwrite(cleanText)
    .trim()
    .min(1, MESSAGE_ERRORS.noName)
    .max(MESSAGE_LIMITS.nameMax, MESSAGE_ERRORS.longName),
  /** Optional, so a visitor can write without leaving an address. Then the owner cannot reply. */
  email: z
    .string()
    .overwrite(cleanText)
    .trim()
    // `abort`: the pattern below is slow on a very long text, so it never sees one.
    .max(MESSAGE_LIMITS.emailMax, { error: MESSAGE_ERRORS.longEmail, abort: true })
    .refine((value) => value === '' || EMAIL_PATTERN.test(value), MESSAGE_ERRORS.badEmail),
  body: z
    .string()
    .overwrite(cleanText)
    .trim()
    .min(MESSAGE_LIMITS.bodyMin, MESSAGE_ERRORS.shortBody)
    .max(MESSAGE_LIMITS.bodyMax, MESSAGE_ERRORS.longBody),
  website: z.string().max(200),
});
export type MessageInput = z.infer<typeof messageInputSchema>;
