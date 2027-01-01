import { Check } from 'lucide-react';
import { motion } from 'motion/react';

import { Gear } from '@/components/machine/gear';

/** One paper in and one ticket out, in seconds. */
const TURN = 1.3;
/** The dark edge keeps a gear apart from the paper behind it. */
const ROLLER =
  'size-[1.4em]! fill-brand stroke-brand-foreground [stroke-width:12] [paint-order:stroke] [animation-duration:2.6s] [&>circle]:fill-brand-foreground [&>circle]:stroke-none [&>circle:first-of-type]:hidden [&>path:last-child]:hidden';

/**
 * The key while the machine works: a paper goes in between two gears, and comes out as a ticket. Only
 * for eyes. The form says the same in words.
 */
export function WaitlistWorking() {
  return (
    <span aria-hidden="true" className="flex h-full items-center text-lg">
      <span className="relative h-full w-[5em] overflow-hidden">
        <motion.span
          className="absolute top-1/2 right-0 -mt-[0.65em] flex h-[1.3em] w-[1.7em] flex-col justify-center gap-[0.18em] rounded-[0.2em] bg-brand px-[0.28em]"
          initial={{ x: '-3.6em', opacity: 0 }}
          animate={{ x: ['-3.6em', '-1.2em', '2.2em'], opacity: [0, 1, 1] }}
          transition={{ duration: TURN * 0.6, times: [0, 0.4, 1], repeat: Infinity, repeatDelay: TURN * 0.4 }}
        >
          <span className="h-[0.14em] w-1/2 rounded-full bg-brand-foreground" />
          <span className="h-[0.1em] rounded-full bg-brand-foreground/60" />
          <span className="h-[0.1em] w-3/4 rounded-full bg-brand-foreground/60" />
        </motion.span>
      </span>
      <span className="relative z-10 -mx-[0.3em] flex flex-col">
        <Gear teeth={10} className={ROLLER} />
        <Gear teeth={10} isReversed className={`${ROLLER} -mt-[0.22em]`} />
      </span>
      <span className="relative h-full w-[5em] overflow-hidden">
        <motion.span
          className="absolute top-1/2 left-0 -mt-[0.6em] flex h-[1.2em] w-[1.9em] items-center justify-center rounded-full bg-brand text-brand-foreground"
          initial={{ x: '-2.2em', opacity: 1 }}
          animate={{ x: ['-2.2em', '1.2em', '3.1em'], opacity: [1, 1, 0] }}
          transition={{
            delay: TURN * 0.45,
            duration: TURN * 0.6,
            times: [0, 0.6, 1],
            repeat: Infinity,
            repeatDelay: TURN * 0.4,
          }}
        >
          <Check className="size-[0.85em]! stroke-3" />
        </motion.span>
      </span>
    </span>
  );
}
