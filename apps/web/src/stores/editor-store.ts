import type { PortfolioContent, TemplateId, Theme } from '@folix/schema';
import { createStore, type StoreApi } from 'zustand/vanilla';

/**
 * The editor's working copy of a portfolio, with undo and redo. One store per open editor,
 * created from the server's data when the editor mounts (never a module-level singleton, so
 * nothing leaks between pages or users).
 *
 * This is the one place server data is copied into client state on purpose: it is the
 * person's unsaved working draft. Autosave writes it back (docs/rules/02-architecture.md).
 */

/** Everything the editor changes and saves together. */
export type EditorDocument = {
  content: PortfolioContent;
  templateId: TemplateId;
  theme: Theme;
};

type EditorState = {
  document: EditorDocument;
  past: EditorDocument[];
  future: EditorDocument[];
  /** Whether locked text is outlined on the page. A view setting: not saved, not in undo. */
  isShowingLocks: boolean;
};

type EditorActions = {
  /** Applies a change to the whole document. A change that returns the same document is ignored. */
  change: (next: (current: EditorDocument) => EditorDocument) => void;
  /** Applies a pure content edit, such as `setText` or `addItem` from @folix/schema. */
  updateContent: (edit: (content: PortfolioContent) => PortfolioContent) => void;
  setTemplate: (templateId: TemplateId) => void;
  setTheme: (theme: Theme) => void;
  undo: () => void;
  redo: () => void;
  setShowingLocks: (isShowing: boolean) => void;
};

export type EditorStore = StoreApi<EditorState & EditorActions>;

const MAX_HISTORY = 50;

export function createEditorStore(initial: EditorDocument): EditorStore {
  return createStore<EditorState & EditorActions>()((set, get) => ({
    document: initial,
    past: [],
    future: [],
    isShowingLocks: false,

    change: (next) => {
      const { document, past } = get();
      const updated = next(document);
      if (updated === document) return;
      set({ document: updated, past: [...past.slice(-(MAX_HISTORY - 1)), document], future: [] });
    },

    updateContent: (edit) => {
      get().change((current) => {
        const content = edit(current.content);
        return content === current.content ? current : { ...current, content };
      });
    },

    setTemplate: (templateId) => {
      get().change((current) => (current.templateId === templateId ? current : { ...current, templateId }));
    },

    setTheme: (theme) => {
      get().change((current) => ({ ...current, theme }));
    },

    undo: () => {
      const { document, past, future } = get();
      const previous = past.at(-1);
      if (!previous) return;
      set({ document: previous, past: past.slice(0, -1), future: [document, ...future] });
    },

    redo: () => {
      const { document, past, future } = get();
      const [next, ...rest] = future;
      if (!next) return;
      set({ document: next, past: [...past, document], future: rest });
    },

    setShowingLocks: (isShowing) => set({ isShowingLocks: isShowing }),
  }));
}
