'use client';

import { Monitor, Smartphone } from 'lucide-react';

import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

export type PreviewDevice = 'desktop' | 'phone';

/** The shape of every small control in the editor's bars. */
export const TOOL_PILL =
  'flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

const DEVICES = [
  { id: 'desktop', label: 'Desktop', Icon: Monitor },
  { id: 'phone', label: 'Phone', Icon: Smartphone },
] as const;

type DeviceToggleProps = {
  value: PreviewDevice;
  onChange: (device: PreviewDevice) => void;
  className?: string;
};

/** Desktop or phone width, for the page being edited and for the preview. */
export function DeviceToggle({ value, onChange, className }: DeviceToggleProps) {
  return (
    <div
      role="radiogroup"
      onKeyDown={moveInRadioGroup}
      aria-label="Preview width"
      className={cn('flex rounded-full border border-border bg-card p-0.5', className)}
    >
      {DEVICES.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          tabIndex={value === id ? 0 : -1}
          onClick={() => onChange(id)}
          className={cn(
            TOOL_PILL,
            value === id ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Icon aria-hidden="true" className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}
