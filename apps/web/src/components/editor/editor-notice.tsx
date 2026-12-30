'use client';

import { TriangleAlert } from 'lucide-react';

import { useEditorStore } from '@/components/editor/editor-context';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import type { SaveState } from '@/hooks/use-autosave';
import { cn } from '@/lib/utils';

type EditorNoticeProps = {
  saveState: SaveState;
  saveMessage: string | null;
  onRetry: () => void;
};

/**
 * What needs the owner's attention, at the bottom of the window, above the drawer of a phone: a save that did
 * not work, with the way out of it, or text that is too long to keep. A failed save comes first.
 */
export function EditorNotice({ saveState, saveMessage, onRetry }: EditorNoticeProps) {
  const notice = useEditorStore((state) => state.notice);
  const isTroubled = saveMessage !== null && saveState !== 'saved';
  if (!isTroubled && !notice) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))] max-lg:bottom-20">
      <div
        role="alert"
        className={cn(
          'pointer-events-auto flex max-w-xl flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-3xl border border-border bg-card px-5 py-3 text-sm shadow-lift',
          isTroubled && 'border-destructive/40',
        )}
      >
        <p className="flex items-center gap-2.5">
          <TriangleAlert
            aria-hidden="true"
            className={cn('size-4 shrink-0', isTroubled ? 'text-destructive' : 'text-muted-foreground')}
          />
          {isTroubled ? saveMessage : notice}
        </p>
        {isTroubled ? (
          <span className="flex gap-2">
            {saveState === 'signedOut' ? (
              <a
                href={ROUTES.login}
                target="_blank"
                rel="noopener"
                className="inline-flex h-9 items-center rounded-full px-3.5 font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Sign in
              </a>
            ) : null}
            {saveState === 'conflict' ? (
              <Button size="sm" onClick={() => window.location.reload()}>
                Reload
              </Button>
            ) : (
              <Button size="sm" disabled={saveState === 'saving'} onClick={onRetry}>
                {saveState === 'saving' ? 'Saving...' : 'Try again'}
              </Button>
            )}
          </span>
        ) : null}
      </div>
    </div>
  );
}
