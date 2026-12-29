import type { MessageLook } from '../message/look';

/**
 * Alcove's tokens: one chalk wall that everything is carved from or set on. The wall colour
 * and the two shadows come from the sun (sunlight.tsx) as CSS variables, so moving the sun
 * relights the whole page. Colour is the owner's accent, mixed into the wall like pigment.
 */

export const INK = 'text-[oklch(0.27_0.025_50)]';
export const MUTED = 'text-[oklch(0.45_0.025_50)]';
/** A piece set on the wall: lighter than it, with a cast shadow. */
export const RAISED = 'bg-(--lit) shadow-(--raise)';
/** A hollow cut into the wall: darker than it, shaded on the sunny side. */
export const CARVED = 'bg-(--hollow) shadow-(--carve)';
export const TITLE = 'font-alcove font-semibold tracking-[-0.025em]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[oklch(0.27_0.025_50)]';

const SHADE = 'oklch(0.36 0.05 45';

/** Shadows written in terms of the sun: `--lx` is its side (-1 to 1), `--ly` how long shadows are. */
export const LIGHT_VARIABLES = {
  '--lit': 'color-mix(in oklch, var(--wall), white 55%)',
  '--hollow': 'color-mix(in oklch, var(--wall), oklch(0.7 0.05 55) 22%)',
  '--raise': [
    `calc(var(--lx) * 2px) 2px 4px ${SHADE} / 0.1)`,
    `calc(var(--lx) * 16px) calc(var(--ly) * 14px) 28px ${SHADE} / 0.15)`,
    'inset calc(var(--lx) * 1.5px) 1.5px 0 oklch(1 0 0 / 0.75)',
  ].join(', '),
  '--carve': [
    `inset calc(var(--lx) * 14px) calc(var(--ly) * 13px) 24px ${SHADE} / 0.24)`,
    `inset calc(var(--lx) * 3px) 3px 6px ${SHADE} / 0.18)`,
    'calc(var(--lx) * 1px) 1.5px 0 oklch(1 0 0 / 0.7)',
  ].join(', '),
} as const;

/** The owner's accent mixed into the wall, as pigment in plaster. `amount` is a percentage. */
export function pigment(amount: number): string {
  return `color-mix(in oklab, var(--wall), var(--t-accent) ${amount}%)`;
}

/** The message box: a shelf cut into the wall. */
export const MESSAGE_LOOK: MessageLook = {
  label: `mb-4 block text-xl ${TITLE}`,
  frame: `rounded-[1.75rem] p-5 ${CARVED}`,
  message: 'min-h-20 px-1 text-lg leading-relaxed placeholder:text-current/75',
  field: 'border-b border-current/50 text-base focus:border-current focus:shadow-[0_1px_0_0_currentColor]',
  small: `text-sm ${MUTED}`,
  send: 'rounded-2xl',
};
