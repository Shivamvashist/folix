import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createId } from './create-id';

describe('createId', () => {
  it('makes valid, different version 4 ids', () => {
    const ids = Array.from({ length: 200 }, createId);
    expect(ids.every((id) => z.uuidv4().safeParse(id).success)).toBe(true);
    expect(new Set(ids).size).toBe(200);
  });
});
