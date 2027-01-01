'use client';

import { getTemplate } from '@folix/templates';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef } from 'react';

import type { PremiumQuestion } from '@/components/premium/premium-provider';
import { PremiumScene } from '@/components/premium/premium-scene';
import { Button, buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { PREMIUM_WORDS } from '@/content/premium';
import { OVERVIEW_QUERY } from '@/hooks/use-app-data';
import { notePremium } from '@/lib/note-premium';
import { cn } from '@/lib/utils';

type PremiumWindowProps = {
  question: PremiumQuestion;
  /** Changes each time it is asked for, also for the same thing. */
  openedAs: number;
};

/**
 * What somebody meets when they press something that needs a pass: the thing itself, moving, and one line
 * about it. A native `<dialog>`, so it can also lie over the launch screen. On a phone it is a sheet that
 * comes up from below.
 */
export function PremiumWindow({ question, openedAs }: PremiumWindowProps) {
  const { feature, place, templateId, instead } = question;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const pathname = usePathname();
  const { data } = useQuery({ ...OVERVIEW_QUERY, enabled: false });
  const slug = data?.portfolios.find((portfolio) => portfolio.slug)?.slug ?? 'your-name';
  const words = PREMIUM_WORDS[feature];
  const title = templateId ? `${getTemplate(templateId).name} is a premium template` : words.title;
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    titleRef.current?.focus();
  }, [openedAs]);
  // Another page is another subject.
  useEffect(() => () => dialogRef.current?.close(), [pathname]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(event) => {
        // It fills nothing but its own box, so a click on it is a click outside.
        if (event.target === dialogRef.current) close();
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-1rem)] w-[min(calc(100vw-2rem),29rem)] overflow-y-auto overscroll-contain rounded-[2rem] bg-card p-0 text-base text-card-foreground shadow-lift',
        'max-sm:mx-0 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none',
        'translate-y-8 opacity-0 transition-[opacity,translate,display,overlay] transition-discrete duration-300 ease-out-expo open:translate-y-0 open:opacity-100 max-sm:translate-y-full max-sm:open:translate-y-0',
        'starting:open:translate-y-8 starting:open:opacity-0 max-sm:starting:open:translate-y-full',
        'backdrop:bg-black/55 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300 open:backdrop:opacity-100 starting:open:backdrop:opacity-0',
      )}
    >
      <div className="relative">
        {/* Shown anew each time, so what moves in it moves again. */}
        <PremiumScene
          key={openedAs}
          feature={feature}
          templateId={templateId}
          slug={slug}
          className="h-52 sm:h-60"
        />
        <span aria-hidden="true" className="foil foil-light absolute inset-x-0 bottom-0 h-1.5" />
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-pass/70 text-pass-foreground transition-colors outline-none hover:bg-pass-raised focus-visible:ring-3 focus-visible:ring-pass-foreground/60"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="px-6 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-7 sm:pb-6">
        <h2
          id={titleId}
          ref={titleRef}
          tabIndex={-1}
          className="font-display text-2xl leading-tight font-semibold tracking-tight outline-none sm:text-[1.75rem]"
        >
          {title}
        </h2>
        <p className="mt-2.5 leading-relaxed text-muted-foreground">{words.line}</p>
        <div className="mt-6 grid gap-2">
          <Link
            href={ROUTES.premium}
            onClick={() => {
              notePremium({ feature, place, step: 'opened', detail: templateId });
              close();
            }}
            className={buttonVariants({ size: 'lg' })}
          >
            See what Premium has
            <ArrowRight
              aria-hidden="true"
              className="transition-transform group-hover/button:translate-x-0.5"
            />
          </Link>
          {instead ? (
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                close();
                instead.onChoose();
              }}
            >
              {instead.label}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={close} className="text-muted-foreground">
            Not now
          </Button>
        </div>
      </div>
    </dialog>
  );
}
