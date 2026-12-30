import { z } from 'zod';

/**
 * Text as it may be stored. Postgres refuses a null character and half an emoji inside JSON, and
 * both turn up in real life: the first in text out of a PDF, the second in text cut to length.
 */
export function cleanText(text: string): string {
  return text.replace(/[\0\p{Surrogate}]/gu, '');
}

/** Cuts text to a length without leaving half an emoji at the end. */
export function clip(text: string, maxLength: number): string {
  const cut = text.slice(0, maxLength);
  return cut.length < text.length ? cut.replace(/[\uD800-\uDBFF]$/, '') : text;
}

/** One line of text: every run of spaces and line breaks becomes a single space. */
export function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Cuts text to a length after a whole sentence, or else after a whole word. */
export function clipWords(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const cut = clip(text, maxLength + 1);
  const sentence = /^[\s\S]*[.!?](?=\s)/.exec(cut)?.[0] ?? '';
  if (sentence.length > maxLength / 2) return sentence;
  const words = cut.replace(/\s+\S*$/, '');
  return clip(words, maxLength);
}

/** Text in pieces that each fit, broken between sentences or words, so nothing of it is lost. */
export function splitLong(text: string, maxLength: number): string[] {
  const pieces: string[] = [];
  let rest = text.trim();
  while (rest !== '') {
    const piece = clipWords(rest, maxLength);
    pieces.push(piece);
    rest = rest.slice(piece.length).trim();
  }
  return pieces;
}

/** Splits typed text on commas and new lines, dropping blanks. Commas in brackets stay: "AWS (EC2, S3)". */
export function splitItems(text: string): string[] {
  return text
    .split(/,(?![^()\n]*\))|\n/)
    .map(tidy)
    .filter((item) => item !== '');
}

/** The schema for any text a person or a model gives: cleaned, then checked for length. */
export function textSchema(maxLength: number) {
  return z.string().overwrite(cleanText).max(maxLength);
}
