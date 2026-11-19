'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';

type SaveOutcome = { ok: true } | { ok: false; isConflict: boolean; message: string };

type UseAutosaveOptions<TValue> = {
  /** The value to save. A new object identity means "changed". */
  value: TValue;
  /** Performs the save. Called with the latest value, never two at once. */
  save: (value: TValue) => Promise<SaveOutcome>;
  /** Milliseconds of quiet before saving. */
  delay?: number;
};

type UseAutosaveResult = {
  state: SaveState;
  message: string | null;
  /** Saves now if there is anything to save, and resolves when the page is saved. */
  flush: () => Promise<boolean>;
};

/**
 * Saves a value shortly after it stops changing. Saves never overlap: a change made during a
 * save is saved straight after it. After a conflict it stops, because saving again would
 * overwrite someone else's work.
 */
export function useAutosave<TValue>({
  value,
  save,
  delay = 900,
}: UseAutosaveOptions<TValue>): UseAutosaveResult {
  const [state, setState] = useState<SaveState>('saved');
  const [message, setMessage] = useState<string | null>(null);

  const latest = useRef(value);
  const saved = useRef(value);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const isBlocked = useRef(false);
  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const run = useCallback(async (): Promise<boolean> => {
    // Wait for any save already running. Re-check after each wait: another caller may have
    // started a new save in the meantime.
    while (inFlight.current) await inFlight.current;

    // Keep saving until what is saved matches what is on screen, so a change made during a
    // save is saved straight after it.
    while (latest.current !== saved.current) {
      if (isBlocked.current) return false;
      const attempt = latest.current;
      setState('saving');
      const promise = saveRef.current(attempt).then(
        (outcome) => {
          if (outcome.ok) {
            saved.current = attempt;
            setMessage(null);
            setState(latest.current === attempt ? 'saved' : 'unsaved');
            return true;
          }
          isBlocked.current = outcome.isConflict;
          setMessage(outcome.message);
          setState(outcome.isConflict ? 'conflict' : 'error');
          return false;
        },
        () => {
          setMessage('Could not save. Check your connection.');
          setState('error');
          return false;
        },
      );
      inFlight.current = promise;
      const isSaved = await promise;
      inFlight.current = null;
      if (!isSaved) return false;
    }
    return !isBlocked.current;
  }, []);

  useEffect(() => {
    latest.current = value;
    if (value === saved.current || isBlocked.current) return;
    setState((current) => (current === 'saving' ? current : 'unsaved'));
    const timer = setTimeout(() => void run(), delay);
    return () => clearTimeout(timer);
  }, [value, delay, run]);

  // Warn before the tab closes with unsaved work.
  useEffect(() => {
    if (state === 'saved') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [state]);

  return { state, message, flush: run };
}
