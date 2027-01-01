'use client';

import { Check, PanelRightClose, PanelRightOpen, PenLine } from 'lucide-react';

import { BackToPortfolios } from '@/components/editor/back-to-portfolios';
import { DeviceToggle, type PreviewDevice, TOOL_PILL } from '@/components/editor/device-toggle';
import { LiveUpdateButton } from '@/components/editor/live-note';
import { PreviewButton } from '@/components/editor/preview-button';
import { SaveStatus } from '@/components/editor/save-status';
import type { SaveState } from '@/hooks/use-autosave';
import type { LivePage } from '@/hooks/use-live-page';
import { cn } from '@/lib/utils';

type EditorToolbarProps = {
  /** False while the page is only looked at. */
  isEditing: boolean;
  onEditingChange: (isEditing: boolean) => void;
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
  isPanelOpen: boolean;
  onPanelToggle: () => void;
  saveState: SaveState;
  /** Null while the page is not public. */
  livePage: LivePage | null;
  onPreview: () => void;
};

/**
 * The bar above the page being edited: preview width, and a switch that hides the side panel
 * so the page gets the full width (wide layouts like Canvas and Reel need it). With the panel
 * hidden, the save status and the preview button move here so they are never out of reach.
 */
export function EditorToolbar({
  isEditing,
  onEditingChange,
  device,
  onDeviceChange,
  isPanelOpen,
  onPanelToggle,
  saveState,
  livePage,
  onPreview,
}: EditorToolbarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-3 lg:flex-nowrap lg:gap-x-3 xl:gap-x-5">
      <BackToPortfolios className="hidden lg:inline-flex" />
      <p
        className={cn(
          'mr-auto flex min-w-0 items-center gap-2 text-sm text-muted-foreground',
          // Beside the panel there is no room for it until the window is wide.
          isPanelOpen && 'lg:max-xl:invisible',
        )}
      >
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand" />
        {isEditing ? (
          <>
            <span className="truncate pointer-coarse:hidden">
              Click any text to edit it. Hover an item to move or remove it.
            </span>
            <span className="hidden pointer-coarse:inline">
              Tap any text to edit it. Buttons to move or remove its item show above it.
            </span>
          </>
        ) : (
          <span className="lg:truncate">Your page, as visitors see it. Everything on it works.</span>
        )}
      </p>

      <div className="flex shrink-0 items-center gap-2">
        {!isPanelOpen && isEditing ? <SaveStatus state={saveState} className="hidden lg:flex" /> : null}
        {!isPanelOpen && livePage ? <LiveUpdateButton page={livePage} className="hidden lg:flex" /> : null}

        <DeviceToggle value={device} onChange={onDeviceChange} className="hidden md:flex" />
        {!isPanelOpen ? <PreviewButton onClick={onPreview} className="hidden lg:flex" /> : null}

        {isEditing ? (
          <button
            type="button"
            onClick={() => onEditingChange(false)}
            className={cn(TOOL_PILL, 'hidden bg-foreground text-background hover:bg-foreground/85 lg:flex')}
          >
            <Check aria-hidden="true" className="size-3.5" />
            Done<span className="sr-only xl:not-sr-only"> editing</span>
          </button>
        ) : !isPanelOpen ? (
          <button
            type="button"
            onClick={() => onEditingChange(true)}
            className={cn(TOOL_PILL, 'hidden bg-brand text-brand-foreground hover:bg-brand/90 lg:flex')}
          >
            <PenLine aria-hidden="true" className="size-3.5" />
            Edit this page
          </button>
        ) : null}

        <button
          type="button"
          aria-pressed={!isPanelOpen}
          onClick={onPanelToggle}
          className={cn(
            TOOL_PILL,
            'hidden border border-border bg-card text-muted-foreground hover:text-foreground lg:flex',
          )}
        >
          {isPanelOpen ? (
            <PanelRightClose aria-hidden="true" className="size-3.5" />
          ) : (
            <PanelRightOpen aria-hidden="true" className="size-3.5" />
          )}
          {isPanelOpen ? 'Hide panel' : 'Show panel'}
        </button>
      </div>
    </div>
  );
}
