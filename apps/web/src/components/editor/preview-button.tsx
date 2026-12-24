'use client';

import { Eye } from 'lucide-react';

import { TOOL_PILL } from '@/components/editor/device-toggle';
import { cn } from '@/lib/utils';

/** Opens the preview. The eye blinks when the pointer arrives. */
export function PreviewButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(TOOL_PILL, 'group border border-border bg-background hover:bg-accent', className)}
    >
      <Eye aria-hidden="true" className="size-3.5 group-hover:animate-blink" />
      Preview
    </button>
  );
}
