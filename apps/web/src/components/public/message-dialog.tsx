'use client';

import { STATIC_UI } from '@folix/templates';
import { FoldSend, MessageBox, type MessageLook } from '@folix/templates/message';
import { MessageSquare, X } from 'lucide-react';
import { useId, useMemo, useRef } from 'react';

import { useMessageLine } from '@/components/public/use-message-line';
import { Button } from '@/components/ui/button';

const LOOK: MessageLook = {
  label: 'mb-4 block pr-12 font-display text-2xl font-semibold tracking-tight',
  small: 'text-sm text-muted-foreground',
};

type MessageDialogProps = {
  slug: string;
  /** As in the footer it stands in. */
  site: string;
  ownerName: string;
};

/**
 * "Send a message" in the page's footer, for a page whose Contact section is hidden: everywhere
 * else the box is part of the template. A native `<dialog>`, so focus is held inside, Escape
 * closes it and the page behind is inert, with no extra code.
 */
export function MessageDialog({ slug, site, ownerName }: MessageDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const target = useMemo(() => ({ slug, site }), [slug, site]);
  const messages = useMessageLine(target);
  const ui = useMemo(() => ({ ...STATIC_UI, messages }), [messages]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-sm transition-colors hover:text-foreground"
      >
        <MessageSquare aria-hidden="true" className="size-3" />
        <span id={titleId}>Send a message</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          // The dialog fills nothing but its own box, so a click on it is a click outside the form.
          if (event.target === dialogRef.current) dialogRef.current.close();
        }}
        className="m-auto w-[min(calc(100vw-2rem),32rem)] rounded-3xl border border-border bg-background p-0 text-base text-foreground shadow-lift backdrop:bg-black/50"
      >
        <div className="relative p-6 [--send-ink:var(--brand-foreground)] [--send:var(--brand)] sm:p-8">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
            className="absolute top-4 right-4 z-10"
          >
            <X aria-hidden="true" />
          </Button>
          <MessageBox ui={ui} name={ownerName} Send={FoldSend} look={LOOK} />
        </div>
      </dialog>
    </>
  );
}
