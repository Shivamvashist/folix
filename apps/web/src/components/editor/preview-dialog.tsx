'use client';

import { LoaderCircle, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { DeviceToggle, type PreviewDevice } from '@/components/editor/device-toggle';
import { Button } from '@/components/ui/button';
import { getPortfolioPreviewRoute } from '@/config/routes';
import { cn } from '@/lib/utils';

type PreviewDialogProps = {
  portfolioId: string;
  /** Saves the draft now. The preview waits for it, so it shows what is on screen. */
  onFlush: () => Promise<boolean>;
  onClose: () => void;
};

/**
 * The page as visitors will get it once published, over the whole screen. It is a real page in
 * a frame, not a copy drawn here, so scrolling, screen height and phone layout all behave as
 * they will when live. A native `<dialog>`: focus stays inside and Escape closes it.
 */
export function PreviewDialog({ portfolioId, onFlush, onClose }: PreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [draft, setDraft] = useState<'saving' | 'saved' | 'notSaved'>('saving');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    // Scrolling past the end of the preview must not move the editor behind it.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    void onFlush().then((isSaved) => {
      if (isCurrent) setDraft(isSaved ? 'saved' : 'notSaved');
    });
    return () => {
      isCurrent = false;
    };
  }, [onFlush]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Preview"
      onClose={onClose}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-muted p-0 text-foreground"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 px-3 py-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-5">
          <p className="min-w-0 truncate text-sm">
            <span className="font-medium">Preview</span>{' '}
            <span className="hidden text-muted-foreground md:inline">as visitors will see it</span>
          </p>
          <DeviceToggle value={device} onChange={setDevice} className="hidden sm:flex" />
          <Button
            variant="default"
            size="sm"
            className="justify-self-end"
            onClick={() => dialogRef.current?.close()}
          >
            <X aria-hidden="true" />
            Back to editing
          </Button>
        </div>

        {draft === 'notSaved' ? (
          <p role="alert" className="bg-destructive/10 px-5 py-2 text-center text-sm text-destructive">
            Your latest changes could not be saved, so this shows the last saved version.
          </p>
        ) : null}

        <div
          className={cn('grid min-h-0 flex-1 place-items-center', device === 'phone' ? 'p-4' : 'px-2 pb-2')}
        >
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 210, damping: 26 }}
            className={cn(
              'relative size-full overflow-hidden bg-background shadow-lift',
              device === 'phone'
                ? 'max-h-[52.75rem] max-w-[24.875rem] rounded-[2.25rem] border-4 border-foreground'
                : 'rounded-2xl border border-border',
            )}
          >
            {draft === 'saving' ? null : (
              <iframe
                title="Your portfolio as visitors will see it"
                src={getPortfolioPreviewRoute(portfolioId)}
                onLoad={() => setIsLoaded(true)}
                className="block size-full"
              />
            )}
            {isLoaded ? null : (
              <p
                role="status"
                className="absolute inset-0 flex items-center justify-center gap-2 bg-background text-sm text-muted-foreground"
              >
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                Opening your page
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </dialog>
  );
}
