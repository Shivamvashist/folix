import { z } from 'zod';

/**
 * A message a visitor sends to a portfolio's owner from the public page. One schema for the
 * form, the server action and the database write. The limits here are product decisions
 * (docs/decisions/DECISIONS.md).
 */
export const MESSAGE_LIMITS = {
  nameMax: 80,
  emailMax: 254,
  bodyMin: 10,
  bodyMax: 2000,
  /** Messages one visitor (by hashed address) can send in an hour, to any page. */
  perSenderPerHour: 3,
  /** Messages one page can receive in a day. Past it the form says to try tomorrow. */
  perPagePerDay: 40,
} as const;

export const MESSAGE_STATUSES = ['unread', 'read', 'archived'] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const messageInputSchema = z.strictObject({
  slug: z.string().max(100),
  name: z.string().trim().min(1, 'Add your name.').max(MESSAGE_LIMITS.nameMax, 'That name is too long.'),
  /** Optional, so a visitor can write without leaving an address. Then the owner cannot reply. */
  email: z
    .string()
    .trim()
    .max(MESSAGE_LIMITS.emailMax, 'That email is too long.')
    .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'That email does not look right.'),
  body: z
    .string()
    .trim()
    .min(MESSAGE_LIMITS.bodyMin, `Write at least ${MESSAGE_LIMITS.bodyMin} characters.`)
    .max(MESSAGE_LIMITS.bodyMax, `Keep it under ${MESSAGE_LIMITS.bodyMax.toLocaleString('en')} characters.`),
  /** A field people never see. Bots that fill every field fill this one. */
  website: z.string().max(200),
});
export type MessageInput = z.infer<typeof messageInputSchema>;
