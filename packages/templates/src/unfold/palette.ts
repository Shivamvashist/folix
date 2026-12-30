import type { AccentId } from '@folix/schema';

/**
 * The papers a book is made of. Every accent brings its own set of coloured card, so the scenes, the
 * table and the text belong together. Plain hex: the scenes are drawn on a canvas and lit by three.js,
 * which reads nothing newer.
 */
export type Papers = {
  /** The table the book lies on, which is the page. By day and with the lamp off. */
  table: string;
  tableNight: string;
  ink: string;
  accent: string;
  deep: string;
  far: string;
  /** The colour that stands out against all the others. */
  pop: string;
  sun: string;
  /** Uncoloured card: the cut edges and the pages. */
  pale: string;
};

export const PAPERS: Record<AccentId, Papers> = {
  lime: {
    table: '#dcecae',
    tableNight: '#141c10',
    ink: '#1c2710',
    accent: '#b4e02c',
    deep: '#4a8420',
    far: '#9fce8c',
    pop: '#ff7450',
    sun: '#ffcf45',
    pale: '#fbf9e8',
  },
  coral: {
    table: '#ffd3c1',
    tableNight: '#231110',
    ink: '#3a1611',
    accent: '#ff7a5e',
    deep: '#b53d2c',
    far: '#ffab91',
    pop: '#23938d',
    sun: '#ffcb57',
    pale: '#fff5ea',
  },
  sky: {
    table: '#c8e2f8',
    tableNight: '#0d1826',
    ink: '#10253e',
    accent: '#62b6f3',
    deep: '#2464a6',
    far: '#98c9ec',
    pop: '#ff8453',
    sun: '#ffd454',
    pale: '#f6fbff',
  },
  violet: {
    table: '#ddd0fa',
    tableNight: '#191228',
    ink: '#251843',
    accent: '#b18df4',
    deep: '#6440b4',
    far: '#c5aef4',
    pop: '#ff9f2e',
    sun: '#ffdc7d',
    pale: '#fbf8ff',
  },
  amber: {
    table: '#ffe09c',
    tableNight: '#211806',
    ink: '#36240a',
    accent: '#ffb92e',
    deep: '#b2640c',
    far: '#ffcd6b',
    pop: '#3480c4',
    sun: '#fff1b8',
    pale: '#fffbf1',
  },
};

/** What shines through the windows once the lamp is off. */
export const GLOW = '#ffd977';
