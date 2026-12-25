import type { Rgb, Weave } from './loom';
import { blend, type Palette } from './yarn';

/**
 * How one project's cloth is made. `kind` picks the weave and `stripes` the bands of colour:
 * one per tool, wider the more letters its name has. A weave may scale all of them alike.
 */
export type Recipe = { kind: number; stripes: readonly number[] };

/** One tool's stripe brought forward: the others fade by `amount`, 0 to 1. */
export type Lit = { stripe: number; amount: number };

type Yarn = keyof Palette;
/** A thread and the stripe it belongs to. Ground threads belong to none. */
type Thread = { yarn: Yarn; stripe: number };

const GROUND = -1;
const PLAIN = ['10', '01'];
const TWILL = ['1100', '0110', '0011', '1001'];
const HOPSACK = ['1100', '1100', '0011', '0011'];
const CHEVRON = drawDraft(16, 4, (x, y) => ((x < 8 ? x : 15 - x) - y + 8) % 4 < 2);
const LOZENGE = drawDraft(12, 12, (x, y) => (Math.abs(x - 6) + Math.abs(y - 6)) % 4 < 2);

function drawDraft(width: number, height: number, isWarp: (x: number, y: number) => boolean): string[] {
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => (isWarp(x, y) ? '1' : '0')).join(''),
  );
}

/** Bands of colour, one per stripe, taking the yarns in turn. */
function bands(stripes: readonly number[], yarns: readonly Yarn[], scale = 1): Thread[] {
  return stripes.flatMap((threads, stripe) => {
    const yarn = yarns[stripe % yarns.length] ?? 'accent';
    return Array.from({ length: Math.round(threads * scale) }, () => ({ yarn, stripe }));
  });
}

/** Forwards then backwards, so the pattern has no seam where it repeats. */
function mirrored(threads: readonly Thread[]): Thread[] {
  return [...threads, ...[...threads].reverse()];
}

/** A plain ground with one line per stripe, spaced by the stripes' widths. */
function lines(stripes: readonly number[], ground: Yarn, yarns: readonly Yarn[], width: number): Thread[] {
  return stripes.flatMap((threads, stripe) => [
    ...Array.from({ length: threads + 5 }, () => ({ yarn: ground, stripe: GROUND })),
    ...Array.from({ length: width }, () => ({ yarn: yarns[stripe % yarns.length] ?? 'accent', stripe })),
  ]);
}

/** Four dark, four light, all the way across: the teeth of a dogtooth check. */
function teeth(stripes: readonly number[], yarns: readonly Yarn[]): Thread[] {
  return stripes.flatMap((threads, stripe) => {
    const yarn = yarns[stripe % yarns.length] ?? 'wool';
    return Array.from({ length: Math.max(1, Math.round(threads / 6)) }).flatMap(() => [
      ...Array.from({ length: 4 }, () => ({ yarn: 'ink' as const, stripe })),
      ...Array.from({ length: 4 }, () => ({ yarn, stripe })),
    ]);
  });
}

const solid = (yarn: Yarn): Thread[] => [{ yarn, stripe: GROUND }];

type Made = { draft: readonly string[]; warp: Thread[]; weft: Thread[]; ground: Yarn };

/** The weaves, in the order projects get them: neighbours never look alike. */
const PROJECT_KINDS: readonly ((stripes: readonly number[]) => Made)[] = [
  (stripes) => {
    const sett = mirrored(bands(stripes, ['accent', 'ink', 'wool', 'accent', 'tint'], 1.3));
    return { draft: TWILL, warp: sett, weft: sett, ground: 'wool' };
  },
  (stripes) => ({
    draft: CHEVRON,
    warp: solid('wool'),
    weft: mirrored(bands(stripes, ['ink', 'accent', 'shade'], 1.6)),
    ground: 'wool',
  }),
  (stripes) => {
    const sett = teeth(stripes, ['wool', 'accent', 'tint']);
    return { draft: TWILL, warp: sett, weft: sett, ground: 'wool' };
  },
  (stripes) => ({
    draft: PLAIN,
    warp: mirrored(bands(stripes, ['accent', 'wool', 'ink', 'tint'], 1.5)),
    weft: solid('wool'),
    ground: 'wool',
  }),
  (stripes) => ({
    draft: LOZENGE,
    warp: solid('ink'),
    weft: mirrored(bands(stripes, ['tint', 'wool', 'accent'], 1.6)),
    ground: 'wool',
  }),
  (stripes) => {
    const sett = lines(stripes, 'wool', ['ink', 'accent'], 2);
    return { draft: TWILL, warp: sett, weft: sett, ground: 'wool' };
  },
  (stripes) => ({
    draft: HOPSACK,
    warp: mirrored(bands(stripes, ['shade', 'accent', 'tint'], 1.4)),
    weft: solid('wool'),
    ground: 'wool',
  }),
  (stripes) => ({
    draft: TWILL,
    warp: lines(stripes, 'ink', ['accent', 'wool', 'tint'], 1),
    weft: solid('ink'),
    ground: 'ink',
  }),
];

/** A quiet chevron in two depths of the accent, for the cloth the page ends on. */
const TONAL = (): Made => ({ draft: CHEVRON, warp: solid('accent'), weft: solid('dusk'), ground: 'accent' });
const KINDS = [...PROJECT_KINDS, TONAL];
export const CLOSING_CLOTH: Recipe = { kind: PROJECT_KINDS.length, stripes: [1] };

export function weaveFor(recipe: Recipe, palette: Palette, lit?: Lit): Weave {
  const kind = KINDS[recipe.kind % KINDS.length] ?? KINDS[0];
  const made = kind?.(recipe.stripes) ?? { draft: PLAIN, warp: [], weft: [], ground: 'wool' as const };
  const dye = ({ yarn, stripe }: Thread): Rgb => {
    const isFaded = lit !== undefined && stripe !== lit.stripe && stripe !== GROUND;
    return isFaded ? blend(palette[yarn], palette[made.ground], 0.82 * lit.amount) : palette[yarn];
  };
  return { draft: made.draft, warp: made.warp.map(dye), weft: made.weft.map(dye) };
}

/** Letters and digits in a tool's name, kept between a thin line and a broad band. */
function toThreads(word: string): number {
  return Math.min(14, Math.max(3, [...word].filter((letter) => /[\p{L}\p{N}]/u.test(letter)).length));
}

/** A project's recipe. Without tools it is woven from the words of its title instead. */
export function toRecipe(index: number, stack: readonly string[], title: string): Recipe {
  const tools = stack.filter((tool) => tool.trim() !== '');
  const words = tools.length > 0 ? tools : title.split(/\s+/).filter(Boolean);
  const stripes = words.slice(0, 12).map(toThreads);
  return { kind: index % PROJECT_KINDS.length, stripes: stripes.length > 0 ? stripes : [6, 4] };
}
