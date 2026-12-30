import { joinWrappedDates } from './date-column';

/**
 * Turns the loose pieces of text on a PDF page into lines a person would read. A PDF only says where
 * each piece stands. Read in file order, two columns end up on one line, and a name runs into the
 * contact details beside it.
 */

export type PdfPiece = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Never joined to the words after it, however close they are. */
  isAlone?: boolean;
};

/** Pieces that belong together: a run of words with nothing but normal spaces between them. */
type Run = { text: string; start: number; end: number; height: number };
type Row = Run[];

/** Stands between two runs on one line, so what was apart on the page stays apart in the text. */
export const RUN_SEPARATOR = ' | ';

/** Letters set wide apart, as in "S K I L L S". Two spaces in a row end a word. */
function closeWideLetters(text: string): string {
  if (!/^(?:\S {1,3}){3,}\S$/.test(text)) return text;
  return text
    .split(/\s{2,}/)
    .map((word) => word.replaceAll(' ', ''))
    .join(' ');
}

function toRows(pieces: readonly PdfPiece[]): Row[] {
  const sorted = pieces.filter((piece) => piece.text.trim() !== '').sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: PdfPiece[][] = [];
  for (const piece of sorted) {
    const row = rows.at(-1);
    const first = row?.[0];
    if (row && first && Math.abs(first.y - piece.y) < Math.min(first.height, piece.height) * 0.5)
      row.push(piece);
    else rows.push([piece]);
  }
  const ordered = rows.map((row) => row.sort((a, b) => a.x - b.x));
  return joinWrappedDates(ordered).map(toRuns);
}

/** The runs of one row, whose pieces are in order from left to right. */
function toRuns(pieces: readonly PdfPiece[]): Row {
  const runs: Row = [];
  let isApartFromLast = false;
  for (const piece of pieces) {
    const run = runs.at(-1);
    const gap = run ? piece.x - run.end : Infinity;
    const size = Math.max(piece.height, 1);
    const isNew = isApartFromLast || gap > size * 1.6;
    isApartFromLast = piece.isAlone === true;
    if (!run || isNew) {
      runs.push({ text: piece.text, start: piece.x, end: piece.x + piece.width, height: piece.height });
      continue;
    }
    const isApart = gap > size * 0.12 && !/\s$/.test(run.text) && !/^\s/.test(piece.text);
    run.text += (gap > size * 0.6 ? '  ' : isApart ? ' ' : '') + piece.text;
    run.end = Math.max(run.end, piece.x + piece.width);
    run.height = Math.max(run.height, piece.height);
  }
  return runs.map((run) => ({ ...run, text: closeWideLetters(run.text.trim()).replace(/\s+/g, ' ') }));
}

/** How much of a page's text each column needs. Dates down the right side are far less. */
const MIN_COLUMN_SHARE = 0.15;
const MIN_COLUMN_ROWS = 5;
/** Rows that may run across both columns, such as the name at the top. */
const MAX_CROSSING_SHARE = 0.3;

/** Where the empty strip between two columns is, or null on a page with one. */
function findGutter(rows: readonly Row[], pageWidth: number): number | null {
  const all = rows.flat();
  const total = all.reduce((sum, run) => sum + run.text.length, 0);
  let best: { x: number; crossing: number; room: number } | null = null;

  for (let x = pageWidth * 0.2; x <= pageWidth * 0.8; x += 3) {
    const left = all.filter((run) => run.end <= x);
    const right = all.filter((run) => run.start >= x);
    const crossing = rows.filter((row) => row.some((run) => run.start < x && run.end > x)).length;
    const share = (runs: Run[]) => runs.reduce((sum, run) => sum + run.text.length, 0) / total;
    if (Math.min(left.length, right.length) < MIN_COLUMN_ROWS) continue;
    if (Math.min(share(left), share(right)) < MIN_COLUMN_SHARE) continue;
    if (crossing > rows.length * MAX_CROSSING_SHARE) continue;
    const room = Math.min(...right.map((run) => run.start)) - Math.max(...left.map((run) => run.end));
    if (!best || crossing < best.crossing || (crossing === best.crossing && room > best.room)) {
      best = { x, crossing, room };
    }
  }
  return best?.x ?? null;
}

const toLine = (row: Row) => row.map((run) => run.text).join(RUN_SEPARATOR);

/** The lines of one page in reading order: the left column, then the right one. */
export function readPageLines(pieces: readonly PdfPiece[], pageWidth: number): string[] {
  const rows = toRows(pieces);
  const gutter = findGutter(rows, pageWidth);
  if (gutter === null) return rows.map(toLine);

  const lines: string[] = [];
  let left: string[] = [];
  let right: string[] = [];
  const endBand = () => {
    lines.push(...left, ...right);
    left = [];
    right = [];
  };
  for (const row of rows) {
    if (row.some((run) => run.start < gutter && run.end > gutter)) {
      endBand();
      lines.push(toLine(row));
      continue;
    }
    const before = row.filter((run) => run.end <= gutter);
    const after = row.filter((run) => run.start >= gutter);
    if (before.length > 0) left.push(toLine(before));
    if (after.length > 0) right.push(toLine(after));
  }
  endBand();
  return lines;
}

/** The largest text on a page. At the top of a CV that is the name. */
export function findLargestText(pieces: readonly PdfPiece[]): string {
  const runs = toRows(pieces).flat();
  const largest = Math.max(0, ...runs.map((run) => run.height));
  const biggest = runs.filter((run) => run.height > largest * 0.95);
  return biggest.length <= 3 ? biggest.map((run) => run.text).join(' ') : '';
}
