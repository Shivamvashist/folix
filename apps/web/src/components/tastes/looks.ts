import type { TemplateId, Theme } from '@folix/schema';
import type { TemplateProps } from '@folix/templates';
import type { ComponentType } from 'react';

import type { TasteId } from '@/content/tastes';

/** Where a block of the page sits: left, top, width and height, in percent of the sheet. */
type Place = readonly [x: number, y: number, width: number, height: number];
export type BlockId = 'role' | 'lineA' | 'lineB' | 'button' | 'cardA' | 'cardB' | 'cardC';
export type Arrangement = Record<BlockId, Place> & {
  /** Left and top, and the size of the letters in percent of a wide sheet's height. */
  name: readonly [x: number, y: number, size: number];
  /** Left, top and width. Always square, so the face is never stretched on the way. */
  photo: readonly [x: number, y: number, width: number];
};
export type SheetTone = 'paper' | 'night' | 'brand';

/** What the build animation needs to end up looking like a template. */
export type BuildLook = {
  tone: SheetTone;
  /** The template's own first screen, roughly, so the last move of the build leads into it. */
  arrangement: Arrangement;
};

export type TasteLook = BuildLook & {
  templateId: TemplateId;
  theme: Theme;
  /** What a person picks to get here. */
  taste: TasteId;
  /** One download per template: a visitor gets the one that is shown (decision 164). */
  load: () => Promise<ComponentType<TemplateProps>>;
};

/** A page of text, which is where every CV starts. */
export const CV_ARRANGEMENT: Arrangement = {
  name: [10, 7, 16.5],
  role: [10, 15, 30, 2.5],
  photo: [74, 7, 16],
  lineA: [10, 23, 80, 2],
  lineB: [10, 27, 64, 2],
  cardA: [10, 34, 80, 15],
  cardB: [10, 53, 80, 15],
  cardC: [10, 72, 80, 15],
  button: [10, 91, 22, 2],
};

/** A page as most templates start it: the name first, the face beside it, the work in a row below. */
export const PLAIN: Arrangement = {
  name: [6, 12, 22],
  role: [6, 37, 28, 4],
  lineA: [6, 45, 42, 2.5],
  lineB: [6, 50, 34, 2.5],
  button: [6, 57, 16, 8],
  photo: [62, 12, 32],
  cardA: [6, 72, 28, 20],
  cardB: [36, 72, 28, 20],
  cardC: [66, 72, 28, 20],
};

/** Looks that are tried on before the right one. */
export const TRIED_ON: readonly BuildLook[] = [
  {
    tone: 'paper',
    arrangement: PLAIN,
  },
  {
    tone: 'brand',
    arrangement: {
      photo: [6, 9, 21],
      name: [6, 46, 26],
      role: [6, 74, 24, 4],
      lineA: [6, 82, 34, 2.5],
      lineB: [6, 87, 26, 2.5],
      cardA: [54, 10, 40, 24],
      cardB: [54, 38, 40, 24],
      cardC: [54, 66, 40, 24],
      button: [32, 10, 14, 7],
    },
  },
];

/** The five templates that stand for a taste: the ones with the most to discover. */
export const TASTE_LOOKS: readonly TasteLook[] = [
  {
    templateId: 'cameo',
    theme: { accent: 'violet', avatar: 'bucket' },
    tone: 'night',
    taste: 'playful',
    arrangement: {
      name: [18, 8, 36],
      photo: [31, 33, 38],
      role: [5, 84, 18, 3],
      lineA: [5, 89, 22, 2.5],
      lineB: [5, 94, 16, 2.5],
      button: [82, 86, 13, 8],
      cardA: [5, 4, 8, 2],
      cardB: [46, 4, 8, 2],
      cardC: [87, 4, 8, 2],
    },
    load: () => import('@folix/templates/cameo').then((module) => module.CameoTemplate),
  },
  {
    templateId: 'nova',
    theme: { accent: 'sky' },
    tone: 'night',
    taste: 'dreamy',
    arrangement: {
      name: [4, 55, 28],
      role: [4, 5, 20, 3],
      lineA: [4, 88, 34, 2.5],
      lineB: [4, 93, 26, 2.5],
      photo: [66, 46, 2.5],
      cardA: [48, 22, 34, 1],
      cardB: [56, 32, 30, 1],
      cardC: [52, 70, 28, 1],
      button: [84, 5, 12, 5],
    },
    load: () => import('@folix/templates/nova').then((module) => module.NovaTemplate),
  },
  {
    templateId: 'alcove',
    theme: { accent: 'lime' },
    tone: 'paper',
    taste: 'sunny',
    arrangement: {
      name: [9, 22, 19],
      role: [9, 43, 20, 3],
      lineA: [9, 52, 40, 5],
      lineB: [9, 61, 36, 5],
      photo: [60, 20, 30],
      cardA: [9, 78, 26, 18],
      cardB: [37, 78, 18, 18],
      cardC: [60, 78, 30, 18],
      button: [80, 7, 10, 5],
    },
    load: () => import('@folix/templates/alcove').then((module) => module.AlcoveTemplate),
  },
  {
    templateId: 'ink',
    theme: { accent: 'coral' },
    tone: 'paper',
    taste: 'quiet',
    arrangement: {
      photo: [29.5, 11.5, 1.2],
      name: [29.5, 17, 11],
      role: [29.5, 32, 18, 2],
      lineA: [29.5, 38, 38, 4],
      lineB: [29.5, 47, 40, 7],
      cardA: [29.5, 68, 41, 7],
      cardB: [29.5, 78, 41, 7],
      cardC: [29.5, 88, 41, 7],
      button: [29.5, 62, 12, 1.5],
    },
    load: () => import('@folix/templates/ink').then((module) => module.InkTemplate),
  },
  {
    templateId: 'pond',
    theme: { accent: 'coral' },
    tone: 'paper',
    taste: 'calm',
    arrangement: {
      role: [41, 20, 18, 3],
      name: [27, 26, 26],
      lineA: [32, 54, 36, 2.5],
      lineB: [36, 60, 28, 2.5],
      button: [43, 69, 14, 7],
      photo: [9, 58, 8],
      cardA: [6, 14, 9, 5],
      cardB: [84, 30, 9, 5],
      cardC: [78, 78, 9, 5],
    },
    load: () => import('@folix/templates/pond').then((module) => module.PondTemplate),
  },
];

type PickOptions = { random?: () => number; isOff?: (templateId: TemplateId) => boolean };

/** One look at random that can be had, and not the one that was just shown while there is another. */
export function pickLook(
  previous: TemplateId | null,
  { random = Math.random, isOff = () => false }: PickOptions = {},
): TasteLook {
  const open = TASTE_LOOKS.filter((look) => !isOff(look.templateId));
  const others = open.filter((look) => look.templateId !== previous);
  const look = others[Math.floor(random() * others.length)] ?? open[0];
  if (!look) throw new Error('There are no looks.');
  return look;
}

export function getTasteLook(taste: TasteId): TasteLook {
  const look = TASTE_LOOKS.find((candidate) => candidate.taste === taste);
  if (!look) throw new Error(`There is no look for the taste "${taste}".`);
  return look;
}
