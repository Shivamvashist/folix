import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

type IconTileProps = {
  icon: LucideIcon;
  /** `brand` for the one tile that matters, `muted` for the rest. */
  tone?: 'muted' | 'brand';
  className?: string;
};

/** A rounded square holding one icon: the standard way to show an icon at the top of a panel. */
export function IconTile({ icon: Icon, tone = 'muted', className }: IconTileProps) {
  return (
    <span
      className={cn(
        'flex size-12 shrink-0 items-center justify-center rounded-2xl transition-colors duration-300',
        tone === 'brand' ? 'bg-brand text-brand-foreground' : 'bg-muted',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-5" />
    </span>
  );
}
