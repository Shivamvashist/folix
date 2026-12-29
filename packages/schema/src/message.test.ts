import { describe, expect, it } from 'vitest';

import { messageInputSchema } from './message';
import { findMessageErrors, MESSAGE_LIMITS } from './message-rules';

const valid = { slug: 'shivam', name: 'Shivam', email: '', body: 'Loved the checkout story.', website: '' };

describe('messageInputSchema', () => {
  it('accepts a message without an email', () => {
    expect(messageInputSchema.safeParse(valid).success).toBe(true);
  });

  it('trims fields before checking them', () => {
    const parsed = messageInputSchema.parse({ ...valid, name: '  Shivam  ', body: `  ${valid.body}  ` });
    expect(parsed.name).toBe('Shivam');
    expect(parsed.body).toBe(valid.body);
  });

  it('refuses a malformed email, a blank name and a short or long body', () => {
    expect(messageInputSchema.safeParse({ ...valid, email: 'not-an-email' }).success).toBe(false);
    expect(messageInputSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
    expect(messageInputSchema.safeParse({ ...valid, body: 'hi' }).success).toBe(false);
    const long = 'a'.repeat(MESSAGE_LIMITS.bodyMax + 1);
    expect(messageInputSchema.safeParse({ ...valid, body: long }).success).toBe(false);
  });

  it('refuses unknown fields', () => {
    expect(messageInputSchema.safeParse({ ...valid, status: 'read' }).success).toBe(false);
  });
});

describe('findMessageErrors', () => {
  const texts = {
    name: ['', '   ', 'Shivam', '  Shivam ', 'n'.repeat(80), 'n'.repeat(81), 'शिवम', '👋'],
    email: ['', ' ', 'shivam@example.com', 'not-an-email', 'a@b', 'a b@c.de', `${'e'.repeat(250)}@x.io`],
    body: ['', 'hi', '         x', 'Just long.', 'b'.repeat(2000), 'b'.repeat(2001), `${'b'.repeat(2000)}  `],
  };

  it('says exactly what the schema says, for every field', () => {
    for (const [field, values] of Object.entries(texts)) {
      for (const value of values) {
        const draft = { ...valid, [field]: value };
        const parsed = messageInputSchema.safeParse(draft);
        const expected = Object.fromEntries(
          (parsed.success ? [] : parsed.error.issues).map((issue) => [String(issue.path[0]), issue.message]),
        );
        expect(findMessageErrors(draft), `${field}: ${value.slice(0, 20)}`).toEqual(expected);
      }
    }
  });
});
