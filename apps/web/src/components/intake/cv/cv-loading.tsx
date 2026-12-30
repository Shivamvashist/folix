'use client';

import { MachineInside } from '@/components/machine/machine-inside';
import { isCvWaiting } from '@/lib/cv-file';

/** While the CV page opens. With a CV on its way in it is already dark, so nothing flashes. */
export function CvLoading() {
  if (typeof window !== 'undefined' && isCvWaiting()) return <MachineInside />;
  return (
    <div aria-busy="true" aria-label="Loading" className="h-[28rem] animate-pulse rounded-3xl bg-muted" />
  );
}
