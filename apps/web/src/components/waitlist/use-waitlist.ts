import {
  findWaitlistErrors,
  type WaitlistDraft,
  type WaitlistErrors,
  type WaitlistField,
} from '@folix/schema';
import { useState } from 'react';

import { ROUTES } from '@/config/routes';
import { WAITLIST } from '@/content/waitlist';
import type { ActionResult } from '@/lib/action-result';

const EMPTY: WaitlistDraft = { name: '', email: '', price: null, feedback: '' };
const PATIENCE_MS = 20_000;

type Status = { name: 'writing'; failure: string | null } | { name: 'sending' } | { name: 'joined' };

/**
 * What somebody writes on the waitlist form, and sending it. Joining twice is harmless, so a try that
 * may or may not have arrived can simply be made again.
 */
export function useWaitlist() {
  const [draft, setDraft] = useState(EMPTY);
  const [trap, setTrap] = useState('');
  /** Fields that were left, or that were asked for by sending too early. Only these show a mistake. */
  const [checked, setChecked] = useState<ReadonlySet<WaitlistField>>(new Set());
  const [refused, setRefused] = useState<WaitlistErrors>({});
  const [status, setStatus] = useState<Status>({ name: 'writing', failure: null });
  const errors = findWaitlistErrors(draft);

  function write(change: Partial<WaitlistDraft>) {
    setDraft((current) => ({ ...current, ...change }));
    setRefused({});
    setStatus((current) => (current.name === 'writing' ? { name: 'writing', failure: null } : current));
  }

  function check(...fields: WaitlistField[]) {
    setChecked((current) => new Set([...current, ...fields]));
  }

  /**
   * Returns whether the person is on the list now. A yes takes at least `showFor` milliseconds, so the
   * machine is seen working. Bad news never waits for that.
   */
  async function send(showFor: number): Promise<boolean> {
    const shown = new Promise((resolve) => setTimeout(resolve, showFor));
    setStatus({ name: 'sending' });
    try {
      const response = await fetch(ROUTES.api.waitlist, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, trap }),
        signal: AbortSignal.timeout(PATIENCE_MS),
      });
      const result = (await response.json()) as ActionResult;
      if (result.ok) {
        await shown;
        setStatus({ name: 'joined' });
        return true;
      }
      const { fieldErrors = {}, message } = result.error;
      setRefused({ name: fieldErrors.name?.[0], email: fieldErrors.email?.[0] });
      setStatus({ name: 'writing', failure: message });
    } catch {
      setStatus({ name: 'writing', failure: WAITLIST.form.offline });
    }
    return false;
  }

  function startOver() {
    setDraft({ ...EMPTY, name: draft.name });
    setChecked(new Set());
    setStatus({ name: 'writing', failure: null });
  }

  return {
    draft,
    write,
    trap,
    setTrap,
    check,
    errors,
    /** The mistake to show under a field. */
    errorOf: (field: WaitlistField) => refused[field] ?? (checked.has(field) ? errors[field] : undefined),
    isReady: Object.keys(errors).length === 0,
    isSending: status.name === 'sending',
    hasJoined: status.name === 'joined',
    failure: status.name === 'writing' ? status.failure : null,
    send,
    startOver,
  };
}
