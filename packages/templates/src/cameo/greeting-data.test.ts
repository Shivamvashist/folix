import { describe, expect, it } from 'vitest';

import { fitGreeting, getAdvance, NARROWEST, WIDEST } from './greeting-data';

const ROOM = { width: 94, height: 26 };

function measure({ text, stretch }: { text: string; stretch: number | null }): number {
  return [...text].reduce((sum, letter) => sum + getAdvance(letter, stretch ?? 100), 0);
}

describe('fitGreeting', () => {
  it.each(["Hi, I'm Shivam", "Hi, I'm Li", "Hi, I'm Shivam Venkatanarasimhan Iyer"])(
    'fills the line exactly: %s',
    (text) => {
      const { lines, size } = fitGreeting(text, ROOM);
      expect(lines.map((line) => line.text).join(' ')).toBe(text);
      for (const line of lines) {
        const isAtLimit = line.stretch === WIDEST;
        if (!isAtLimit) expect(measure(line) * size).toBeCloseTo(ROOM.width, 0);
      }
    },
  );

  it('never gets wider than its room, however long the name', () => {
    const { lines, size } = fitGreeting(`Hi, I'm ${'Venkatanarasimharajuvaripeta '.repeat(3)}`, ROOM);
    for (const line of lines) {
      expect(line.stretch).toBeGreaterThanOrEqual(NARROWEST);
      expect(measure(line) * size).toBeLessThanOrEqual(ROOM.width + 0.5);
    }
  });

  it('uses more lines where the room is tall', () => {
    expect(fitGreeting("Hi, I'm Shivam", ROOM).lines).toHaveLength(1);
    expect(fitGreeting("Hi, I'm Shivam", { width: 90, height: 60 }).lines).toHaveLength(2);
  });

  it('counts an accented letter as its plain one', () => {
    expect(getAdvance('é', 100)).toBe(getAdvance('E', 100));
  });
});
