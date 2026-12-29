/** International Morse code. */
const CODE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  0: '-----',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
};

/** Longer names are cut, or their marks would be too small to see on a button. */
const MOST_LETTERS = 8;
/** Said for a name Morse has no letters for. */
const FALLBACK = 'HI';

/** One mark: where it starts and how long it lasts, in dots. The gaps are part of the code. */
export type Mark = { at: number; long: number };
export type Signal = { marks: Mark[]; /** How long all of it takes, in dots. */ long: number };

/**
 * A word as marks in time. A dash is three dots long, marks are one dot apart and letters three,
 * which is also how the marks are drawn: the picture is the rhythm.
 */
export function toSignal(word: string): Signal {
  const letters = [...word.normalize('NFD').toUpperCase()].filter((letter) => letter in CODE);
  const spoken = letters.length > 0 ? letters.slice(0, MOST_LETTERS) : [...FALLBACK];
  const marks: Mark[] = [];
  let at = 0;
  for (const letter of spoken) {
    for (const sign of CODE[letter] ?? '') {
      const long = sign === '-' ? 3 : 1;
      marks.push({ at, long });
      at += long + 1;
    }
    at += 2;
  }
  return { marks, long: at - 3 };
}
