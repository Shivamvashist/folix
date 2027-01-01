'use client';

import { ArrowUpRight } from 'lucide-react';

import { usePageAddress } from '@/components/address/own-address-context';
import { CopyButton } from '@/components/shared/copy-button';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** The address of the live page as a key that opens it, with a way to copy it beside it. */
export function PageLink({ slug }: { slug: string }) {
  const address = usePageAddress(slug);
  return (
    <div className="flex items-center gap-1">
      <a
        href={address.href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          buttonVariants({ variant: 'outline', size: 'sm' }),
          'min-w-0 flex-1 justify-between font-mono text-xs',
        )}
      >
        <span className="truncate">{address.label}</span>
        <ArrowUpRight aria-hidden="true" />
      </a>
      <CopyButton text={address.href} label="Copy link" />
    </div>
  );
}

/** The same in one line, for the bar at the foot of a narrow screen. */
export function PageLinkLine({ slug }: { slug: string }) {
  const address = usePageAddress(slug);
  return (
    <a
      href={address.href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-11 min-w-0 items-center gap-2 rounded-full text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-success" />
      <span className="truncate font-mono text-xs">{address.label}</span>
      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
      <span className="sr-only">, open the live page</span>
    </a>
  );
}
