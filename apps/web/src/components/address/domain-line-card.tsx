'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';

import type { DomainLine } from '@/lib/domain-state';
import { cn } from '@/lib/utils';

const PURPOSE: Record<DomainLine['id'], string> = {
  page: 'Leads your domain to your page',
  www: 'Does the same for www',
  proof: 'Shows that the domain is yours',
  release: 'Frees it from another project that has it',
};

const STATE_WORDS = {
  found: 'Found',
  different: 'Says something else',
  missing: 'Not yet',
  optional: 'Optional',
} as const;

/** One line to copy. Each part is copied with one press, and the mark fills in once we have seen it. */
export function DomainLineCard({ line }: { line: DomainLine }) {
  const isFound = line.state === 'found';
  return (
    <li
      className={cn(
        'rounded-2xl border px-4 pt-3.5 pb-3 transition-colors duration-500',
        isFound ? 'border-success/40 bg-success/5' : 'border-border',
      )}
    >
      <p className="flex items-center gap-2.5 text-sm font-medium">
        <span
          className={cn(
            'grid size-5 shrink-0 place-items-center rounded-full border transition-colors duration-300',
            isFound ? 'border-success bg-success text-background' : 'border-dashed border-foreground/40',
          )}
        >
          {isFound ? (
            <Check
              aria-hidden="true"
              strokeWidth={3}
              className="size-3 animate-in duration-300 zoom-in-50 motion-reduce:animate-none"
            />
          ) : null}
        </span>
        {PURPOSE[line.id]}
        <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground">
          {STATE_WORDS[line.state === 'missing' && line.id === 'www' ? 'optional' : line.state]}
        </span>
      </p>
      <dl className="mt-2.5 grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 sm:grid-cols-[3.5rem_minmax(0,0.7fr)_minmax(0,2fr)]">
        <div>
          <dt className="text-xs text-muted-foreground">Type</dt>
          <dd className="flex min-h-9 items-center font-mono text-sm">{line.type}</dd>
        </div>
        <CopyPart name="Name" value={line.name} />
        <CopyPart name="Value" value={line.value} className="max-sm:col-span-2" />
      </dl>
      {line.state === 'different' && line.found ? (
        <p className="mt-2 text-sm text-pretty text-muted-foreground">
          Now it says <span className="font-mono text-xs break-all text-foreground">{line.found}</span>.{' '}
          {line.type === 'TXT' ? 'Add ours beside it.' : 'Put ours in its place.'}
        </p>
      ) : null}
    </li>
  );
}

type CopyPartProps = { name: string; value: string; className?: string };

function CopyPart({ name, value, className }: CopyPartProps) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 1800);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div className={className}>
      <dt className="text-xs text-muted-foreground">{name}</dt>
      <dd>
        <button
          type="button"
          aria-label={`Copy the ${name.toLowerCase()}, ${value}`}
          onClick={() => {
            navigator.clipboard.writeText(value).then(
              () => setState('done'),
              () => setState('failed'),
            );
          }}
          className="group/copy -mx-2 flex min-h-9 w-[calc(100%+1rem)] items-center justify-between gap-2 rounded-lg px-2 text-left font-mono text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="min-w-0 break-all">{value}</span>
          {state === 'done' ? (
            <Check
              aria-hidden="true"
              className="size-4 shrink-0 animate-in text-success duration-300 zoom-in-50 motion-reduce:animate-none"
            />
          ) : (
            <Copy
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-colors group-hover/copy:text-foreground"
            />
          )}
        </button>
        <span aria-live="polite" className={state === 'failed' ? 'text-xs text-destructive' : 'sr-only'}>
          {state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy. Select it instead.' : ''}
        </span>
      </dd>
    </div>
  );
}
