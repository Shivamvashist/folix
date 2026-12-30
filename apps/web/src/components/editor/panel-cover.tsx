'use client';

import { ArrowUpRight, PenLine } from 'lucide-react';
import type { MouseEvent } from 'react';

import { LiveNote } from '@/components/editor/live-note';
import { CopyButton } from '@/components/shared/copy-button';
import { StatusPill } from '@/components/shared/status-pill';
import { Button, buttonVariants } from '@/components/ui/button';
import { getPublicPortfolioRoute } from '@/config/routes';
import type { LivePage } from '@/hooks/use-live-page';
import { cn } from '@/lib/utils';

type PanelCoverProps = {
  isEditing: boolean;
  /** Null while the page is not public. */
  livePage: LivePage | null;
  onEdit: () => void;
  /** Opens the screen that gives a draft its address. Null when it cannot be published. */
  onPublish: (() => void) | null;
};

/**
 * Lies over the settings while the page is only looked at. Pressing anywhere on it opens them, with a light
 * that spreads from the press. Wide screens only: on a phone the settings are a drawer that is away.
 */
export function PanelCover({ isEditing, livePage, onEdit, onPublish }: PanelCoverProps) {
  /** The light starts where it was pressed, or from the button when that was done with the keyboard. */
  function handleEdit(event: MouseEvent<HTMLElement>) {
    const cover = event.currentTarget.closest<HTMLElement>('[data-cover]');
    if (cover) {
      const box = cover.getBoundingClientRect();
      const from = event.detail === 0 ? event.currentTarget.getBoundingClientRect() : null;
      const x = from ? from.left + from.width / 2 : event.clientX;
      const y = from ? from.top + from.height / 2 : event.clientY;
      cover.style.setProperty('--press-x', `${x - box.left}px`);
      cover.style.setProperty('--press-y', `${y - box.top}px`);
    }
    onEdit();
  }

  return (
    <div
      data-cover=""
      data-open={isEditing || undefined}
      inert={isEditing}
      className="reveal absolute inset-x-1.5 inset-y-0 z-20 overflow-hidden rounded-3xl max-lg:hidden"
    >
      <div className="reveal-cover absolute inset-0 rounded-3xl border border-border bg-background/75 backdrop-blur-[6px]">
        {/* The whole panel can be pressed. The buttons over it say the same to a keyboard. */}
        <div
          aria-hidden="true"
          onClick={handleEdit}
          className="group/cover absolute inset-0 cursor-pointer"
        />

        <div className="pointer-events-none relative flex h-full flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-xl font-semibold tracking-tight">Your page</p>
            <StatusPill state={livePage ? 'live' : 'draft'} />
          </div>

          <div className="my-auto flex flex-col items-center py-6 text-center">
            <button
              type="button"
              onClick={handleEdit}
              className="group pointer-events-auto flex flex-col items-center gap-5 rounded-3xl p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="relative grid size-24 place-items-center rounded-full bg-brand text-brand-foreground shadow-lift transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border-2 border-brand motion-safe:animate-ripple"
                />
                <PenLine
                  aria-hidden="true"
                  className="size-9 transition-transform duration-300 group-hover:-rotate-12"
                  strokeWidth={1.75}
                />
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight">Edit this page</span>
            </button>
            <p className="mt-1 max-w-60 text-sm text-muted-foreground">
              Design, words and address. Until then, everything on it works as it does for visitors.
            </p>
          </div>

          <div className="pointer-events-auto space-y-3">
            {livePage ? (
              <>
                <LiveNote page={livePage} />
                <div className="flex items-center gap-1">
                  <a
                    href={getPublicPortfolioRoute(livePage.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'min-w-0 flex-1 justify-between font-mono text-xs',
                    )}
                  >
                    <span className="truncate">folix/{livePage.slug}</span>
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                  <CopyButton text={getPublicPortfolioRoute(livePage.slug)} label="Copy link" />
                </div>
              </>
            ) : (
              <>
                <p className="px-1 text-center text-sm text-muted-foreground">Only you can see it so far.</p>
                {onPublish ? (
                  <Button className="w-full" onClick={onPublish}>
                    Publish this page
                  </Button>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
      <span aria-hidden="true" className="reveal-light pointer-events-none absolute inset-0" />
    </div>
  );
}
