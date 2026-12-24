import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type SpecimenProps = {
  name: string;
  /** What to do with it, in a few words. */
  hint: string;
  /** Where the component lives, from the repo root. */
  file: string;
  className?: string;
  children: ReactNode;
};

/** One piece on the bench: the thing itself, then its name, how to play with it, and its file. */
export function Specimen({ name, hint, file, className, children }: SpecimenProps) {
  return (
    <figure className={cn('flex min-w-0 flex-col', className)}>
      <div className="grid min-h-64 flex-1 place-items-center rounded-3xl border border-current/15 p-3 sm:p-6">
        {children}
      </div>
      <figcaption className="mt-3 px-1 text-sm">
        <span className="font-semibold">{name}.</span> {hint}
        <code className="mt-1 block font-mono text-xs break-all opacity-70">{file}</code>
      </figcaption>
    </figure>
  );
}
