import type { Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

import { fitLongestWord } from '../fit-name';
import type { MessageLook } from '../message/look';
import { getThemeStyle } from '../theme-style';
import { HOUSES } from './palette';

/** Mantle's tokens. The page is the night in the hall, and its one loud colour burns behind the mask. */
export function getMantleStyle(theme: Theme): CSSProperties {
  const { night, ash, light, gilt, cloth } = HOUSES[theme.accent];
  return {
    ...getThemeStyle(theme, 'dark'),
    '--night': night,
    '--ash': ash,
    '--light': light,
    '--gilt': gilt,
    '--cloth': cloth,
  } as CSSProperties;
}

export const PAGE =
  '@container relative min-h-full bg-(--night) font-sans text-(--ash) wrap-break-word antialiased selection:bg-(--light) selection:text-(--night)';
export const TITLE = 'mantle-title font-mantle font-light leading-[0.95] tracking-[-0.01em]';
export const SECTION_TITLE = `text-[clamp(2.75rem,6.4cqi,6.25rem)] text-balance ${TITLE}`;
export const MUTED = 'text-[color-mix(in_oklab,currentColor_74%,transparent)]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--light)';

/** A link with a line under it. A light runs along the line when somebody points at it. */
export const LINK =
  'bg-[linear-gradient(90deg,transparent,var(--light),transparent),linear-gradient(color-mix(in_oklab,currentColor_45%,transparent),color-mix(in_oklab,currentColor_45%,transparent))] bg-[length:45%_1.5px,100%_1.5px] bg-[position:-90%_100%,0_100%] bg-no-repeat pb-1 transition-[background-position] duration-0 hover:bg-[position:190%_100%,0_100%] hover:duration-700 ease-out motion-reduce:transition-none';

/**
 * On a phone the hall is behind the words, so they stand on a piece of night that fades out above and
 * below. On a wide page the stage darkens the side the words are on.
 */
export const WORDS =
  'relative isolate before:pointer-events-none before:absolute before:-inset-x-6 before:-top-20 before:-bottom-20 before:-z-10 before:bg-[color-mix(in_oklab,var(--night)_90%,transparent)] before:[mask-image:linear-gradient(transparent,#000_6rem,#000_calc(100%-5rem),transparent)] @3xl:before:-inset-x-10 @4xl:before:hidden';

/** The room above the words on a phone, where the hall can be seen. */
export const VIEW = '@max-4xl:pt-[52svh]';
/** The side of a wide page the words are on. */
export const COLUMN = {
  left: '@4xl:mr-auto @4xl:w-[min(45cqi,43rem)]',
  right: '@4xl:ml-auto @4xl:w-[min(45cqi,43rem)]',
} as const;
export type Side = keyof typeof COLUMN;
export const SIDES = 'mx-auto w-full max-w-[104rem] px-6 @3xl:px-10 @6xl:px-16';

/** Two sizes in which the longest word of a title still fits: beside its seal, and under it. */
export const getTitleFit = (text: string, letter: number): CSSProperties =>
  ({
    '--beside': fitLongestWord(text, letter, 41, 40),
    '--under': fitLongestWord(text, letter, 84, 40),
  }) as CSSProperties;

export const MESSAGE_LOOK: MessageLook = {
  label: `mb-4 block text-[2rem] ${TITLE}`,
  frame: 'mantle-frame bg-[color-mix(in_oklab,var(--night)_62%,transparent)] p-5 backdrop-blur-sm',
  message: 'min-h-20 text-[1.0625rem] leading-relaxed placeholder:text-current/65',
  send: 'rounded-none [clip-path:polygon(0.7rem_0,100%_0,100%_calc(100%-0.7rem),calc(100%-0.7rem)_100%,0_100%,0_0.7rem)]',
};

const CORNER = 'linear-gradient(var(--edge),var(--edge))';
const CORNERS = ['0 0', '100% 0', '0 100%', '100% 100%'];

/**
 * What classes cannot say. Titles are lit by the torch the visitor carries, which is their pointer.
 * A frame is four corners of gilt that grow towards each other while somebody writes in it.
 */
export const MANTLE_CSS = `
[data-torch] .mantle-title{color:transparent;background-image:radial-gradient(15rem circle at var(--torch-x,-20rem) var(--torch-y,-20rem),var(--light),transparent 72%),linear-gradient(var(--ash),var(--ash));background-attachment:fixed;-webkit-background-clip:text;background-clip:text;padding-block:.14em}
.mantle-frame{--edge:var(--gilt);background-image:${Array(8).fill(CORNER).join()};background-repeat:no-repeat;background-position:${[...CORNERS, ...CORNERS].join()};background-size:${[...Array(4).fill('1.6rem 1.5px'), ...Array(4).fill('1.5px 1.6rem')].join()};transition:background-size .7s cubic-bezier(.2,.8,.2,1)}
.mantle-frame:hover{background-size:${[...Array(4).fill('3.4rem 1.5px'), ...Array(4).fill('1.5px 3.4rem')].join()}}
.mantle-frame:focus-within{background-size:${[...Array(4).fill('50.5% 1.5px'), ...Array(4).fill('1.5px 50.5%')].join()}}
@media (prefers-reduced-motion:reduce){.mantle-frame{transition:none}}
`;
