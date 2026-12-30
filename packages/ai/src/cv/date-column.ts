import type { PdfPiece } from './pdf-lines';
import { YEAR_RANGE_PATTERN } from './line-patterns';

/** Nothing but a date, or a part of one: "Jan 2023 -", "Present", "Dec". */
const DATE_PART =
  /^(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?|(?:19|20)\d{2}|present|now|current|today|to|until|[-\u2013\u2014\s])+$/i;

/** Two starts this close belong to one column. */
const SAME_START = 3;
/** The rest of a wrapped date is on the next line, or the one after it. */
const MAX_LINES_DOWN = 2.6;

const toText = (pieces: readonly PdfPiece[]) =>
  pieces
    .map((piece) => piece.text.trim())
    .join(' ')
    .trim();

/** The pieces at the start of a row that hold nothing but a date. */
function takeDate(row: readonly PdfPiece[]): PdfPiece[] {
  const end = row.findIndex((piece) => piece.text.trim() !== '' && !DATE_PART.test(piece.text.trim()));
  return row.slice(0, end === -1 ? row.length : end).filter((piece) => piece.text.trim() !== '');
}

/**
 * Dates in a narrow column of their own often wrap: "Jan 2023 -" beside the job, "Present" beside its
 * first point. This puts each such date back together beside the job. Rows are left to right.
 */
export function joinWrappedDates(rows: readonly PdfPiece[][]): PdfPiece[][] {
  const result = rows.map((row) => [...row]);
  result.forEach((row, index) => {
    const date = takeDate(row);
    const [first] = date;
    // Beside something, with a year in it, and not yet complete.
    if (!first || date.length === row.length || YEAR_RANGE_PATTERN.test(toText(date))) return;
    if (!/(?:19|20)\d{2}/.test(toText(date))) return;

    for (const next of result.slice(index + 1, index + 3)) {
      const rest = takeDate(next);
      const [start] = rest;
      if (!start) continue;
      const isBelow = first.y - start.y < first.height * MAX_LINES_DOWN;
      if (!isBelow || Math.abs(start.x - first.x) > SAME_START) return;
      const text = `${toText(date)} ${toText(rest)}`;
      if (!YEAR_RANGE_PATTERN.test(text)) return;
      row.splice(0, date.length, { ...first, text, width: 0, isAlone: true });
      next.splice(0, next.indexOf(rest.at(-1) ?? start) + 1);
      return;
    }
  });
  return result.filter((row) => row.length > 0);
}
