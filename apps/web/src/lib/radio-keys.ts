import type { KeyboardEvent } from 'react';

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Arrow keys for a group of buttons with `role="radio"`: they move to the next choice and take
 * it, as native radio buttons do. Put it on the group, and give the taken choice `tabIndex={0}`
 * and the others `-1`, so Tab passes the group in one step.
 */
export function moveInRadioGroup(event: KeyboardEvent<HTMLElement>) {
  const step = STEPS[event.key];
  if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
  const choices = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled)')];
  const index = choices.indexOf(event.target as HTMLElement);
  if (index === -1) return;
  event.preventDefault();
  const next = choices[(index + step + choices.length) % choices.length];
  next?.focus();
  next?.click();
}
