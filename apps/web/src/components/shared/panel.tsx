import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

type PanelTone = 'card' | 'muted' | 'brand' | 'inverse' | 'dashed';

type PanelProps = ComponentProps<'div'> & {
  /** The surface. `card` is the default raised surface, `dashed` marks an empty slot. */
  tone?: PanelTone;
  /** Lifts on hover. Use when the whole panel leads somewhere or can be acted on. */
  isInteractive?: boolean;
};

const TONES: Record<PanelTone, string> = {
  card: 'border border-border bg-card text-card-foreground',
  muted: 'bg-muted',
  brand: 'bg-brand text-brand-foreground',
  inverse: 'bg-inverse text-inverse-foreground',
  dashed: 'border border-dashed border-input',
};

/**
 * The one container shape in Folix: large radius, generous padding. Every card, tile and
 * slot is a Panel, so surfaces look the same on the landing page and inside the app.
 */
export function Panel({ tone = 'card', isInteractive = false, className, ...props }: PanelProps) {
  return (
    <div
      className={cn(
        'rounded-3xl p-7',
        TONES[tone],
        isInteractive &&
          'transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift',
        className,
      )}
      {...props}
    />
  );
}
