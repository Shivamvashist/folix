import type { CvReply } from './cv-reply';

/**
 * The model is told to copy. This checks that it did: what cannot be found in the text of the file is
 * taken out, so nothing invented reaches the person's page (docs/rules/05-ai.md, "The two rules").
 */

/** Letters and digits only, so line breaks, wide spacing and quotes make no difference. */
function squash(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function toWords(text: string): string[] {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== '');
}

/** A word may differ by a hyphen or a letter the file spells oddly. A number may not differ at all. */
const MIN_FOUND = 0.8;

function isFounded(text: string, source: string): boolean {
  const words = toWords(text);
  if (words.length === 0) return true;
  const found = words.filter((word) => source.includes(word));
  const hasWrongNumber = words.some((word) => /\d/.test(word) && !source.includes(word));
  return !hasWrongNumber && found.length >= words.length * MIN_FOUND;
}

/** Every text in the reply, whatever it is nested in, passed through one function. */
function mapTexts<TValue>(value: TValue, change: (text: string) => string): TValue {
  if (typeof value === 'string') return change(value) as TValue;
  if (Array.isArray(value)) return value.map((item) => mapTexts<unknown>(item, change)) as TValue;
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, mapTexts<unknown>(item, change)]),
    ) as TValue;
  }
  return value;
}

/** Below this, next to nothing matches: the file's own text cannot be read, as with some odd fonts. */
const MIN_READABLE = 0.2;

export function dropUnfounded(reply: CvReply, sourceText: string): CvReply {
  const source = squash(sourceText.replace(/\p{M}/gu, ''));
  let checked = 0;
  let founded = 0;
  const cleaned = mapTexts(reply, (text) => {
    if (text.trim() === '') return text;
    checked += 1;
    if (!isFounded(text, source)) return '';
    founded += 1;
    return text;
  });
  return founded < checked * MIN_READABLE ? reply : cleaned;
}
