import { describe, expect, it } from 'vitest';

import { getInitialIcon } from './initial-icon';

const read = (name: string) => />([^<]+)<\/text>/.exec(decodeURIComponent(getInitialIcon(name, 'lime')))?.[1];

describe('getInitialIcon', () => {
  it.each([
    ['shivam', 'S'],
    ['  élodie', 'É'],
    ['शिवम', 'श'],
    ['"><script>alert(1)</script>', 'S'],
    ['', '•'],
  ])('takes the first letter of %s', (name, letter) => {
    expect(read(name)).toBe(letter);
  });
});
