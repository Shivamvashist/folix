'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error' | 'signedOut' | 'conflict';

/** Why a save did not work. `conflict` ends saving: once more would overwrite someone's work. */
export type SaveFailure = { reason: 'error' | 'signedOut' | 'conflict'; message: string };

type SaveOutcome = { ok: true } | ({ ok: false } & SaveFailure);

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

const OFFLINE: SaveFailure = { reason: 'error', message: 'Could not save. Check your connection.' };

/**
 * Saves a value shortly after it stops changing, and at once when the page is left or hidden.
 * Saves never overlap: a change made during a save is saved straight after it. After a conflict
 * it stops, because saving again would overwrite someone else's work.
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
      const fail = (failure: SaveFailure) => {
        isBlocked.current = failure.reason === 'conflict';
        setMessage(failure.message);
        setState(failure.reason);
        return false;
      };
      // Without a connection a save would hang rather than fail. `online` below tries again.
      if (!navigator.onLine) return fail(OFFLINE);
      setState('saving');
      const promise = saveRef.current(attempt).then(
        (outcome) => {
          if (!outcome.ok) return fail(outcome);
          saved.current = attempt;
          setMessage(null);
          setState(latest.current === attempt ? 'saved' : 'unsaved');
          return true;
        },
        () => fail(OFFLINE),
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
    if (isBlocked.current) return;
    if (value === saved.current) {
      // Undone back to what is stored: there is nothing left to save.
      setState((current) => (current === 'saving' ? current : 'saved'));
      return;
    }
    setState((current) => (current === 'saving' ? current : 'unsaved'));
    const timer = setTimeout(() => void run(), delay);
    return () => clearTimeout(timer);
  }, [value, delay, run]);

  // Leaving the editor, switching to another tab or app, and coming back online all save now
  // instead of waiting out the delay.
  useEffect(() => {
    const saveNow = () => void run();
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    // One that was under way goes on when the connection is back: until then, say it is stuck.
    const handleOffline = () => {
      if (!inFlight.current) return;
      setMessage(OFFLINE.message);
      setState('error');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('pagehide', saveNow);
    window.addEventListener('online', saveNow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('pagehide', saveNow);
      window.removeEventListener('online', saveNow);
      saveNow();
    };
  }, [run]);

  // Warn before the tab closes with unsaved work.
  useEffect(() => {
    if (state === 'saved') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [state]);

  return { state, message, flush: run };
}
