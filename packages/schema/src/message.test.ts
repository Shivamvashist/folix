import { describe, expect, it } from 'vitest';

import { MESSAGE_LIMITS, messageInputSchema } from './message';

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
