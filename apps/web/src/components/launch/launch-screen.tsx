'use client';

import { DEFAULT_TEMPLATE_ID, isPremiumTemplate, toPublicContent } from '@folix/schema';
import { getTemplate, STATIC_UI } from '@folix/templates';
import { Lock } from 'lucide-react';
import { type FormEvent, use, useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react';

import { useStore } from 'zustand';

import { AddressField, AddressIdeas, AddressMessage } from '@/components/editor/address-field';
import { EditorStoreContext } from '@/components/editor/editor-context';
import { LaunchKey } from '@/components/launch/launch-key';
import { type LaunchOrigin, LaunchShow } from '@/components/launch/launch-show';
import { MachineInside } from '@/components/machine/machine-inside';
import { usePremium } from '@/components/premium/premium-provider';
import { LiveTemplate } from '@/components/templates/live-template';
import { ScaledPreview } from '@/components/templates/scaled-preview';
import { TemplatePoster } from '@/components/templates/template-poster';
import { IS_PREMIUM_ON } from '@/config/premium';
import { useAddress } from '@/hooks/use-address';
import { REDUCED_MOTION } from '@/hooks/use-media-query';
import { usePublishPortfolio } from '@/hooks/use-publish-portfolio';
import { toFailureMessage } from '@/lib/action-failure';
import { suggestOtherSlugs } from '@/lib/slug-messages';
import { cn } from '@/lib/utils';
import type { PublishResult } from '@/server/portfolio/publish-portfolio.action';
import type { EditorDocument } from '@/stores/editor-store';

/** The colour is over the whole screen. The page can be put under it now. */
const COVERED_MS = 800;
/** The sheet starts to lift. */
const LEAVE_MS = 2200;
/** It is gone. */
const GONE_MS = 2900;

type LaunchScreenProps = {
  portfolioId: string;
  /** The address to start from. */
  suggestedSlug: string;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
  /** Saves the draft now. Resolves with the saved version, or null when it did not save. */
  onFlush: () => Promise<string | null>;
  /** It is public, with the document visitors see. */
  onPublished: (result: PublishResult, document: EditorDocument) => void;
  /** Nothing can be seen but this screen, so what is under it can be changed. */
  onCovered: () => void;
  /** The screen is not needed any more: the page was published, or that is left for later. */
  onDone: () => void;
};

/**
 * The last step of making a portfolio: it gets its address, in the address bar of its own window, and is
 * put on the internet with one large key. A native `<dialog>` over everything, dark like the machine that
 * has just built the page.
 */
export function LaunchScreen({
  portfolioId,
  suggestedSlug,
  fontClassName,
  onFlush,
  onPublished,
  onCovered,
  onDone,
}: LaunchScreenProps) {
  const store = use(EditorStoreContext);
  if (!store) throw new Error('LaunchScreen must be used inside the portfolio editor.');
  // Only leaving a premium template changes the page while this is open.
  const document = useStore(store, (state) => state.document);
  const { isPremium, ask } = usePremium();
  const { content, templateId, theme } = document;
  const shown = useMemo(() => toPublicContent(content), [content]);
  const address = useAddress({ portfolioId, initial: suggestedSlug });
  const [fieldId, statusId, titleId] = [useId(), useId(), useId()];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const keyRef = useRef<HTMLButtonElement>(null);
  const [show, setShow] = useState<{ slug: string; origin: LaunchOrigin } | null>(null);
  const [isCovered, setIsCovered] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  const publish = usePublishPortfolio({
    portfolioId,
    onFlush,
    onPublished: (result) => {
      onPublished(result, document);
      const key = keyRef.current;
      if (!key || window.matchMedia(REDUCED_MOTION).matches) {
        onCovered();
        onDone();
        return;
      }
      const box = key.getBoundingClientRect();
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      setShow({ slug: result.slug, origin: { x, y, radius: Math.ceil(radius) + 20 } });
    },
  });
  const isSending = publish.isPending || show !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    // On a touch screen the field would open the keyboard over the page they are about to see.
    const hasMouse = window.matchMedia('(pointer: fine)').matches;
    const field = hasMouse ? dialog?.querySelector('input') : null;
    if (field) field.select();
    else titleRef.current?.focus();
    const root = window.document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
      // Left open in a screen that Next keeps for later, it would block the one in front.
      dialog?.close();
    };
  }, []);

  const handleCovered = useEffectEvent(() => {
    setIsCovered(true);
    onCovered();
  });
  const handleGone = useEffectEvent(onDone);
  const isShowing = show !== null;
  useEffect(() => {
    if (!isShowing) return;
    const timers = [
      setTimeout(handleCovered, COVERED_MS),
      setTimeout(() => setIsLeaving(true), LEAVE_MS),
      setTimeout(handleGone, GONE_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [isShowing]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending || !address.isFree) return;
    if (IS_PREMIUM_ON && isPremiumTemplate(templateId) && !isPremium) {
      ask({
        feature: 'templates',
        place: 'launch',
        templateId,
        instead: {
          label: `Wear ${getTemplate(DEFAULT_TEMPLATE_ID).name} instead, for free`,
          onChoose: () => store?.getState().setTemplate(DEFAULT_TEMPLATE_ID),
        },
      });
      return;
    }
    publish.publish(address.slug);
  }

  const failure = toFailureMessage(publish.error);
  const note =
    publish.stage === 'saving'
      ? 'Saving your page'
      : isSending
        ? 'Sending it live'
        : 'Nothing is public until you press it.';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isSending) onDone();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      {isCovered ? null : (
        <div data-theme="dark" className="absolute inset-0 bg-background text-foreground">
          <MachineInside />
          <form
            onSubmit={handleSubmit}
            noValidate
            className="relative mx-auto flex h-full max-w-4xl flex-col overflow-y-auto overscroll-contain px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-center sm:px-8 sm:pt-10 short:pt-4"
          >
            <h1
              id={titleId}
              ref={titleRef}
              tabIndex={-1}
              className="shrink-0 font-display text-4xl font-semibold tracking-tight outline-none motion-safe:animate-rise sm:text-6xl short:text-3xl"
            >
              Give it an address
            </h1>
            <p className="mx-auto mt-2 max-w-md shrink-0 text-muted-foreground motion-safe:animate-rise sm:mt-3 short:hidden">
              Your page is ready. This is where people will find it.
            </p>

            <div
              className={cn(
                'mt-6 flex min-h-60 w-full flex-1 flex-col overflow-hidden rounded-3xl border border-border bg-card text-left shadow-lift transition-[scale,translate] duration-700 ease-out-expo motion-safe:animate-pop-up sm:mt-8 short:mt-3 short:min-h-52',
                isSending && 'motion-safe:-translate-y-2 motion-safe:scale-[0.97]',
              )}
            >
              <div className="shrink-0 border-b border-border p-2.5 sm:p-3">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="hidden gap-1.5 pl-1 sm:flex">
                    {[0, 1, 2].map((dot) => (
                      <span key={dot} className="size-3 rounded-full bg-foreground/15" />
                    ))}
                  </span>
                  <label htmlFor={fieldId} className="sr-only">
                    Address
                  </label>
                  <AddressField
                    id={fieldId}
                    address={address}
                    statusId={statusId}
                    onEdit={publish.reset}
                    isDisabled={isSending}
                    icon={<Lock aria-hidden="true" className="mr-2 size-4 shrink-0 text-muted-foreground" />}
                    className="h-14 min-w-0 flex-1 rounded-full bg-background"
                    textClassName="text-lg sm:text-xl md:text-xl"
                  />
                </div>
                <div className="flex min-h-7 flex-wrap items-center gap-x-4 gap-y-1.5 px-4 pt-1.5 sm:pl-20">
                  <AddressMessage id={statusId} status={address.status} />
                  {address.isTaken && !isSending ? (
                    <AddressIdeas ideas={suggestOtherSlugs(address.slug)} onPick={address.setValue} />
                  ) : null}
                </div>
              </div>
              <ScaledPreview
                start="now"
                fontClassName={fontClassName}
                backdrop={<TemplatePoster templateId={templateId} sizes="100vw" isBlurred isWaiting />}
                className="aspect-auto min-h-0 flex-1 rounded-none border-0"
              >
                <LiveTemplate templateId={templateId} content={shown} theme={theme} ui={STATIC_UI} />
              </ScaledPreview>
            </div>

            <div className="mt-7 shrink-0 sm:mt-9 short:mt-5">
              <LaunchKey
                ref={keyRef}
                isReady={address.isFree}
                isSending={isSending}
                hasFailed={publish.stage === 'failed'}
              />
              {failure ? (
                <p role="alert" className="mt-6 text-sm text-destructive short:mt-4">
                  {failure}
                </p>
              ) : (
                <p role="status" className="mt-6 text-sm text-muted-foreground short:mt-4">
                  {note}
                </p>
              )}
              <button
                type="button"
                onClick={onDone}
                disabled={isSending}
                className="mt-1 h-11 rounded-full px-5 text-sm font-medium underline-offset-4 transition-opacity outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-0"
              >
                Not now, show me the page
              </button>
            </div>
          </form>
        </div>
      )}
      {show ? <LaunchShow {...show} isLeaving={isLeaving} /> : null}
    </dialog>
  );
}
