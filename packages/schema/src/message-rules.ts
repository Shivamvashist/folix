/**
 * What a message to a portfolio's owner may be. The limits are product decisions
 * (docs/decisions/DECISIONS.md). This file must not import Zod: the form on every public page
 * uses it, and Zod is 111 KB. `messageInputSchema` in `message.ts` is what the server checks.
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

/** No `?`, `&`, `%` or `#` either: in a reply link they could add recipients the owner never sees. */
export const EMAIL_PATTERN = /^[^\s@?&%#,;]+@[^\s@?&%#,;]+\.[^\s@?&%#,;]+$/;

/** What a visitor types. `website` is a field people never see: bots that fill every field fill it. */
export type MessageDraft = { name: string; email: string; body: string; website: string };
export type MessageField = 'name' | 'email' | 'body';
export type MessageErrors = Partial<Record<MessageField, string>>;

export const MESSAGE_ERRORS = {
  noName: 'Add your name.',
  longName: 'That name is too long.',
  longEmail: 'That email is too long.',
  badEmail: 'That email does not look right.',
  shortBody: `Write at least ${MESSAGE_LIMITS.bodyMin} characters.`,
  longBody: `Keep it under ${MESSAGE_LIMITS.bodyMax.toLocaleString('en')} characters.`,
} as const;

/**
 * The same rules as `messageInputSchema`, as a plain function, so the form on a public page can
 * answer at once without every visitor downloading Zod. A test keeps the two in step. The server
 * always checks with the schema.
 */
export function findMessageErrors(draft: Pick<MessageDraft, MessageField>): MessageErrors {
  const [name, email, body] = [draft.name.trim(), draft.email.trim(), draft.body.trim()];
  const errors: MessageErrors = {};
  if (name === '') errors.name = MESSAGE_ERRORS.noName;
  else if (name.length > MESSAGE_LIMITS.nameMax) errors.name = MESSAGE_ERRORS.longName;
  if (email.length > MESSAGE_LIMITS.emailMax) errors.email = MESSAGE_ERRORS.longEmail;
  else if (email !== '' && !EMAIL_PATTERN.test(email)) errors.email = MESSAGE_ERRORS.badEmail;
  if (body.length < MESSAGE_LIMITS.bodyMin) errors.body = MESSAGE_ERRORS.shortBody;
  else if (body.length > MESSAGE_LIMITS.bodyMax) errors.body = MESSAGE_ERRORS.longBody;
  return errors;
}

/** The lists of messages an owner can look at. The inbox is everything that is not archived. */
export const MESSAGE_VIEWS = ['inbox', 'unread', 'archived'] as const;
export type MessageView = (typeof MESSAGE_VIEWS)[number];

export const MESSAGE_SORTS = ['newest', 'oldest'] as const;
export type MessageSort = (typeof MESSAGE_SORTS)[number];

/** The longest text an owner can search their messages for. */
export const MESSAGE_SEARCH_MAX = 80;
