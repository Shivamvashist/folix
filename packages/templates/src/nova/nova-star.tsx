'use client';

import {
  motion,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useEffect, useRef } from 'react';

import type { Sky } from './sky-data';

/** The star starts as small as it was all night. */
const AS_A_STAR = 0.022;
/** More rings than this blur into one another. */
const MOST_RINGS = 7;
/** Rings are drawn in a box this many times as wide as the disc. */
const REACH = 1.9;
const FOLLOW = { stiffness: 60, damping: 18, mass: 0.6 } as const;

/** Light from inside: nearly white where it is hottest, the accent at the edge, dawn on its rim. */
const SURFACE = [
  'radial-gradient(circle at 50% 50%, transparent 66%, oklch(1 0.03 85 / 0.55) 70.4%, transparent 71%)',
  'radial-gradient(circle at 40% 34%, color-mix(in oklab, var(--t-accent), white 82%) 0%, color-mix(in oklab, var(--t-accent), white 38%) 26%, var(--t-accent) 55%, color-mix(in oklab, var(--t-accent), oklch(0.72 0.17 45) 42%) 100%)',
].join(', ');
const GLOW =
  'radial-gradient(circle, color-mix(in oklab, var(--t-accent) 55%, transparent) 0%, color-mix(in oklab, var(--t-accent) 24%, transparent) 38%, transparent 70%)';
/** It rises out of the mist: the lower edge is not there yet. */
const MIST = 'linear-gradient(to bottom, black 52%, oklch(0 0 0 / 0.75) 68%, transparent 97%)';

/**
 * What a nova is: a star nobody noticed that suddenly outshines the night. The point that stood
 * still behind the whole page swells into a sun while morning comes, and the lines that turned
 * around it all night close into rings: one for every role and project, as far out as in the sky.
 * With reduced motion it is morning already.
 */
export function NovaStar({ sky }: { sky: Sky | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const isCalm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'end end'] });
  const scale = useTransform(scrollYProgress, (at) => AS_A_STAR + (1 - AS_A_STAR) * at ** 2.2);
  const turn = useTransform(scrollYProgress, [0.3, 1], [-120, 0]);
  const pointer = usePointer(ref, Boolean(isCalm));
  // The hot side turns to whoever is looking, and the rings hang a little behind.
  const shineX = useTransform(pointer.x, [-1, 1], ['-9%', '9%']);
  const shineY = useTransform(pointer.y, [-1, 1], ['-7%', '7%']);
  const ringsX = useTransform(pointer.x, [-1, 1], ['2.5%', '-2.5%']);
  const ringsY = useTransform(pointer.y, [-1, 1], ['2.5%', '-2.5%']);
  const trails = (sky?.trails ?? []).slice(-MOST_RINGS);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip">
      <div className="absolute top-[13rem] right-[4cqi] aspect-square w-[min(44cqi,14rem)] @4xl:top-auto @4xl:right-[11cqi] @4xl:bottom-[9rem] @4xl:w-[min(27cqi,25rem)]">
        <motion.div style={{ scale }} className="absolute inset-0 motion-reduce:transform-none!">
          <div className="absolute -inset-[75%] rounded-full" style={{ backgroundImage: GLOW }} />
          <div
            className="absolute inset-0 overflow-hidden rounded-full"
            style={{ maskImage: MIST, WebkitMaskImage: MIST }}
          >
            <motion.div
              style={{ x: shineX, y: shineY, backgroundImage: SURFACE }}
              className="absolute -inset-[12%] rounded-full"
            />
          </div>
        </motion.div>

        {trails.length > 0 ? (
          <motion.svg
            viewBox="-100 -100 200 200"
            fill="none"
            style={{
              x: ringsX,
              y: ringsY,
              rotate: turn,
              width: `${REACH * 100}%`,
              left: `${(1 - REACH) * 50}%`,
              top: `${(1 - REACH) * 50}%`,
            }}
            className="absolute overflow-visible text-[oklch(0.24_0.03_255)] motion-reduce:transform-none!"
          >
            {trails.map((trail, index) => (
              <Ring
                key={trail.targetId}
                progress={scrollYProgress}
                isCalm={Boolean(isCalm)}
                index={index}
                count={trails.length}
              />
            ))}
          </motion.svg>
        ) : null}
      </div>
    </div>
  );
}

type RingProps = { progress: MotionValue<number>; isCalm: boolean; index: number; count: number };

/** One line of the night. It starts as an arc somewhere on its circle and closes by morning. */
function Ring({ progress, isCalm, index, count }: RingProps) {
  const radius = 60 + (count < 2 ? 20 : (index / (count - 1)) * 38);
  const start = 0.35 + (index / count) * 0.25;
  const drawn = useTransform(progress, [start, 1], [0.04, 0.72 + ((index * 5) % 7) * 0.035]);
  const opacity = useTransform(progress, [start - 0.08, start + 0.1], [0, 1]);
  return (
    <motion.g style={{ opacity: isCalm ? 1 : opacity }} transform={`rotate(${(index * 137) % 360})`}>
      <motion.circle
        r={radius}
        stroke="currentColor"
        strokeOpacity={0.5 - (index / count) * 0.22}
        strokeWidth={1.4}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        style={{ pathLength: isCalm ? 0.85 : drawn }}
      />
      <circle cx={radius} r="1.5" fill="currentColor" />
    </motion.g>
  );
}

/** Where the mouse is over the window, from -1 to 1 each way, followed at a distance. */
function usePointer(ref: { current: HTMLElement | null }, isOff: boolean) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  useEffect(() => {
    if (isOff) return;
    function follow(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || ref.current?.closest('[inert]')) return;
      x.set((event.clientX / window.innerWidth) * 2 - 1);
      y.set((event.clientY / window.innerHeight) * 2 - 1);
    }
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, [isOff, ref, x, y]);
  return { x: useSpring(x, FOLLOW), y: useSpring(y, FOLLOW) };
}
