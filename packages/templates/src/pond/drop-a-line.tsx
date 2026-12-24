'use client';

import { motion, useReducedMotion } from 'motion/react';

import { FOCUS, SERIF } from './style';

/**
 * The contact link: a fishing float on a line. It rides the water, and goes under with a ring
 * when somebody bites, which is to say hovers, focuses or taps.
 */
export function DropALine({ href }: { href: string }) {
  const shouldReduceMotion = useReducedMotion();
  const pull = shouldReduceMotion
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 260, damping: 9 } as const);

  return (
    <motion.a
      href={href}
      initial="rest"
      animate="rest"
      whileHover="bite"
      whileFocus="bite"
      whileTap="under"
      className={`mx-auto flex w-fit flex-col items-center rounded-3xl px-6 pb-2 ${FOCUS}`}
    >
      <span aria-hidden="true" className="relative block h-44 w-28">
        <motion.span
          variants={{ rest: { height: 104 }, bite: { height: 116 }, under: { height: 124 } }}
          transition={pull}
          className="absolute top-0 left-1/2 w-px bg-[oklch(0.25_0.04_215/0.45)]"
        />
        {[0, 1].map((ring) => (
          <motion.span
            key={ring}
            variants={{
              rest: { scale: 0.6 + ring * 0.25, opacity: 0.55 },
              bite: { scale: 1 + ring * 0.45, opacity: 0.95 },
              under: { scale: 1.25 + ring * 0.6, opacity: 0.7 },
            }}
            transition={
              shouldReduceMotion ? { duration: 0 } : { duration: 0.6, delay: ring * 0.08, ease: 'easeOut' }
            }
            className="absolute bottom-3 left-0 h-9 w-full rounded-[50%] border-2 border-white"
          />
        ))}
        <span className="absolute inset-x-0 top-0 bottom-7 overflow-hidden">
          <motion.span
            variants={{ rest: { y: 0 }, bite: { y: 12 }, under: { y: 22 } }}
            transition={pull}
            className="absolute top-[92px] left-1/2 -ml-5 block"
          >
            <span className="mx-auto block h-4 w-1.5 rounded-t-full bg-[oklch(0.25_0.04_215)]" />
            <span className="block size-10 rounded-full bg-[linear-gradient(180deg,var(--t-accent)_52%,oklch(0.99_0.005_90)_52%)] shadow-[inset_-4px_-4px_8px_oklch(0.42_0.06_210/0.25),inset_4px_4px_6px_oklch(1_0_0/0.45)]" />
          </motion.span>
        </span>
      </span>
      <span
        className={`${SERIF} text-[clamp(2rem,6cqi,3.25rem)] leading-tight underline decoration-(--t-accent) decoration-[3px] underline-offset-8`}
      >
        Drop me a line
      </span>
    </motion.a>
  );
}
