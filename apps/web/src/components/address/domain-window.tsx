'use client';

import { X } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';

import { DomainBar } from '@/components/address/domain-bar';
import { DomainForm } from '@/components/address/domain-form';
import { DomainLive } from '@/components/address/domain-live';
import { DomainSteps } from '@/components/address/domain-steps';
import { useOwnAddress } from '@/components/address/own-address-context';
import { SHEET_DIALOG } from '@/components/shared/sheet-dialog';
import { cn } from '@/lib/utils';

/**
 * Connecting a domain, from its name to the page on it. The address bar on top is the same through all of it:
 * it is typed into, waits, and in the end shows the page. It can be closed at any time and goes on by itself.
 */
export function DomainWindow({ onClose }: { onClose: () => void }) {
  const { domain, setIsWatching } = useOwnAddress();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [typed, setTyped] = useState('');
  const [isChanging, setIsChanging] = useState(false);
  const step = domain === null || isChanging ? 'name' : domain.status;
  const watch = useEffectEvent(setIsWatching);

  useEffect(() => {
    dialogRef.current?.showModal();
    watch(true);
    return () => watch(false);
  }, []);
  // Each step starts at its top, and says its name to a screen reader.
  useEffect(() => {
    dialogRef.current?.scrollTo({ top: 0 });
    if (step !== 'name') document.getElementById(titleId)?.focus({ preventScroll: true });
  }, [step, titleId]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // It fills nothing but its own box, so a click on it is a click outside.
        if (event.target === dialogRef.current) dialogRef.current.close();
      }}
      className={cn(SHEET_DIALOG, 'sm:w-[min(calc(100vw-2rem),37rem)]')}
    >
      <div className="relative">
        <DomainBar
          name={step === 'name' ? typed : (domain?.hostname ?? '')}
          // No foil for one that has stopped working.
          step={step === 'live' && domain?.isBroken ? 'name' : step}
        />
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialogRef.current?.close()}
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-pass/70 text-pass-foreground transition-colors outline-none hover:bg-pass-raised focus-visible:ring-3 focus-visible:ring-pass-foreground/60"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-7 sm:pb-7">
        {step === 'name' ? (
          <DomainForm
            titleId={titleId}
            typed={typed}
            onTyped={setTyped}
            onDone={() => setIsChanging(false)}
            onBack={isChanging ? () => setIsChanging(false) : null}
          />
        ) : step === 'pending' ? (
          <DomainSteps
            titleId={titleId}
            onChange={() => {
              setTyped(domain?.hostname ?? '');
              setIsChanging(true);
            }}
          />
        ) : (
          <DomainLive titleId={titleId} onRemoved={() => dialogRef.current?.close()} />
        )}
      </div>
    </dialog>
  );
}
