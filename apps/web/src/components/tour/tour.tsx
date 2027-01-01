'use client';

import type { TemplateId } from '@folix/schema';
import { DEMO_UI, getAvatarUrl, type TemplateProps } from '@folix/templates';
import { AnimatePresence, MotionConfig } from 'motion/react';
import Image from 'next/image';
import {
  type ComponentType,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { BUILD_MS, BuildSheet } from '@/components/machine/build-sheet';
import { MachineInside } from '@/components/machine/machine-inside';
import type { TasteLook } from '@/components/tastes/looks';
import { TourBar } from '@/components/tour/tour-bar';
import { TourDrop } from '@/components/tour/tour-drop';
import { TourScan } from '@/components/tour/tour-scan';
import { TourTastes } from '@/components/tour/tour-tastes';
import { Button } from '@/components/ui/button';
import { TOUR, TOUR_CONTENT, type TourEnding } from '@/content/tour';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';
import { takeTourEntry } from '@/lib/tour-entry';

type Stage =
  | { name: 'drop' }
  | { name: 'read' }
  | { name: 'taste' }
  | { name: 'build'; look: TasteLook }
  | { name: 'page'; look: TasteLook; Template: ComponentType<TemplateProps> }
  | { name: 'failed'; look: TasteLook };

type TourProps = {
  /** The fonts of every template: the browser fetches only the ones the page uses. */
  fontClassName: string;
  ending: TourEnding;
  /** What follows the example page. In the HTML from the start, for search engines. */
  children: ReactNode;
};

/**
 * What Folix does, played instead of told: a CV falls into a machine, is read inside it, the
 * visitor picks a taste, and then they are on the website it became.
 */
export function Tour({ fontClassName, ending, children }: TourProps) {
  const [stage, setStage] = useState<Stage>({ name: 'drop' });
  const [shown, setShown] = useState<TemplateId | null>(null);
  const isStill = useMediaQuery(REDUCED_MOTION);
  /** Counts up whenever the tour moves on, so a page that arrives late is not shown any more. */
  const ticket = useRef(0);
  const page = useRef<HTMLDivElement>(null);
  const isInside = stage.name === 'read' || stage.name === 'taste' || stage.name === 'build';

  function go(next: Stage) {
    ticket.current += 1;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setStage(next);
  }

  // The CV went into the machine on the landing page: go on inside. Before the first paint, and also
  // when Next shows this page again after an earlier visit.
  const goInside = useEffectEvent(() => go({ name: 'read' }));
  useLayoutEffect(() => takeTourEntry(() => goInside()), []);

  async function open(look: TasteLook, { isDirect }: { isDirect: boolean }) {
    if (!isDirect) go({ name: 'build', look });
    const mine = ++ticket.current;
    try {
      const [Template] = await Promise.all([look.load(), wait(isDirect ? 0 : BUILD_MS)]);
      if (mine !== ticket.current) return;
      setShown(look.templateId);
      go({ name: 'page', look, Template });
    } catch {
      if (mine === ticket.current) go({ name: 'failed', look });
    }
  }

  // The tile that was pressed is gone by now, so the keyboard goes on at the page it led to.
  useEffect(() => {
    if (stage.name !== 'page') return;
    const isFocusLost = document.activeElement === null || document.activeElement === document.body;
    if (isFocusLost) page.current?.focus({ preventScroll: true });
  }, [stage.name]);

  function skip() {
    if (stage.name === 'build') void open(stage.look, { isDirect: true });
    else go({ name: 'taste' });
  }

  return (
    <MotionConfig reducedMotion="user">
      <TourBar
        current={stage.name === 'failed' ? 'build' : stage.name}
        ending={ending}
        isInside={isInside}
        onSkip={stage.name === 'taste' || stage.name === 'failed' ? undefined : skip}
        onAgain={() => go({ name: 'taste' })}
      />
      {isInside ? <MachineInside /> : null}
      <main id="main" className="relative flex flex-1 flex-col">
        {stage.name === 'drop' ? (
          <div className="flex flex-1 items-center overflow-x-clip">
            <TourDrop isStill={isStill} onEntered={() => go({ name: 'read' })} />
          </div>
        ) : null}

        {stage.name === 'read' ? (
          <div data-theme="dark" className="flex flex-1 items-center overflow-x-clip text-foreground">
            <TourScan isStill={isStill} onDone={() => go({ name: 'taste' })} />
          </div>
        ) : null}

        {stage.name === 'taste' ? (
          <div
            data-theme="dark"
            className={`flex flex-1 items-center overflow-x-clip text-foreground ${fontClassName}`}
          >
            <TourTastes
              isStill={isStill}
              previous={shown}
              onPick={(look) => void open(look, { isDirect: isStill })}
            />
          </div>
        ) : null}

        {stage.name === 'failed' ? (
          <div role="alert" className="m-auto max-w-md px-5 py-20 text-center">
            <h1 className="font-display text-3xl font-semibold tracking-tight">{TOUR.failed.title}</h1>
            <p className="mt-3 text-muted-foreground">{TOUR.failed.body}</p>
            <Button className="mt-6" onClick={() => void open(stage.look, { isDirect: true })}>
              Try again
            </Button>
          </div>
        ) : null}

        {stage.name === 'page' ? (
          <>
            <p role="status" className="sr-only">
              {TOUR.page.ready}
            </p>
            {/* `--page-top` keeps the template's own sticky parts below the bar. */}
            <div
              ref={page}
              tabIndex={-1}
              className={`mt-3 grid overflow-clip rounded-t-3xl outline-none [--page-top:4.75rem] ${fontClassName}`}
              data-tour-template={stage.look.templateId}
            >
              <stage.Template content={TOUR_CONTENT} theme={stage.look.theme} ui={DEMO_UI} />
            </div>
          </>
        ) : null}

        <AnimatePresence>
          {stage.name === 'build' ? (
            <BuildSheet
              key="build"
              look={stage.look}
              name={TOUR_CONTENT.basics.name}
              photo={<Image src={getAvatarUrl('bucket')} alt="" fill unoptimized className="object-cover" />}
              words={TOUR.build}
            />
          ) : null}
        </AnimatePresence>

        <div hidden={stage.name !== 'page'}>{children}</div>
      </main>
    </MotionConfig>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
