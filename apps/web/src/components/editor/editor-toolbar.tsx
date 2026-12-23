'use client';

import { Monitor, PanelRightClose, PanelRightOpen, Smartphone } from 'lucide-react';

import type { SaveState } from '@/hooks/use-autosave';
import { cn } from '@/lib/utils';

export type PreviewDevice = 'desktop' | 'phone';

type EditorToolbarProps = {
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
  isPanelOpen: boolean;
  onPanelToggle: () => void;
  saveState: SaveState;
};

const DEVICES = [
  { id: 'desktop', label: 'Desktop', Icon: Monitor },
  { id: 'phone', label: 'Phone', Icon: Smartphone },
] as const;

const PILL =
  'flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

/**
 * The bar above the page being edited: preview width, and a switch that hides the side panel
 * so the page gets the full width (wide layouts like Canvas and Reel need it). With the panel
 * hidden, the save status moves here so it is never out of sight.
 */
export function EditorToolbar({
  device,
  onDeviceChange,
  isPanelOpen,
  onPanelToggle,
  saveState,
}: EditorToolbarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand" />
        <span className="truncate">Click any text to edit it. Hover an item to move or remove it.</span>
      </p>

      <div className="flex items-center gap-2">
        {!isPanelOpen ? (
          <span
            className={cn(
              'hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex',
              (saveState === 'error' || saveState === 'conflict') && 'text-destructive',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                saveState === 'saved' ? 'bg-success' : 'animate-pulse bg-muted-foreground',
                (saveState === 'error' || saveState === 'conflict') && 'animate-none bg-destructive',
              )}
            />
            {saveState === 'saved' ? 'Saved' : saveState === 'saving' ? 'Saving' : 'Unsaved'}
          </span>
        ) : null}

        <div
          role="radiogroup"
          aria-label="Preview width"
          className="flex rounded-full border border-border bg-card p-0.5"
        >
          {DEVICES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={device === id}
              onClick={() => onDeviceChange(id)}
              className={cn(
                PILL,
                device === id ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-pressed={!isPanelOpen}
          onClick={onPanelToggle}
          className={cn(
            PILL,
            'hidden border border-border bg-card text-muted-foreground hover:text-foreground lg:flex',
          )}
        >
          {isPanelOpen ? (
            <PanelRightClose aria-hidden="true" className="size-3.5" />
          ) : (
            <PanelRightOpen aria-hidden="true" className="size-3.5" />
          )}
          {isPanelOpen ? 'Full width' : 'Show panel'}
        </button>
      </div>
    </div>
  );
}
