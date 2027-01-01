'use client';

import type { ReportReason } from '@folix/db';
import { Check, Redo2, Undo2 } from 'lucide-react';
import { type KeyboardEvent, useRef } from 'react';

import { ContentPanel } from '@/components/editor/content-panel';
import { DesignPanel } from '@/components/editor/design-panel';
import { useEditorStore } from '@/components/editor/editor-context';
import { LiveNote } from '@/components/editor/live-note';
import { MessageSetting } from '@/components/editor/message-setting';
import { PreviewButton } from '@/components/editor/preview-button';
import { PublishPanel } from '@/components/editor/publish-panel';
import { SaveStatus } from '@/components/editor/save-status';
import { TakedownNotice } from '@/components/editor/takedown-notice';
import { UnpublishedDot } from '@/components/shared/unpublished-dot';
import { Button } from '@/components/ui/button';
import type { SaveState } from '@/hooks/use-autosave';
import type { Dock } from '@/hooks/use-dock';
import type { LivePage } from '@/hooks/use-live-page';
import { cn } from '@/lib/utils';

type EditorSidebarProps = {
  dock: Dock;
  /** False while the page is only looked at. */
  isEditing: boolean;
  tab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  /** Whether the list of templates is open in the Design tab. */
  isChoosingTemplate: boolean;
  onChoosingTemplateChange: (isChoosing: boolean) => void;
  /** Back to looking at the page. */
  onDone: () => void;
  portfolioId: string;
  initialSlug: string | null;
  suggestedSlug: string;
  /** Null while the page is not public. */
  livePage: LivePage | null;
  autoPublishes: boolean;
  onAutoPublishesChange: (autoPublishes: boolean) => void;
  isInitiallySearchHidden: boolean;
  initialHidesBadge: boolean;
  /** Set while the template needs a pass that is not there. */
  onNeedsPass: (() => void) | null;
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

export type EditorTab = (typeof TABS)[number]['id'];

/** For what is below the tabs: nothing of it shows at the edge of the screen while the drawer is shut. */
const BELOW = 'transition-opacity duration-200 max-lg:inert:opacity-0';

/**
 * The editor's settings: save status, undo and preview on top, then three tabs and how the live page
 * stands. Every tab stays mounted and is only hidden, so a half typed address in Publish survives a look
 * at Design. It fills its dock and scrolls by itself, so the page beside it stays where it is.
 *
 * In the drawer of a narrow screen the tabs come first, with undo and Done beside them: they are what
 * shows while the drawer is shut. Everything under them can only be reached once it is open.
 */
export function EditorSidebar({
  dock,
  isEditing,
  tab,
  onTabChange,
  isChoosingTemplate,
  onChoosingTemplateChange,
  onDone,
  portfolioId,
  initialSlug,
  suggestedSlug,
  livePage,
  autoPublishes,
  onAutoPublishesChange,
  isInitiallySearchHidden,
  initialHidesBadge,
  onNeedsPass,
  acceptsMessages,
  onAcceptsMessagesChange,
  initialChangesLeft,
  isPublishingBlocked,
  takedown,
  saveState,
  onFlush,
  onPreview,
}: EditorSidebarProps) {
  const canUndo = useEditorStore((state) => state.past.length > 0);
  const canRedo = useEditorStore((state) => state.future.length > 0);
  // Actions never change identity, so selecting them causes no re-renders.
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const isBehind = livePage !== null && livePage.status !== 'current' && livePage.status !== 'updating';
  const panel = useRef<HTMLElement>(null);

  /** Each tab starts at its top, not where the last one was left. */
  function openTab(id: EditorTab) {
    onTabChange(id);
    dock.open();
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
      inert={!isEditing}
      className={cn(
        'h-full overflow-y-auto overscroll-contain max-lg:flex max-lg:flex-col max-lg:rounded-t-[1.75rem] max-lg:px-3 max-lg:*:shrink-0 lg:scrollbar-thin lg:px-1.5',
        dock.isShut && 'max-lg:overflow-hidden',
        // The height of the fixed part: a focused field stops below the tabs.
        livePage ? 'scroll-pt-24 lg:scroll-pt-52' : 'scroll-pt-24 lg:scroll-pt-34',
      )}
    >
      <div className="max-lg:contents lg:sticky lg:top-0 lg:z-10 lg:space-y-3 lg:bg-background lg:pb-3">
        <div
          inert={dock.isShut}
          className={cn(
            BELOW,
            'flex shrink-0 items-center justify-between gap-3 rounded-3xl border border-border bg-card py-2 pr-2 pl-5',
          )}
        >
          <SaveStatus state={saveState} />
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              disabled={!canUndo}
              onClick={undo}
              className="max-lg:hidden"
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
          {...dock.grip}
          className="max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:order-first max-lg:-mx-3 max-lg:touch-none max-lg:rounded-t-[1.75rem] max-lg:bg-background max-lg:px-3 max-lg:pb-3 lg:contents"
        >
          <button
            type="button"
            aria-expanded={!dock.isShut}
            aria-label={dock.isShut ? 'Open the settings' : 'Close the settings'}
            onClick={dock.toggle}
            className="group mx-auto grid h-6 w-24 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset lg:hidden"
          >
            <span className="h-1.5 w-11 rounded-full bg-foreground/20 transition-colors group-hover:bg-foreground/40" />
          </button>
          <div className="flex items-center gap-2 lg:contents">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Undo"
              disabled={!canUndo}
              onClick={undo}
              className="lg:hidden"
            >
              <Undo2 aria-hidden="true" />
            </Button>
            <div
              role="tablist"
              aria-label="Settings"
              onKeyDown={handleTabKey}
              className="grid min-w-0 flex-1 grid-cols-3 gap-1 rounded-full border border-border bg-card p-1"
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
                    'relative h-9 rounded-full text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    tab === item.id
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  {item.label}
                  {item.id === 'publish' && isBehind ? (
                    <>
                      <UnpublishedDot className="absolute top-1 right-3" />
                      <span className="sr-only">, edits not live yet</span>
                    </>
                  ) : null}
                </button>
              ))}
            </div>
            <Button
              variant="brand"
              size="icon"
              aria-label="Done editing"
              onClick={onDone}
              className="lg:hidden"
            >
              <Check aria-hidden="true" />
            </Button>
          </div>
        </div>

        {livePage ? (
          <div inert={dock.isShut} className={cn(BELOW, 'mt-3 shrink-0')}>
            <LiveNote page={livePage} />
          </div>
        ) : null}
      </div>

      {/* On wide screens always a little taller than the panel, so the wheel never moves the page behind it,
          and the last setting can come up to the middle. In a drawer that is half open, the room at the end
          is what is below the edge of the screen. */}
      <div
        inert={dock.isShut}
        className={cn(
          BELOW,
          'max-lg:mt-3 lg:min-h-full lg:pb-[45svh]',
          dock.snap === 'full'
            ? 'max-lg:pb-[calc(2rem+env(safe-area-inset-bottom))]'
            : 'max-lg:pb-[calc(44dvh+env(safe-area-inset-bottom))]',
        )}
      >
        <div
          id="editor-panel-design"
          role="tabpanel"
          aria-labelledby="editor-tab-design"
          hidden={tab !== 'design'}
        >
          <DesignPanel isChoosing={isChoosingTemplate} onChoosingChange={onChoosingTemplateChange} />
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
                suggestedSlug={suggestedSlug}
                autoPublishes={autoPublishes}
                onAutoPublishesChange={onAutoPublishesChange}
                isUpdating={livePage?.status === 'updating'}
                isInitiallySearchHidden={isInitiallySearchHidden}
                initialHidesBadge={initialHidesBadge}
                onNeedsPass={onNeedsPass}
                initialChangesLeft={initialChangesLeft}
                isPublishingBlocked={isPublishingBlocked}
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
