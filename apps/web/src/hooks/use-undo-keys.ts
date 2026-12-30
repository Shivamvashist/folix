'use client';

import { useEffect } from 'react';

import type { EditorStore } from '@/stores/editor-store';

/**
 * Ctrl or Cmd + Z undoes, with Shift (or Ctrl + Y) it redoes. Inside a text field the browser's own undo
 * applies to the words being typed, so the editor leaves it alone.
 */
export function useUndoKeys(store: EditorStore, isOn: boolean) {
  useEffect(() => {
    if (!isOn) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.matches('textarea, input:not([type="checkbox"], [type="radio"], [type="range"])'));
      if (isTyping) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        store.getState().undo();
      } else if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault();
        store.getState().redo();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [store, isOn]);
}
