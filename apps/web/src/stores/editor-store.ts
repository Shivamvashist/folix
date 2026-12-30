import { DEFAULT_TEMPLATE_ID, type PortfolioContent, type TemplateId, type Theme } from '@folix/schema';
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
  /** The field being typed in. Every key it takes is one step back in undo, not one each. */
  typingPath: string | null;
  /** What of the text being typed will not be kept. Shown until it is put right. */
  notice: string | null;
  /** Where the page is public, or null while it is not. */
  liveSlug: string | null;
  /** The exact document visitors see, when known. Undoing back to it counts as up to date again. */
  liveDocument: EditorDocument | null;
};

type EditorActions = {
  /** Applies a change to the whole document. A change that returns the same document is ignored. */
  change: (next: (current: EditorDocument) => EditorDocument) => void;
  /** Applies a pure content edit, such as `setText` or `addItem` from @folix/schema. */
  updateContent: (edit: (content: PortfolioContent) => PortfolioContent) => void;
  /** Applies what has been typed into one field so far. */
  type: (path: string, edit: (content: PortfolioContent) => PortfolioContent) => void;
  /** Ends typing in a field. `keep: false` puts back what was there, as if nothing was typed. */
  endTyping: (path: string, options: { keep: boolean }) => void;
  /** After publishing: this document is what visitors see now. */
  setLive: (slug: string | null, document: EditorDocument | null) => void;
  setNotice: (notice: string | null) => void;
  setTemplate: (templateId: TemplateId) => void;
  setTheme: (theme: Theme) => void;
  /** Takes templates that are switched off out of the page and its history. */
  dropTemplates: (off: readonly TemplateId[]) => void;
  /** Saves the page as it is, although nothing in it was changed. */
  touch: () => void;
  undo: () => void;
  redo: () => void;
  setShowingLocks: (isShowing: boolean) => void;
};

export type EditorStore = StoreApi<EditorState & EditorActions>;

const MAX_HISTORY = 50;

type LiveStart = {
  slug: string | null;
  /** The live page is the same as the draft. */
  isUpToDate: boolean;
};

export function createEditorStore(
  initial: EditorDocument,
  live: LiveStart = { slug: null, isUpToDate: false },
): EditorStore {
  return createStore<EditorState & EditorActions>()((set, get) => ({
    document: initial,
    past: [],
    future: [],
    isShowingLocks: false,
    typingPath: null,
    notice: null,
    liveSlug: live.slug,
    liveDocument: live.slug !== null && live.isUpToDate ? initial : null,

    change: (next) => {
      const { document, past } = get();
      const updated = next(document);
      if (updated === document) return;
      set({
        document: updated,
        past: [...past.slice(-(MAX_HISTORY - 1)), document],
        future: [],
        typingPath: null,
      });
    },

    updateContent: (edit) => {
      get().change((current) => {
        const content = edit(current.content);
        return content === current.content ? current : { ...current, content };
      });
    },

    type: (path, edit) => {
      const { document, typingPath } = get();
      if (typingPath !== path) {
        get().updateContent(edit);
        if (get().document !== document) set({ typingPath: path });
        return;
      }
      const content = edit(document.content);
      if (content !== document.content) set({ document: { ...document, content } });
    },

    endTyping: (path, { keep }) => {
      const { past, typingPath } = get();
      if (typingPath !== path) return;
      const before = past.at(-1);
      set({
        typingPath: null,
        ...(!keep && before ? { document: before, past: past.slice(0, -1) } : {}),
      });
    },

    setLive: (liveSlug, liveDocument) => set({ liveSlug, liveDocument }),

    setNotice: (notice) => set({ notice }),

    setTemplate: (templateId) => {
      get().change((current) => (current.templateId === templateId ? current : { ...current, templateId }));
    },

    setTheme: (theme) => {
      // The same choice again is not a change, so it is not a step in undo either.
      get().change((current) =>
        JSON.stringify(current.theme) === JSON.stringify(theme) ? current : { ...current, theme },
      );
    },

    dropTemplates: (off) => {
      const { document, past, future } = get();
      const drop = (page: EditorDocument) =>
        off.includes(page.templateId) ? { ...page, templateId: DEFAULT_TEMPLATE_ID } : page;
      if (![document, ...past, ...future].some((page) => off.includes(page.templateId))) return;
      set({ document: drop(document), past: past.map(drop), future: future.map(drop) });
    },

    touch: () => set({ document: { ...get().document } }),

    undo: () => {
      const { document, past, future } = get();
      const previous = past.at(-1);
      if (!previous) return;
      set({ document: previous, past: past.slice(0, -1), future: [document, ...future], typingPath: null });
    },

    redo: () => {
      const { document, past, future } = get();
      const [next, ...rest] = future;
      if (!next) return;
      set({ document: next, past: [...past, document], future: rest, typingPath: null });
    },

    setShowingLocks: (isShowing) => set({ isShowingLocks: isShowing }),
  }));
}
