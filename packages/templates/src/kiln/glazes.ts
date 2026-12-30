import type { AccentId } from '@folix/schema';

/**
 * Glazes, as a potter thinks of them: the colour of an even coat, the darker one where it runs
 * together, and the one that shows where it breaks thin over an edge. Plain hex, for three.js.
 */
export type Glaze = {
  coat: string;
  pool: string;
  thin: string;
  /** Iron spots that come through in the fire, 0 to 1. */
  specks: number;
};

const GLAZES = {
  celadon: { coat: '#a7bfa8', pool: '#5d8d79', thin: '#dcdfca', specks: 0.15 },
  moss: { coat: '#7d9a3a', pool: '#3f5f1c', thin: '#cdb56a', specks: 0.35 },
  spring: { coat: '#a9c23f', pool: '#5f8420', thin: '#e4dfa0', specks: 0.3 },
  cobalt: { coat: '#2b5590', pool: '#142a55', thin: '#a9b8c0', specks: 0.15 },
  sky: { coat: '#79b8de', pool: '#2f78b4', thin: '#dcebea', specks: 0.12 },
  tenmoku: { coat: '#33211a', pool: '#130c0b', thin: '#a2541f', specks: 0 },
  milk: { coat: '#eae7db', pool: '#d3d5c9', thin: '#dcc2a4', specks: 0.75 },
  coral: { coat: '#ee7458', pool: '#c23f2c', thin: '#f7c8a8', specks: 0.12 },
  oxblood: { coat: '#8f2420', pool: '#4c0c12', thin: '#dfc2a0', specks: 0 },
  honey: { coat: '#e2a02e', pool: '#a8600f', thin: '#f3d58c', specks: 0.25 },
  plum: { coat: '#6a4a8f', pool: '#33205a', thin: '#c5a9bd', specks: 0.1 },
  lilac: { coat: '#b79ddd', pool: '#7c5fb9', thin: '#e9dde6', specks: 0.12 },
  teal: { coat: '#2f8a86', pool: '#0f4d52', thin: '#b8a273', specks: 0.12 },
} satisfies Record<string, Glaze>;

export type Studio = {
  /** The plaster the page is made of, and the ink on it. */
  plaster: string;
  ink: string;
  /** The room at night, with the kiln lit, and the words in it. */
  night: string;
  ash: string;
  /** Raw clay: dug up, and once it is fired. */
  clay: string;
  fired: string;
  /** The first is the glaze of the pot that is made on the page. The others follow in turn. */
  glazes: readonly [Glaze, Glaze, Glaze, Glaze, Glaze];
};

const { celadon, moss, spring, cobalt, sky, tenmoku, milk, coral, oxblood, honey, plum, lilac, teal } =
  GLAZES;

/** Every accent is a kiln load of its own: one loud glaze, and four that sit well around it. */
export const STUDIOS: Record<AccentId, Studio> = {
  lime: {
    plaster: '#e3e8dc',
    ink: '#1d2618',
    night: '#12160f',
    ash: '#e6eadd',
    clay: '#8d6a55',
    fired: '#d8b598',
    glazes: [spring, tenmoku, celadon, cobalt, milk],
  },
  coral: {
    plaster: '#efe1df',
    ink: '#331917',
    night: '#1b0f0e',
    ash: '#f6e9e5',
    clay: '#8f5b48',
    fired: '#dbab90',
    glazes: [coral, milk, teal, oxblood, honey],
  },
  sky: {
    plaster: '#dde6ec',
    ink: '#13253a',
    night: '#0c131b',
    ash: '#e2eaf0',
    clay: '#84695c',
    fired: '#d5b7a0',
    glazes: [sky, tenmoku, milk, cobalt, honey],
  },
  violet: {
    plaster: '#e6e1ee',
    ink: '#261c3c',
    night: '#14101d',
    ash: '#ebe6f3',
    clay: '#836158',
    fired: '#d5b0a0',
    glazes: [lilac, plum, milk, honey, celadon],
  },
  amber: {
    plaster: '#e9e5d9',
    ink: '#2c2410',
    night: '#17120a',
    ash: '#f1ebdb',
    clay: '#8b654a',
    fired: '#d9b491',
    glazes: [honey, cobalt, milk, tenmoku, moss],
  },
};
