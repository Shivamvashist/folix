/**
 * Ink's tokens: warm writing paper, one ink, hairlines. Colour comes only from the owner's
 * accent, in small strokes: the signature underline, a hover wash, the copy splash.
 */

export const PAPER = 'bg-[oklch(0.975_0.009_85)] text-[oklch(0.21_0.014_60)]';
export const MUTED = 'text-[oklch(0.49_0.014_60)]';
export const FAINT = 'text-[oklch(0.62_0.012_60)]';
export const LINE = 'border-[oklch(0.21_0.014_60/0.13)]';
export const LINE_FILL = 'bg-[oklch(0.21_0.014_60/0.16)]';
export const INK_FILL = 'bg-[oklch(0.21_0.014_60)]';
/** The ink colour as a value, for canvas strokes. */
export const INK_VALUE = 'oklch(0.21 0.014 60)';
export const SERIF = 'font-ink';
export const CAPS = 'font-sans text-[0.68rem] font-medium tracking-[0.18em] uppercase';

/** `i.`, `ii.`: the section marks in the margin. */
export function toRoman(value: number): string {
  const numerals: [number, string][] = [
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let rest = value;
  let result = '';
  for (const [amount, numeral] of numerals) {
    while (rest >= amount) {
      result += numeral;
      rest -= amount;
    }
  }
  return result;
}
