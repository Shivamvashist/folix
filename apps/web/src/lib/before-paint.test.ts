import { describe, expect, it, vi } from 'vitest';

import { BEFORE_PAINT_SCRIPT } from './before-paint';

/** Runs the script against a page and a storage made of plain objects. */
function run(saved: Record<string, string>, { isDark = false, isBlocked = false } = {}) {
  const attributes: Record<string, string> = {};
  const root = { setAttribute: (name: string, value: string) => (attributes[name] = value) };
  vi.stubGlobal('document', { documentElement: root });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => {
      if (isBlocked) throw new Error('blocked');
      return saved[key] ?? null;
    },
  });
  vi.stubGlobal('matchMedia', () => ({ matches: isDark }));
  // Indirect, so it runs with the page's globals and nothing of this file.
  (0, eval)(BEFORE_PAINT_SCRIPT);
  vi.unstubAllGlobals();
  return attributes;
}

describe('the script that runs before the page paints', () => {
  it('uses the system theme until one is chosen', () => {
    expect(run({})).toEqual({ 'data-theme': 'light' });
    expect(run({}, { isDark: true })).toEqual({ 'data-theme': 'dark' });
    expect(run({ 'folix-theme': 'light' }, { isDark: true })).toEqual({ 'data-theme': 'light' });
  });

  it('brings back the folded sidebar and the signed-in buttons', () => {
    expect(run({ 'folix-sidebar': 'rail', 'folix-signed-in': '1' })).toEqual({
      'data-theme': 'light',
      'data-sidebar': 'rail',
      'data-signed-in': '',
    });
  });

  it('does not break the page when storage is blocked', () => {
    expect(run({}, { isBlocked: true })).toEqual({});
  });
});
