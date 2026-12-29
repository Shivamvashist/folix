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

/** Splits typed text on commas and new lines, dropping blanks. */
export function splitItems(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map(tidy)
    .filter((item) => item !== '');
}

/** The schema for any text a person or a model gives: cleaned, then checked for length. */
export function textSchema(maxLength: number) {
  return z.string().overwrite(cleanText).max(maxLength);
}
