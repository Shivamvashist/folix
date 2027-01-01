import { PREMIUM_TEMPLATE_IDS, RELEASED_TEMPLATE_IDS } from '@folix/schema';
import { afterEach, describe, expect, it, vi } from 'vitest';

const load = async (value?: string) => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_PREMIUM', value);
  return import('@/config/premium');
};

afterEach(() => vi.unstubAllEnvs());

describe('the switch for premium', () => {
  it.each([undefined, '', 'off', 'true', 'ON'])(
    'is off with %j, so nothing is sold by mistake',
    async (value) => {
      expect((await load(value)).IS_PREMIUM_ON).toBe(false);
    },
  );

  it('makes exactly the premium templates come soon while it is off', async () => {
    const { isComingSoon } = await load('off');
    const soon = RELEASED_TEMPLATE_IDS.filter((id) => isComingSoon(id, false));
    expect([...soon].sort()).toEqual([...PREMIUM_TEMPLATE_IDS].sort());
  });

  it('takes nothing from somebody whose pass is running', async () => {
    const { isComingSoon } = await load('off');
    expect(RELEASED_TEMPLATE_IDS.some((id) => isComingSoon(id, true))).toBe(false);
  });

  it('leaves the templates to the pass while it is on', async () => {
    const { IS_PREMIUM_ON, isComingSoon } = await load('on');
    expect(IS_PREMIUM_ON).toBe(true);
    expect(RELEASED_TEMPLATE_IDS.some((id) => isComingSoon(id, false))).toBe(false);
  });
});
