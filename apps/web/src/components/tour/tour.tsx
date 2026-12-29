'use client';

import type { TemplateId } from '@folix/schema';
import { DEMO_UI, type TemplateProps } from '@folix/templates';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type ComponentType, type ReactNode, useEffect, useRef, useState } from 'react';

import { TourBar } from '@/components/tour/tour-bar';
import { BUILD_MS, TourBuild } from '@/components/tour/tour-build';
import { pickLook, type TourLook } from '@/components/tour/tour-looks';
import { TourScan } from '@/components/tour/tour-scan';
import { Button } from '@/components/ui/button';
import { TOUR, TOUR_CONTENT } from '@/content/tour';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';

type Stage =
  | { name: 'scan' }
  | { name: 'build'; look: TourLook }
  | { name: 'page'; look: TourLook; Template: ComponentType<TemplateProps> }
  | { name: 'failed' };

const STEP_OF: Record<Stage['name'], number> = { scan: 0, failed: 1, build: 1, page: 2 };

type TourProps = {
  /** The fonts of every template: the browser fetches only the ones the page uses. */
  fontClassName: string;
  /** What follows the example page. In the HTML from the start, for search engines. */
  children: ReactNode;
};

/**
 * What Folix does, shown instead of told: a CV is read, taken apart and put back together as a
 * website, and then the visitor is on that website. A different one of five templates each time.
 */
export function Tour({ fontClassName, children }: TourProps) {
  const [stage, setStage] = useState<Stage>({ name: 'scan' });
  const [run, setRun] = useState(0);
  const isStill = useMediaQuery(REDUCED_MOTION);
  const upcoming = useRef<TourLook | null>(null);
  const shown = useRef<TemplateId | null>(null);
  /** Counts up whenever the tour moves on, so a page that arrives late is not shown any more. */
  const ticket = useRef(0);

  // The next page is chosen and downloaded while the CV is being read.
  useEffect(() => {
    const look = pickLook(shown.current);
    upcoming.current = look;
    look.load().catch(() => undefined);
    return () => {
      ticket.current += 1;
    };
  }, [run]);

  async function open({ isDirect }: { isDirect: boolean }) {
    const look = upcoming.current ?? pickLook(shown.current);
    const mine = ++ticket.current;
    if (!isDirect) setStage({ name: 'build', look });
    try {
      const [Template] = await Promise.all([look.load(), wait(isDirect ? 0 : BUILD_MS)]);
      if (mine !== ticket.current) return;
      shown.current = look.templateId;
      window.scrollTo({ top: 0, behavior: 'instant' });
      setStage({ name: 'page', look, Template });
    } catch {
      if (mine === ticket.current) setStage({ name: 'failed' });
    }
  }

  function replay() {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setStage({ name: 'scan' });
    setRun((count) => count + 1);
  }

  return (
    <MotionConfig reducedMotion="user">
      <TourBar current={STEP_OF[stage.name]} onSkip={() => void open({ isDirect: true })} onReplay={replay} />
      <main id="main" className="flex flex-1 flex-col">
        {stage.name === 'scan' ? (
          <motion.div
            key={run}
            className="flex flex-1 items-center overflow-x-clip"
            initial={false}
            animate={{ opacity: 1 }}
          >
            <TourScan isStill={isStill} onDone={() => void open({ isDirect: isStill })} />
          </motion.div>
        ) : null}

        {stage.name === 'failed' ? (
          <div role="alert" className="m-auto max-w-md px-5 py-20 text-center">
            <h1 className="font-display text-3xl font-semibold tracking-tight">{TOUR.failed.title}</h1>
            <p className="mt-3 text-muted-foreground">{TOUR.failed.body}</p>
            <Button className="mt-6" onClick={() => void open({ isDirect: true })}>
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
              className={`mt-3 grid overflow-clip rounded-t-3xl [--page-top:4.75rem] ${fontClassName}`}
              data-tour-template={stage.look.templateId}
            >
              <stage.Template content={TOUR_CONTENT} theme={stage.look.theme} ui={DEMO_UI} />
            </div>
          </>
        ) : null}

        <AnimatePresence>
          {stage.name === 'build' ? <TourBuild key="build" look={stage.look} /> : null}
        </AnimatePresence>

        <div hidden={stage.name !== 'page'}>{children}</div>
      </main>
    </MotionConfig>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
