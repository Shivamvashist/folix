import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

const TONES = {
  /** On a lime surface, such as the machine. */
  machine: {
    edge: 'bg-[color-mix(in_oklab,var(--brand),var(--brand-foreground)_45%)] focus-visible:ring-foreground focus-visible:ring-offset-brand',
    face: 'bg-brand-foreground text-brand',
  },
  ink: {
    edge: 'bg-[color-mix(in_oklab,var(--foreground),var(--background)_45%)] focus-visible:ring-ring/50 focus-visible:ring-offset-background',
    face: 'bg-foreground text-background',
  },
  brand: {
    edge: 'bg-[color-mix(in_oklab,var(--brand),var(--brand-foreground)_45%)] focus-visible:ring-ring/50 focus-visible:ring-offset-background',
    face: 'bg-brand text-brand-foreground',
  },
} as const;

type KeyButtonProps = ComponentProps<'button'> & {
  tone?: keyof typeof TONES;
  /** Pressed and staying down: what it does is under way. */
  isDown?: boolean;
  faceClassName?: string;
};

/**
 * A key with a real edge: it stands on its own shadow, rises a little when pointed at and goes down
 * when pressed. For the one press that moves a flow on. The travel is in em, so it fits any size.
 */
export function KeyButton({
  tone = 'ink',
  isDown = false,
  className,
  faceClassName,
  children,
  type = 'button',
  ...props
}: KeyButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'group/key inline-block h-12 rounded-full outline-none select-none focus-visible:ring-3 focus-visible:ring-offset-2 disabled:pointer-events-none',
        TONES[tone].edge,
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'flex size-full items-center justify-center gap-[0.5em] rounded-full px-[1.5em] font-medium whitespace-nowrap transition-transform duration-150 group-disabled/key:opacity-60',
          '[&_svg]:size-[1.1em] [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200',
          TONES[tone].face,
          isDown
            ? '-translate-y-[0.05em]'
            : '-translate-y-[0.4em] group-hover/key:-translate-y-[0.55em] group-active/key:-translate-y-[0.1em] group-disabled/key:-translate-y-[0.1em]',
          faceClassName,
        )}
      >
        {children}
      </span>
    </button>
  );
}
