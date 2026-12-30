import type { Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

import { fitLongestWord } from '../fit-name';
import type { MessageLook } from '../message/look';
import { getThemeStyle } from '../theme-style';
import { STUDIOS } from './glazes';

/** Kiln's tokens. The page is the plaster of the studio, and its one loud colour is a glaze. */
export function getKilnStyle(theme: Theme): CSSProperties {
  const { plaster, ink, night, ash, fired, glazes } = STUDIOS[theme.accent];
  const [main] = glazes;
  return {
    ...getThemeStyle(theme, 'light'),
    '--plaster': plaster,
    '--ink': ink,
    '--night': night,
    '--ash': ash,
    '--fired': fired,
    '--glaze': main.coat,
    '--pool': main.pool,
    ...Object.fromEntries(glazes.map(({ coat }, index) => [`--glaze-${index}`, coat])),
  } as CSSProperties;
}

export const PAGE =
  '@container relative min-h-full bg-(--plaster) font-sans text-(--ink) wrap-break-word antialiased selection:bg-(--ink) selection:text-(--plaster)';
export const TITLE = 'font-kiln leading-[1.02] tracking-[-0.015em]';
export const SECTION_TITLE = `text-[clamp(2.25rem,5.2cqi,5rem)] text-balance ${TITLE}`;
export const MUTED = 'text-[color-mix(in_oklab,currentColor_76%,transparent)]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current';
/** The sides of the page, the same for every section. */
export const SIDES = 'mx-auto w-full max-w-[96rem] px-6 @3xl:px-10 @6xl:px-16';
/** A link under which a line is drawn again when a pointer comes by, like a ring on the wheel. */
export const LINK =
  'bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1.5px] bg-[position:0_100%] bg-no-repeat pb-1 hover:animate-[kiln-ring_0.6s_cubic-bezier(0.6,0,0.2,1)] motion-reduce:hover:animate-none';

/** The same line, but only once somebody points at the words. */
export const QUIET_LINK =
  'bg-[linear-gradient(currentColor,currentColor)] bg-[length:0_1.5px] bg-[position:0_90%] bg-no-repeat transition-[background-size] duration-300 ease-out hover:bg-[length:100%_1.5px] motion-reduce:transition-none';

/** Two sizes in which the longest word of a title still fits: beside its pot, and over it on a phone. */
export const getTitleFit = (text: string, letter: number): CSSProperties =>
  ({
    '--beside': fitLongestWord(text, letter, 40, 46),
    '--under': fitLongestWord(text, letter, 84, 46),
  }) as CSSProperties;

export const MESSAGE_LOOK: MessageLook = {
  label: `mb-4 block text-2xl ${TITLE}`,
  frame:
    'rounded-[1.4rem] bg-[color-mix(in_oklab,var(--plaster),white_55%)] p-4 shadow-[inset_0_2px_5px_-1px_color-mix(in_oklab,var(--ink)_26%,transparent),inset_0_-1px_0_rgb(255_255_255/0.8)] ring-(--ink) focus-within:ring-2',
  message: 'min-h-20 px-1.5 py-1 text-[1.0625rem] leading-relaxed placeholder:text-current/65',
  send: 'rounded-full',
};
