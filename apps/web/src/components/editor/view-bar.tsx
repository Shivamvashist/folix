'use client';

import { ArrowUpRight, PenLine } from 'lucide-react';

import { LiveUpdateButton } from '@/components/editor/live-note';
import { Button } from '@/components/ui/button';
import { getPublicPortfolioRoute } from '@/config/routes';
import type { LivePage } from '@/hooks/use-live-page';
import { cn } from '@/lib/utils';

type ViewBarProps = {
  isEditing: boolean;
  /** Null while the page is not public. */
  livePage: LivePage | null;
  onEdit: () => void;
  /** Opens the screen that gives a draft its address. Null when it cannot be published. */
  onPublish: (() => void) | null;
};

/** What `PanelCover` offers, for narrow screens: over the page, in reach of a thumb. */
export function ViewBar({ isEditing, livePage, onEdit, onPublish }: ViewBarProps) {
  const isBehind = livePage !== null && livePage.status !== 'current';

  return (
    <div
      inert={isEditing}
      className={cn(
        'fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center justify-between gap-2 rounded-full border border-border bg-card/95 p-1.5 pl-4 shadow-lift backdrop-blur-xl transition-[translate,opacity] duration-500 ease-out-expo motion-reduce:transition-none lg:hidden',
        isEditing && 'pointer-events-none translate-y-[calc(100%+2rem)] opacity-0',
      )}
    >
      {isBehind ? (
        <LiveUpdateButton page={livePage} className="flex min-w-0" />
      ) : livePage ? (
        <a
          href={getPublicPortfolioRoute(livePage.slug)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 min-w-0 items-center gap-2 rounded-full text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-success" />
          <span className="truncate font-mono text-xs">folix/{livePage.slug}</span>
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
          <span className="sr-only">, open the live page</span>
        </a>
      ) : (
        <p className="truncate text-sm text-muted-foreground">Only you can see it</p>
      )}
      <span className="flex shrink-0 gap-1.5">
        {onPublish ? (
          <Button variant="outline" onClick={onPublish} className="px-4">
            Publish
          </Button>
        ) : null}
        <Button variant="brand" onClick={onEdit} className="px-4">
          <PenLine aria-hidden="true" />
          Edit
        </Button>
      </span>
    </div>
  );
}
