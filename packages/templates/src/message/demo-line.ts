import type { MessageLine } from '../types';

/** A line that leads nowhere, for examples: every message "arrives". */
export const DEMO_LINE: MessageLine = {
  send: () => Promise.resolve({ ok: true }),
  note: 'This is an example, so nothing is sent.',
};
