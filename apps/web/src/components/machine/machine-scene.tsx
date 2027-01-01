'use client';

import { animate, motion, useMotionValue } from 'motion/react';
import {
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import { Claw } from '@/components/machine/claw';
import { MachineInside } from '@/components/machine/machine-inside';
import { Machine, type MachineWords } from '@/components/machine/machine';
import { PAPER_FALL, usePull } from '@/components/machine/use-pull';
import { cn } from '@/lib/utils';

/** How long a fall from the claw takes, in seconds. Pulled part of the way, it is shorter. */
const FALL_FOR = 0.62;
/** The camera starts through the window this long after the swallow, and takes this long. */
const ENTER_AFTER = 0.42;
const ENTER_FOR = 0.75;
/** From letting go to being inside, at the longest, in milliseconds. */
export const FEED_MS = (FALL_FOR + ENTER_AFTER + ENTER_FOR) * 1000;

type Camera = { x: number; y: number; scale: number };
/** `swallowAt`: when the paper reaches the machine's throat, in seconds after it was let go. */
type Fall = { camera: Camera; swallowAt: number };

export type MachineSceneHandle = {
  /** Lets go of the paper. */
  feed: () => void;
};

type MachineSceneProps = {
  ref: Ref<MachineSceneHandle>;
  words: MachineWords;
  keyLabel: ReactNode;
  keyDescribedBy?: string;
  /** What is on the sheet in the claw. */
  children: ReactNode;
  /** Replaces the look of the sheet, for one that is still empty. */
  paperClassName?: string;
  /** Written beside the sheet, with an arrow to it. */
  hint?: ReactNode;
  /** The claw hangs from a rail over the scene, not from a rope that comes from above the page. */
  isOnRail?: boolean;
  /** The sheet can also be pulled down into the machine by hand. */
  isPullable?: boolean;
  /** It stands on a page that scrolls: a quick swipe over the sheet still moves the page. */
  isOnPage?: boolean;
  /** Something is on its way to the machine: it opens its mouth. */
  isEager?: boolean;
  /** No fall and no camera: for people who asked for less movement. */
  isStill: boolean;
  onPress: () => void;
  /** Called as the paper is let go, with the seconds until the camera moves in. */
  onFed?: (enterAt: number) => void;
  onEntered: () => void;
  /** Sets the size of the scene through its font size: one em is one part of it. */
  className: string;
};

/**
 * A sheet in a claw, over the machine that wants it. Let go, it falls into the slot and the camera
 * follows it through the window. The scene is 24em wide and 34.5em high. What is inside is up to the
 * page: `MachineInside` behind it, usually with a `ScanBay` first.
 */
export function MachineScene({
  ref,
  words,
  keyLabel,
  keyDescribedBy,
  children,
  paperClassName,
  hint,
  isOnRail = false,
  isPullable = false,
  isOnPage = false,
  isEager = false,
  isStill,
  onPress,
  onFed,
  onEntered,
  className,
}: MachineSceneProps) {
  const [fall, setFall] = useState<Fall | null>(null);
  const scene = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const isFed = fall !== null;
  const enterAt = (fall?.swallowAt ?? 0) + ENTER_AFTER;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(1);
  const enter = useEffectEvent(onEntered);

  useEffect(() => {
    if (!isFed) return;
    const timer = setTimeout(() => enter(), (enterAt + ENTER_FOR) * 1000);
    return () => clearTimeout(timer);
  }, [isFed, enterAt]);

  function feed(progress: number) {
    if (isFed) return;
    if (isStill || !scene.current || !glass.current) return onEntered();
    const isPulled = progress > 0;
    const swallowAt = isPulled ? Math.max(0.2, FALL_FOR * Math.sqrt(1 - progress) * 0.75) : FALL_FOR;
    const unit = parseFloat(getComputedStyle(scene.current).fontSize);
    // From the claw it dips first, then falls.
    animate(y, isPulled ? PAPER_FALL * unit : [0, 0.3 * unit, PAPER_FALL * unit], {
      duration: swallowAt,
      ...(isPulled ? { ease: 'easeIn' } : { times: [0, 0.18, 1], ease: ['easeOut', [0.55, 0, 0.9, 0.5]] }),
    });
    animate(x, 0, { duration: swallowAt * 0.6 });
    animate(opacity, 0, { delay: swallowAt, duration: 0.04 });
    setFall({
      camera: aim(scene.current.getBoundingClientRect(), glass.current.getBoundingClientRect()),
      swallowAt,
    });
    onFed?.(swallowAt + ENTER_AFTER);
  }

  const pull = usePull({ scene, paper, x, y, isOff: isFed || !isPullable, isOnPage, isStill, onFeed: feed });
  useImperativeHandle(ref, () => ({ feed: () => feed(0) }));

  return (
    <>
      <motion.div
        ref={scene}
        style={fall ? { transformOrigin: `${fall.camera.x}px ${fall.camera.y}px` } : undefined}
        animate={{ scale: fall?.camera.scale ?? 1 }}
        transition={{ delay: enterAt, duration: ENTER_FOR, ease: [0.7, 0, 0.3, 1] }}
        className={cn('relative mx-auto h-[34.5em] w-[24em]', className)}
      >
        {/* The rail the claw runs on, where there is no room for a long rope. */}
        <span
          className={cn(
            'absolute inset-x-[2em] -top-[1.2em] h-[0.4em] rounded-full bg-foreground',
            !isOnRail && 'lg:hidden',
          )}
        />
        <motion.div
          className="absolute inset-x-0 top-[0.3em] origin-[50%_-24em]"
          animate={isFed || isStill || pull.isHeld ? { rotate: 0 } : { rotate: [0, 1.3, 0, -1.3, 0] }}
          transition={
            isFed || pull.isHeld ? { duration: 0.12 } : { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <Claw isOpen={isFed || pull.isHeld} isOnRail={isOnRail} />
          <motion.div
            ref={paper}
            aria-hidden="true"
            data-theme="light"
            {...(isPullable ? pull.handlers : undefined)}
            style={{ x, y, rotate: pull.rotate, opacity }}
            whileHover={{ scale: 1.03 }}
            className={cn(
              'absolute top-[3em] left-1/2 -ml-[4.8em] h-[12.4em] w-[9.6em] overflow-hidden rounded-[0.6em] bg-card p-[0.8em] text-foreground shadow-lift ring-1 ring-foreground/10 select-none',
              isPullable && (pull.isHeld ? 'cursor-grabbing' : 'cursor-grab'),
              isPullable && !isOnPage && 'touch-none',
              paperClassName,
            )}
          >
            {children}
          </motion.div>
        </motion.div>

        {hint ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-[6.6em] left-[0.2em] w-[6em] text-brand-text"
            animate={{ opacity: isFed || pull.isHeld ? 0 : 1 }}
            transition={{ duration: 0.15 }}
          >
            <p className="note -rotate-6 text-center text-[max(1.35em,15px)]! leading-none!">{hint}</p>
            <svg
              viewBox="0 0 60 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mt-[0.5em] ml-[1.6em] w-[4em]"
            >
              <path d="M6 4 C 8 24, 26 32, 52 27 M43 19 L53 27 L44 35" />
            </svg>
          </motion.div>
        ) : null}

        <Machine
          words={words}
          keyLabel={keyLabel}
          keyDescribedBy={keyDescribedBy}
          swallowAt={fall?.swallowAt ?? null}
          isEager={pull.isHeld || isEager}
          isNear={pull.isNear}
          onPress={onPress}
          windowRef={glass}
        />
      </motion.div>

      {/* Over the whole screen just before the camera arrives, and the same as what the next screen has. */}
      {isFed ? (
        <motion.div
          className="pointer-events-none fixed inset-0 z-30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: enterAt + ENTER_FOR - 0.28, duration: 0.24 }}
        >
          <MachineInside />
        </motion.div>
      ) : null}
    </>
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
