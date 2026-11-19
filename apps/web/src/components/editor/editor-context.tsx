'use client';

import { createContext, use } from 'react';
import { useStore } from 'zustand';

import type { EditorStore } from '@/stores/editor-store';

export const EditorStoreContext = createContext<EditorStore | null>(null);

type EditorStoreState = ReturnType<EditorStore['getState']>;

/**
 * Reads from the editor store of the editor this component sits in. Pass a selector that picks
 * only what the component needs, so it re-renders only when that changes.
 */
export function useEditorStore<TSelected>(selector: (state: EditorStoreState) => TSelected): TSelected {
  const store = use(EditorStoreContext);
  if (!store) throw new Error('useEditorStore must be used inside the portfolio editor.');
  return useStore(store, selector);
}
