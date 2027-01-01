import { WAITLIST_FORM_ID } from '@/config/routes';

/**
 * Somebody wants to join: the cursor waits in the first field. Not on a touch screen, where the keyboard
 * would cover what they came to see.
 */
export function focusWaitlist() {
  if (!matchMedia('(pointer: fine)').matches) return;
  document
    .getElementById(WAITLIST_FORM_ID)
    ?.querySelector<HTMLElement>('input[name=name]')
    ?.focus({ preventScroll: true });
}
