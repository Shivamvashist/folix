'use client';

import type { ReportReason } from '@folix/db';
import { Redo2, Undo2 } from 'lucide-react';
import { type KeyboardEvent, useRef, useState } from 'react';

import { ContentPanel } from '@/components/editor/content-panel';
import { DesignPanel } from '@/components/editor/design-panel';
import { useEditorStore } from '@/components/editor/editor-context';
import { MessageSetting } from '@/components/editor/message-setting';
import { PreviewButton } from '@/components/editor/preview-button';
import { PublishPanel } from '@/components/editor/publish-panel';
import { SaveStatus } from '@/components/editor/save-status';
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
  acceptsMessages: boolean;
  onAcceptsMessagesChange: (accepts: boolean) => void;
  initialChangesLeft: number;
  /** Another page of this owner is taken down, so nothing can be published. */
  isPublishingBlocked: boolean;
  /** Set while an admin has the page taken down. */
  takedown: { reason: ReportReason | null; contactEmail: string | null } | null;
  saveState: SaveState;
  /** Saves the draft now. Resolves with the saved version, or null when it did not save. */
  onFlush: () => Promise<string | null>;
  onPreview: () => void;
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
 *
 * On wide screens it is as tall as the window below the header and scrolls by itself: the page
 * beside it stays where it is, the status and the tabs stay in reach, and the space at the end lets
 * the last setting come up to the middle.
 */
export function EditorSidebar({
  className,
  portfolioId,
  initialSlug,
  isInitiallyPublished,
  isInitiallyUpToDate,
  isInitiallySearchHidden,
  acceptsMessages,
  onAcceptsMessagesChange,
  initialChangesLeft,
  isPublishingBlocked,
  takedown,
  saveState,
  onFlush,
  onPreview,
}: EditorSidebarProps) {
  const ownerName = useEditorStore((state) => state.document.content.basics.name);
  const canUndo = useEditorStore((state) => state.past.length > 0);
  const canRedo = useEditorStore((state) => state.future.length > 0);
  // Actions never change identity, so selecting them causes no re-renders.
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const panel = useRef<HTMLElement>(null);
  // A page that was taken down opens on the reason, not on colours.
  const [tab, setTab] = useState<TabId>(takedown ? 'publish' : 'design');

  /** Each tab starts at its top, not where the last one was left. */
  function openTab(id: TabId) {
    setTab(id);
    panel.current?.scrollTo({ top: 0 });
  }

  // Arrow keys move between tabs, as the tabs pattern expects.
  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = TABS.findIndex((item) => item.id === tab);
    const next = TABS[(index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    if (!next) return;
    openTab(next.id);
    document.getElementById(`editor-tab-${next.id}`)?.focus();
  }

  return (
    <aside
      ref={panel}
      aria-label="Portfolio settings"
      className={cn(
        // The side margin gives focus rings room: a scrolling box cuts off what sticks out.
        // The scroll padding is the height of the fixed part: a focused field stops below the tabs.
        'lg:sticky lg:top-22 lg:-mx-1.5 lg:h-[calc(100svh-6.5rem)] lg:scroll-pt-34 lg:scrollbar-thin lg:overflow-y-auto lg:overscroll-contain lg:px-1.5',
        className,
      )}
    >
      <div className="space-y-3 bg-background pb-3 lg:sticky lg:top-0 lg:z-10">
        <div className="flex items-center justify-between gap-3 rounded-3xl border border-border bg-card py-2 pr-2 pl-5">
          <SaveStatus state={saveState} />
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
              onClick={() => openTab(item.id)}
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
      </div>

      {/* Always a little taller than the panel, so the wheel never moves the page behind it. */}
      <div className="lg:min-h-full lg:pb-[45svh]">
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
            <TakedownNotice {...takedown} />
          ) : (
            <>
              <PublishPanel
                portfolioId={portfolioId}
                initialSlug={initialSlug}
                isInitiallyPublished={isInitiallyPublished}
                isInitiallyUpToDate={isInitiallyUpToDate}
                isInitiallySearchHidden={isInitiallySearchHidden}
                initialChangesLeft={initialChangesLeft}
                isPublishingBlocked={isPublishingBlocked}
                ownerName={ownerName}
                hasUnsavedChanges={saveState !== 'saved'}
                onFlush={onFlush}
              />
              <MessageSetting
                portfolioId={portfolioId}
                accepts={acceptsMessages}
                onChange={onAcceptsMessagesChange}
              />
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
