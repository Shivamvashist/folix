'use client';

import { PanelRightClose, PanelRightOpen } from 'lucide-react';

import { BackToPortfolios } from '@/components/editor/back-to-portfolios';
import { DeviceToggle, type PreviewDevice, TOOL_PILL } from '@/components/editor/device-toggle';
import { PreviewButton } from '@/components/editor/preview-button';
import { SaveStatus } from '@/components/editor/save-status';
import type { SaveState } from '@/hooks/use-autosave';
import { cn } from '@/lib/utils';

type EditorToolbarProps = {
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
  isPanelOpen: boolean;
  onPanelToggle: () => void;
  saveState: SaveState;
  onPreview: () => void;
};

/**
 * The bar above the page being edited: preview width, and a switch that hides the side panel
 * so the page gets the full width (wide layouts like Canvas and Reel need it). With the panel
 * hidden, the save status and the preview button move here so they are never out of reach.
 */
export function EditorToolbar({
  device,
  onDeviceChange,
  isPanelOpen,
  onPanelToggle,
  saveState,
  onPreview,
}: EditorToolbarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-3 lg:flex-nowrap">
      <BackToPortfolios className="hidden lg:inline-flex" />
      <p className="mr-auto flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand" />
        <span className="truncate pointer-coarse:hidden">
          Click any text to edit it. Hover an item to move or remove it.
        </span>
        <span className="hidden pointer-coarse:inline">
          Tap any text to edit it. Buttons to move or remove its item show above it.
        </span>
      </p>

      <div className="flex shrink-0 items-center gap-2">
        {!isPanelOpen ? <SaveStatus state={saveState} className="hidden lg:flex" /> : null}

        <DeviceToggle value={device} onChange={onDeviceChange} />
        {!isPanelOpen ? <PreviewButton onClick={onPreview} className="hidden lg:flex" /> : null}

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
