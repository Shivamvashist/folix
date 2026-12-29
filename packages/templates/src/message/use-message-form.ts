'use client';

import { findMessageErrors, type MessageDraft, type MessageErrors, type MessageField } from '@folix/schema';
import { useEffect, useRef, useState } from 'react';

import type { MessageLine, MessageResult } from '../types';

/**
 * `sent` is the moment the message has arrived and the button says so. `done` follows, when the
 * form makes room for a thank you.
 */
export type MessageState = 'idle' | 'sending' | 'sent' | 'failed' | 'done';

/** What went out last, and when. */
export type Parcel = { draft: MessageDraft; at: Date };

/** Long enough to see the button work, short enough not to wait for it. */
const AT_LEAST_MS = 900;
const SAY_SENT_MS = 1700;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function deliver(line: MessageLine, draft: MessageDraft): Promise<MessageResult> {
  try {
    return await line.send(draft);
  } catch {
    return { ok: false, failure: 'The message did not send. Check your connection and try again.' };
  }
}

/** Sending one message: what is wrong with it, where it has got to, and never twice. */
export function useMessageForm(line: MessageLine, onSent?: () => void) {
  const [state, setState] = useState<MessageState>('idle');
  const [errors, setErrors] = useState<MessageErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [parcel, setParcel] = useState<Parcel | null>(null);
  /** Counts the times the answer was no, so a button can shake its head each time. */
  const [refusals, setRefusals] = useState(0);
  // State arrives a render later. Two presses in a row must not both get through.
  const isBusy = useRef(false);

  useEffect(() => {
    if (state !== 'sent') return;
    const timer = setTimeout(() => setState('done'), SAY_SENT_MS);
    return () => clearTimeout(timer);
  }, [state]);

  function refuse(found: MessageErrors): MessageField | null {
    setErrors(found);
    setRefusals((count) => count + 1);
    return ORDER.find((field) => found[field]) ?? null;
  }

  /** Resolves with the first field to correct, or null when there is none. */
  async function submit(draft: MessageDraft): Promise<MessageField | null> {
    if (isBusy.current) return null;
    const found = findMessageErrors(draft);
    setFailure(null);
    if (Object.keys(found).length > 0) return refuse(found);

    isBusy.current = true;
    setErrors({});
    setParcel({ draft, at: new Date() });
    setState('sending');
    const [result] = await Promise.all([deliver(line, draft), pause(AT_LEAST_MS)]);
    if (result.ok) {
      setState('sent');
      onSent?.();
      return null;
    }
    isBusy.current = false;
    setState('failed');
    setFailure(result.failure ?? null);
    return refuse(result.errors ?? {});
  }

  /** While somebody corrects a field its complaint goes. It can come back only on sending. */
  function clearError(field: MessageField) {
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }

  function startAgain() {
    isBusy.current = false;
    setErrors({});
    setFailure(null);
    setRefusals(0);
    setState('idle');
  }

  return { state, errors, failure, parcel, refusals, submit, clearError, startAgain };
}

/** From the top of the form down. */
const ORDER: readonly MessageField[] = ['body', 'name', 'email'];
