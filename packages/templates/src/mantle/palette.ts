import type { AccentId } from '@folix/schema';

/**
 * The colours of a realm. Every accent is a house of its own: its cloth, its light and the night around
 * them. Plain hex, for three.js.
 */
export type House = {
  /** The dark of the hall, which is the page, and the words on it. */
  night: string;
  ash: string;
  /** The cloak, and its folds where no light falls. */
  cloth: string;
  fold: string;
  /** What burns behind the eyes and in every seal. */
  light: string;
  /** The sky in the window. */
  moon: string;
  iron: string;
  /** The clasp and the rivets. */
  gilt: string;
};

export const HOUSES: Record<AccentId, House> = {
  lime: {
    night: '#070b08',
    ash: '#e4ebe0',
    cloth: '#1f5a35',
    fold: '#0a2415',
    light: '#5cff86',
    moon: '#9cc7ae',
    iron: '#9aa19d',
    gilt: '#c9a55a',
  },
  coral: {
    night: '#0d0707',
    ash: '#f0e4e1',
    cloth: '#7d2220',
    fold: '#2d0a0c',
    light: '#ff7a4f',
    moon: '#c9a49c',
    iron: '#a39c9a',
    gilt: '#cfa35c',
  },
  sky: {
    night: '#060a10',
    ash: '#e0e8f0',
    cloth: '#1d4a78',
    fold: '#091c33',
    light: '#6fd0ff',
    moon: '#94b4d2',
    iron: '#98a0a9',
    gilt: '#c4a767',
  },
  violet: {
    night: '#0a0711',
    ash: '#e9e3f2',
    cloth: '#65297f',
    fold: '#1a0d33',
    light: '#c08bff',
    moon: '#ab9ccb',
    iron: '#9f9ba8',
    gilt: '#c8a463',
  },
  amber: {
    night: '#0c0905',
    ash: '#f0e8d8',
    cloth: '#7a4d12',
    fold: '#2c1a05',
    light: '#ffc04a',
    moon: '#c9b48e',
    iron: '#a39e95',
    gilt: '#d8ac52',
  },
};
