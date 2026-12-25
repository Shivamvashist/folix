'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';

/** The star starts as small as it was all night. */
const AS_A_STAR = 0.022;

/**
 * What a nova is: a star nobody noticed that suddenly outshines the night. The point that stood
 * still behind the whole page swells into a disc of the accent while morning comes.
 With reduced motion it is morning already.
 */
export function NovaStar() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'end end'] });
  const scale = useTransform(scrollYProgress, (at) => AS_A_STAR + (1 - AS_A_STAR) * at ** 2.2);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip">
      <motion.div
        style={{ scale }}
        className="absolute top-[14rem] right-[-8cqi] aspect-square w-[min(48cqi,15rem)] rounded-full bg-(--t-accent) motion-reduce:transform-none! @4xl:top-auto @4xl:right-[7cqi] @4xl:bottom-[5.5rem] @4xl:w-[min(34cqi,32rem)]"
      />
    </div>
  );
}
