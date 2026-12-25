import { createDemoContent } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { readYears } from './years';

describe('readYears', () => {
  it('runs something ongoing to the last year found, never to a guess', () => {
    const years = readYears(createDemoContent());
    expect(years).toMatchObject({ first: 2020, last: 2025 });
    expect(years?.spans.find(({ start }) => start === 2023)).toBeDefined();
    expect(years?.spans.every(({ start, end }) => start <= end && end <= 2025)).toBe(true);
  });

  it('draws nothing when there are too few years to compare', () => {
    const content = createDemoContent();
    expect(readYears({ ...content, projects: [], experience: [] })).toBeNull();
    const [job] = content.experience;
    if (!job) throw new Error('The example has roles');
    expect(
      readYears({ ...content, projects: [], experience: [{ ...job, period: 'Since 2024' }] }),
    ).toBeNull();
  });
});
