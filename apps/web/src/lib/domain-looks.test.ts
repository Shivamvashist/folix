import { describe, expect, it } from 'vitest';

import { ActionFailure } from './action-failure';
import { getNextLook } from './domain-looks';
import type { DomainState } from './domain-state';

const state = (change: Partial<DomainState> = {}): DomainState => ({
  hostname: 'shivam.com',
  status: 'pending',
  isBroken: false,
  lines: [],
  provider: null,
  problem: null,
  ...change,
});
const look = (data: DomainState | undefined, error: Error | null = null, after = 0) =>
  getNextLook({ data, error, dataUpdatedAt: 1_000_000 + after, errorUpdatedAt: 0 }, 1_000_000);

describe('getNextLook', () => {
  it('looks often at first, and then less', () => {
    expect(look(undefined)).toBe(30_000);
    expect(look(state(), null, 60_000)).toBe(30_000);
    expect(look(state(), null, 10 * 60_000)).toBe(120_000);
    const last = { data: state(), error: null, dataUpdatedAt: Date.now(), errorUpdatedAt: 0 };
    expect(getNextLook(last, 0)).toBe(120_000);
  });

  it('stops when it works, and goes on while a live one is broken', () => {
    expect(look(state({ status: 'live' }))).toBeNull();
    expect(look(state({ status: 'live', isBroken: true }))).toBe(30_000);
  });

  it('stops at an answer that will not change, and not at one that will', () => {
    for (const code of ['unauthenticated', 'notFound', 'conflict'] as const) {
      expect(look(state(), new ActionFailure('No.', code))).toBeNull();
    }
    expect(look(state(), new ActionFailure('Later.', 'rateLimited'))).toBe(30_000);
    expect(look(state(), new Error('offline'))).toBe(30_000);
  });
});
