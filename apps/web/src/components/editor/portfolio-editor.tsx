'use client';

import { getTemplate } from '@folix/templates';
import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { EDITING_UI } from '@/components/editor/editable-ui';
import { EditorStoreContext } from '@/components/editor/editor-context';
import { EditorSidebar } from '@/components/editor/editor-sidebar';
import { useAutosave } from '@/hooks/use-autosave';
import { saveDraftAction } from '@/server/portfolio/save-draft.action';
import { createEditorStore, type EditorDocument } from '@/stores/editor-store';

export type EditorPortfolio = EditorDocument & {
  id: string;
  slug: string | null;
  isPublished: boolean;
  updatedAt: string;
};

type PortfolioEditorProps = {
  portfolio: EditorPortfolio;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
};

/**
 * The editor: the real portfolio on the left, edited in place, and a panel of settings on the
 * right. Both read one store, so a change in either shows in both at once. Everything
 * autosaves as a draft. The public page only changes when the owner publishes.
 */
export function PortfolioEditor({ portfolio, fontClassName }: PortfolioEditorProps) {
  // One store per open editor, made once from the server's data.
  const [store] = useState(() =>
    createEditorStore({
      content: portfolio.content,
      templateId: portfolio.templateId,
      theme: portfolio.theme,
    }),
  );
  const document = useStore(store, (state) => state.document);
  const baseUpdatedAt = useRef(portfolio.updatedAt);

  const saveMutation = useMutation({
    mutationKey: ['portfolio', portfolio.id, 'save-draft'],
    mutationFn: (value: EditorDocument) =>
      saveDraftAction({ portfolioId: portfolio.id, baseUpdatedAt: baseUpdatedAt.current, ...value }),
  });

  const { mutateAsync } = saveMutation;
  const save = useCallback(
    async (value: EditorDocument) => {
      const result = await mutateAsync(value);
      if (result.ok) {
        baseUpdatedAt.current = result.data.updatedAt;
        return { ok: true as const };
      }
      return {
        ok: false as const,
        isConflict: result.error.code === 'conflict',
        message: result.error.message,
      };
    },
    [mutateAsync],
  );

  const autosave = useAutosave({ value: document, save });

  // Ctrl or Cmd + Z undoes, with Shift (or Ctrl + Y) it redoes. Inside a text field the
  // browser's own undo applies to the words being typed, so the editor leaves it alone.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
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
  }, [store]);

  const template = getTemplate(document.templateId);

  return (
    <EditorStoreContext value={store}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <div className="order-2 min-w-0 lg:order-1">
          <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
            Click any text to edit it. Hover a project, role or point to move or remove it.
          </p>
          <div className={`overflow-hidden rounded-3xl border border-border shadow-soft ${fontClassName}`}>
            <template.Component content={document.content} theme={document.theme} ui={EDITING_UI} />
          </div>
        </div>

        <EditorSidebar
          className="order-1 lg:sticky lg:top-24 lg:order-2"
          portfolioId={portfolio.id}
          initialSlug={portfolio.slug}
          isInitiallyPublished={portfolio.isPublished}
          saveState={autosave.state}
          saveMessage={autosave.message}
          onFlush={autosave.flush}
        />
      </div>
    </EditorStoreContext>
  );
}
