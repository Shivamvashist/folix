import { z } from 'zod';

/** Rarer ways to end a line, which text out of a file brings along. */
const LINE_ENDS = /[\v\f\u0085\u2028\u2029]/g;
/** Control characters, but not the tab and the line breaks. Half an emoji is a lone surrogate. */
const UNSTORABLE = /(?![\t\n\r])[\p{Cc}\p{Surrogate}]/gu;
/**
 * Marks nobody sees that turn the direction of the text after them, so a name or a link can read as
 * something else. The joiners that emoji and Indian scripts need are not among them.
 */
const INVISIBLE = /[\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff\ufff9-\ufffb]/g;
/** No script stacks more than a few marks on one letter. Dozens of them draw over the whole page. */
const PILED_MARKS = /(\p{M}{6})\p{M}+/gu;

/**
 * Text as it may be stored and shown. Postgres refuses a null character and half an emoji inside JSON,
 * and both turn up in real life: the first in text out of a PDF, the second in text cut to length. What
 * can only deceive or break a page goes too. Markup stays as it was typed: it is always shown as text.
 */
export function cleanText(text: string): string {
  return text
    .replace(LINE_ENDS, '\n')
    .replace(UNSTORABLE, '')
    .replace(INVISIBLE, '')
    .replace(PILED_MARKS, '$1');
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
