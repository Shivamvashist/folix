'use client';

import type { ReportReason } from '@folix/db';
import { getTemplate, type MessageLine } from '@folix/templates';
import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { EDITING_UI } from '@/components/editor/editable-ui';
import { EditorStoreContext } from '@/components/editor/editor-context';
import { EditorNotice } from '@/components/editor/editor-notice';
import { EditorSidebar } from '@/components/editor/editor-sidebar';
import type { PreviewDevice } from '@/components/editor/device-toggle';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { PreviewDialog } from '@/components/editor/preview-dialog';
import { type SaveFailure, useAutosave } from '@/hooks/use-autosave';
import type { ActionErrorCode } from '@/lib/action-result';
import { cn } from '@/lib/utils';
import { saveDraftAction } from '@/server/portfolio/save-draft.action';
import { createEditorStore, type EditorDocument } from '@/stores/editor-store';

type EditorPortfolio = EditorDocument & {
  id: string;
  slug: string | null;
  isPublished: boolean;
  /** The live page is the same as the draft. */
  isUpToDate: boolean;
  isSearchHidden: boolean;
  acceptsMessages: boolean;
  /** Address changes the owner has left in the current window. */
  slugChangesLeft: number;
  /** Another page of this owner is taken down, so nothing can be published. */
  isPublishingBlocked: boolean;
  /** Set while an admin has the page taken down. */
  takedown: { reason: ReportReason | null; contactEmail: string | null } | null;
  updatedAt: string;
};

/** The message box stands in the page while editing, and sends nothing. */
const STILL_LINE: MessageLine = {
  send: () => Promise.resolve({ ok: false }),
  note: 'Visitors write to you here.',
};

/** The failures that need more than another try. */
const SAVE_REASONS: Partial<Record<ActionErrorCode, SaveFailure['reason']>> = {
  conflict: 'conflict',
  unauthenticated: 'signedOut',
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
  const isShowingLocks = useStore(store, (state) => state.isShowingLocks);
  const baseUpdatedAt = useRef(portfolio.updatedAt);
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [isPanelOpen, setPanelOpen] = useState(true);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [acceptsMessages, setAcceptsMessages] = useState(portfolio.acceptsMessages);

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
        reason: SAVE_REASONS[result.error.code] ?? ('error' as const),
        message: result.error.message,
      };
    },
    [mutateAsync],
  );

  const autosave = useAutosave({ value: document, save });
  const { flush } = autosave;
  // Publishing names the version it means, so a newer one from another tab never goes live unseen.
  const flushToVersion = useCallback(async () => ((await flush()) ? baseUpdatedAt.current : null), [flush]);

  // Ctrl or Cmd + Z undoes, with Shift (or Ctrl + Y) it redoes. Inside a text field the
  // browser's own undo applies to the words being typed, so the editor leaves it alone.
  useEffect(() => {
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
  }, [store]);

  const template = getTemplate(document.templateId);
  const ui = useMemo(
    () => ({ ...EDITING_UI, messages: acceptsMessages ? STILL_LINE : null }),
    [acceptsMessages],
  );

  return (
    <EditorStoreContext value={store}>
      {/* The font class covers the panel too: its font picker shows each font in its own letters. */}
      <div
        className={cn(
          'grid grid-cols-1 gap-5 lg:items-start',
          isPanelOpen && 'lg:grid-cols-[minmax(0,1fr)_21rem]',
          fontClassName,
        )}
      >
        <div className="order-2 min-w-0 lg:order-1">
          <EditorToolbar
            device={device}
            onDeviceChange={setDevice}
            isPanelOpen={isPanelOpen}
            onPanelToggle={() => setPanelOpen((open) => !open)}
            saveState={autosave.state}
            onPreview={() => setIsPreviewing(true)}
          />
          <div className={cn(device === 'phone' && 'rounded-[2.5rem] bg-muted px-4 py-8')}>
            <div
              data-show-locks={isShowingLocks || undefined}
              data-preview-device={device}
              className={cn(
                'overflow-clip border border-border shadow-soft [--page-top:4.75rem]',
                device === 'phone'
                  ? 'mx-auto w-full max-w-[24.375rem] rounded-[2rem] border-4 border-foreground'
                  : 'rounded-3xl',
              )}
            >
              <template.Component content={document.content} theme={document.theme} ui={ui} />
            </div>
          </div>
        </div>

        <EditorSidebar
          className={cn(
            'order-1 lg:sticky lg:top-24 lg:order-2 lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto lg:pb-2',
            !isPanelOpen && 'lg:hidden',
          )}
          portfolioId={portfolio.id}
          initialSlug={portfolio.slug}
          isInitiallyPublished={portfolio.isPublished}
          isInitiallyUpToDate={portfolio.isUpToDate}
          isInitiallySearchHidden={portfolio.isSearchHidden}
          acceptsMessages={acceptsMessages}
          onAcceptsMessagesChange={setAcceptsMessages}
          initialChangesLeft={portfolio.slugChangesLeft}
          isPublishingBlocked={portfolio.isPublishingBlocked}
          takedown={portfolio.takedown}
          saveState={autosave.state}
          onFlush={flushToVersion}
          onPreview={() => setIsPreviewing(true)}
        />
      </div>
      <EditorNotice saveState={autosave.state} saveMessage={autosave.message} onRetry={() => void flush()} />
      {isPreviewing ? (
        <PreviewDialog
          portfolioId={portfolio.id}
          onFlush={autosave.flush}
          onClose={() => setIsPreviewing(false)}
        />
      ) : null}
    </EditorStoreContext>
  );
}
