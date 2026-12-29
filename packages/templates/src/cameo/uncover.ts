import type { FocusEvent } from 'react';

/**
 * Parts of this page lie on top of others while it scrolls. The browser believes that a covered
 * link is in view, so when one gets the focus this scrolls to the place where it can be seen.
 */
export function uncover(event: FocusEvent<HTMLElement>, anchorId: string) {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
  // A field was just pressed or tabbed to in a form that is in view already.
  if (target.closest('form')) return;
  const box = target.getBoundingClientRect();
  const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  if (top && (target.contains(top) || top.contains(target))) return;
  document.getElementById(anchorId)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  // The end of something taller than the window is further down.
  target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}
