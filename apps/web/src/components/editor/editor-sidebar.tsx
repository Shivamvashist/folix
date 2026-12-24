'use client';

import type { ReportReason } from '@folix/db';
import { Redo2, Undo2 } from 'lucide-react';
import { type KeyboardEvent, useState } from 'react';

import { ContentPanel } from '@/components/editor/content-panel';
import { DesignPanel } from '@/components/editor/design-panel';
import { useEditorStore } from '@/components/editor/editor-context';
import { MessageSetting } from '@/components/editor/message-setting';
import { PreviewButton } from '@/components/editor/preview-button';
import { PublishPanel } from '@/components/editor/publish-panel';
import { TakedownNotice } from '@/components/editor/takedown-notice';
import { Button } from '@/components/ui/button';
import type { SaveState } from '@/hooks/use-autosave';
import { cn } from '@/lib/utils';

type EditorSidebarProps = {
  className?: string;
  portfolioId: string;
  initialSlug: string | null;
  isInitiallyPublished: boolean;
  isInitiallyUpToDate: boolean;
  isInitiallySearchHidden: boolean;
  initialAcceptsMessages: boolean;
  initialChangesLeft: number;
  /** Set while an admin has the page taken down. */
  takedown: { reason: ReportReason | null; contactEmail: string | null } | null;
  saveState: SaveState;
  saveMessage: string | null;
  onFlush: () => Promise<boolean>;
  onPreview: () => void;
};

const SAVE_LABELS: Record<SaveState, string> = {
  saved: 'Saved',
  unsaved: 'Unsaved',
  saving: 'Saving',
  error: 'Not saved',
  conflict: 'Conflict',
};

const TABS = [
  { id: 'design', label: 'Design' },
  { id: 'content', label: 'Content' },
  { id: 'publish', label: 'Publish' },
] as const;

type TabId = (typeof TABS)[number]['id'];

/**
 * The editor's side panel: save status, undo and preview on top, then three tabs. Every tab stays
 * mounted and is only hidden, so a half typed address in Publish survives a look at Design.
 */
export function EditorSidebar({
  className,
  portfolioId,
  initialSlug,
  isInitiallyPublished,
  isInitiallyUpToDate,
  isInitiallySearchHidden,
  initialAcceptsMessages,
  initialChangesLeft,
  takedown,
  saveState,
  saveMessage,
  onFlush,
  onPreview,
}: EditorSidebarProps) {
  const ownerName = useEditorStore((state) => state.document.content.basics.name);
  const canUndo = useEditorStore((state) => state.past.length > 0);
  const canRedo = useEditorStore((state) => state.future.length > 0);
  // Actions never change identity, so selecting them causes no re-renders.
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  // A page that was taken down opens on the reason, not on colours.
  const [tab, setTab] = useState<TabId>(takedown ? 'publish' : 'design');
  const isTroubled = saveState === 'error' || saveState === 'conflict';

  // Arrow keys move between tabs, as the tabs pattern expects.
  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = TABS.findIndex((item) => item.id === tab);
    const next = TABS[(index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    if (!next) return;
    setTab(next.id);
    document.getElementById(`editor-tab-${next.id}`)?.focus();
  }

  return (
    <aside aria-label="Portfolio settings" className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-border bg-card py-2 pr-2 pl-5">
        <p role="status" className={cn('flex items-center gap-2 text-sm', isTroubled && 'text-destructive')}>
          <span
            aria-hidden="true"
            className={cn(
              'size-2 rounded-full',
              saveState === 'saved' && 'bg-success',
              (saveState === 'unsaved' || saveState === 'saving') && 'animate-pulse bg-muted-foreground',
              isTroubled && 'bg-destructive',
            )}
          />
          {SAVE_LABELS[saveState]}
        </p>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 aria-hidden="true" />
          </Button>
          <PreviewButton onClick={onPreview} className="ml-1.5 h-9" />
        </div>
      </div>
      {isTroubled && saveMessage ? (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {saveMessage}
        </p>
      ) : null}

      <div
        role="tablist"
        aria-label="Settings"
        onKeyDown={handleTabKey}
        className="grid grid-cols-3 gap-1 rounded-full border border-border bg-card p-1"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            id={`editor-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`editor-panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)}
            className={cn(
              'h-9 rounded-full text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              tab === item.id
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        id="editor-panel-design"
        role="tabpanel"
        aria-labelledby="editor-tab-design"
        hidden={tab !== 'design'}
      >
        <DesignPanel />
      </div>
      <div
        id="editor-panel-content"
        role="tabpanel"
        aria-labelledby="editor-tab-content"
        hidden={tab !== 'content'}
      >
        <ContentPanel />
      </div>
      <div
        id="editor-panel-publish"
        role="tabpanel"
        aria-labelledby="editor-tab-publish"
        hidden={tab !== 'publish'}
        className="space-y-3"
      >
        {takedown ? (
          <TakedownNotice portfolioId={portfolioId} {...takedown} />
        ) : (
          <>
            <PublishPanel
              portfolioId={portfolioId}
              initialSlug={initialSlug}
              isInitiallyPublished={isInitiallyPublished}
              isInitiallyUpToDate={isInitiallyUpToDate}
              isInitiallySearchHidden={isInitiallySearchHidden}
              initialChangesLeft={initialChangesLeft}
              ownerName={ownerName}
              hasUnsavedChanges={saveState !== 'saved'}
              onFlush={onFlush}
            />
            <MessageSetting portfolioId={portfolioId} initialAcceptsMessages={initialAcceptsMessages} />
          </>
        )}
      </div>
    </aside>
  );
}
