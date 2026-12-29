'use client';

import { type ReactNode, useEffect, useRef } from 'react';

import { followLamp } from '@/components/shared/follow-lamp';
import { cn } from '@/lib/utils';

type LampGridProps = {
  className?: string;
  /** List items, each holding one `LampSheet`. */
  children: ReactNode;
};

/**
 * A list of paper sheets on a light table. One lamp under the whole table follows the pointer, so
 * its light passes from sheet to sheet and shines brightest through the gaps between them. Nothing
 * moves and nothing depends on it: a touch screen simply has the lamp off.
 */
export function LampGrid({ className, children }: LampGridProps) {
  const table = useRef<HTMLUListElement>(null);
  useEffect(() => (table.current ? followLamp(table.current) : undefined), []);

  return (
    <ul ref={table} className={cn('lamp-table', className)}>
      {children}
    </ul>
  );
}
