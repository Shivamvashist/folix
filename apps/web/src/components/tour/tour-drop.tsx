'use client';

import { FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { Claw } from '@/components/tour/claw';
import { Machine, SWALLOW_AT } from '@/components/tour/machine';
import { TourSheet } from '@/components/tour/tour-sheet';
import { TOUR } from '@/content/tour';

/** When the camera starts through the window, and how long it takes, in seconds. */
const ENTER_AT = SWALLOW_AT + 0.42;
const ENTER_FOR = 0.75;

type Camera = { x: number; y: number; scale: number };

type TourDropProps = {
  /** No fall and no camera: for people who asked for less movement. */
  isStill: boolean;
  onEntered: () => void;
};

/** The start of the tour: a CV in a claw, over a machine that wants it. */
export function TourDrop({ isStill, onEntered }: TourDropProps) {
  const [camera, setCamera] = useState<Camera | null>(null);
  const scene = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const isFed = camera !== null;
  const enter = useEffectEvent(onEntered);

  useEffect(() => {
    if (!isFed) return;
    const timer = setTimeout(() => enter(), (ENTER_AT + ENTER_FOR) * 1000);
    return () => clearTimeout(timer);
  }, [isFed]);

  function feed() {
    if (isFed) return;
    if (isStill || !scene.current || !glass.current) return onEntered();
    setCamera(aim(scene.current.getBoundingClientRect(), glass.current.getBoundingClientRect()));
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl items-center gap-x-16 gap-y-8 px-5 py-6 sm:px-8 lg:grid-cols-[1fr_1.05fr]">
      <motion.div
        animate={isFed ? { opacity: 0, x: -24 } : { opacity: 1, x: 0 }}
        transition={{ delay: isFed ? ENTER_AT - 0.2 : 0, duration: 0.3 }}
        className="relative z-10 max-lg:text-center"
      >
        <h1 className="mx-auto max-w-lg font-display text-title font-semibold lg:mx-0 lg:text-display">
          {TOUR.drop.title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground max-sm:text-sm lg:mx-0 lg:mt-6 lg:text-lead max-sm:[@media(max-height:640px)]:hidden">
          {TOUR.drop.lead}
        </p>
      </motion.div>

      {/* One em is one part of the scene: it takes the height there is, and never more than the width. */}
      <motion.div
        ref={scene}
        style={camera ? { transformOrigin: `${camera.x}px ${camera.y}px` } : undefined}
        animate={{ scale: camera?.scale ?? 1 }}
        transition={{ delay: ENTER_AT, duration: ENTER_FOR, ease: [0.7, 0, 0.3, 1] }}
        className="relative mx-auto h-[34.5em] w-[24em] text-[length:clamp(10px,min((100svh-18.5rem)/34.5,(100vw-2.5rem)/24),17px)] lg:text-[length:clamp(11px,(100svh-7.5rem)/34.5,20px)]"
      >
        {/* The rail the claw runs on, where there is no room for a long rope. */}
        <span className="absolute inset-x-[2em] -top-[1.2em] h-[0.4em] rounded-full bg-foreground lg:hidden" />
        <motion.div
          className="absolute inset-x-0 top-[0.3em] origin-[50%_-24em]"
          animate={isFed || isStill ? { rotate: 0 } : { rotate: [0, 1.3, 0, -1.3, 0] }}
          transition={isFed ? { duration: 0.12 } : { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Claw isOpen={isFed} />
          <motion.div
            aria-hidden="true"
            data-theme="light"
            className="absolute top-[3em] left-1/2 -ml-[4.8em] h-[12.4em] w-[9.6em] overflow-hidden rounded-[0.6em] bg-card p-[0.8em] text-foreground shadow-lift ring-1 ring-foreground/10"
            animate={
              isFed ? { y: ['0em', '0.3em', '15.6em'], opacity: [1, 1, 1, 0] } : { y: '0em', opacity: 1 }
            }
            transition={{
              y: { duration: SWALLOW_AT, times: [0, 0.18, 1], ease: ['easeOut', [0.55, 0, 0.9, 0.5]] },
              opacity: { duration: SWALLOW_AT + 0.05, times: [0, 0.5, 0.99, 1] },
            }}
          >
            <p className="flex items-center gap-[0.4em] font-mono text-[0.46em] text-muted-foreground">
              <FileText className="size-[1.4em]" />
              {TOUR.scan.fileName}
            </p>
            <TourSheet isMarked={false} />
          </motion.div>
        </motion.div>

        <motion.p
          className="note absolute top-[6em] -left-[0.4em] w-[4.4em] -rotate-6 text-center text-[max(1.35em,14px)]! leading-[1.05]!"
          animate={{ opacity: isFed ? 0 : 1 }}
        >
          {TOUR.scan.disclaimer}
        </motion.p>

        <Machine isFed={isFed} onFeed={feed} windowRef={glass} />
      </motion.div>

      {/* The dark of the window, over the whole screen just before the camera arrives. */}
      {isFed ? (
        <motion.div
          data-theme="dark"
          className="pointer-events-none fixed inset-0 z-30 bg-background"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: ENTER_AT + ENTER_FOR - 0.28, duration: 0.24 }}
        />
      ) : null}
      <p role="status" className="sr-only">
        {isFed ? TOUR.drop.status : ''}
      </p>
    </div>
  );
}

/** Where to zoom, seen from the scene's own corner, and how far until the window fills the screen. */
function aim(scene: DOMRect, glass: DOMRect): Camera {
  const x = glass.left + glass.width / 2;
  const y = glass.top + glass.height / 2;
  const across = Math.max(x, window.innerWidth - x) / (glass.width / 2);
  const down = Math.max(y, window.innerHeight - y) / (glass.height / 2);
  // A little further, because the window has round corners.
  return { x: x - scene.left, y: y - scene.top, scale: Math.max(across, down) * 1.25 };
}
