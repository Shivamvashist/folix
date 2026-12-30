import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

const GRIP = { type: 'spring', stiffness: 420, damping: 13 } as const;

const FINGERS = [
  { side: 'left', open: 34, place: 'right-1/2 origin-top-right', draw: '-scale-x-100' },
  { side: 'right', open: -34, place: 'left-1/2 origin-top-left', draw: '' },
] as const;

/** The claw that holds the CV over the machine. Everything is in em, like the machine under it. */
export function Claw({ isOpen, isOnRail = false }: { isOpen: boolean; isOnRail?: boolean }) {
  return (
    <motion.div
      className="absolute inset-x-0 top-0 z-10 text-foreground"
      animate={{ y: isOpen ? '-0.9em' : '0em' }}
      transition={{ type: 'spring', stiffness: 260, damping: 9, delay: isOpen ? 0.1 : 0 }}
    >
      {/* On a wide screen the rope comes from above the page, on a phone from a rail under the title. */}
      <span
        className={cn(
          'absolute bottom-full left-1/2 -ml-[0.09em] h-[1.3em] w-[0.18em] bg-current',
          !isOnRail && 'lg:h-[60vh]',
        )}
      />
      {FINGERS.map((finger) => (
        <motion.span
          key={finger.side}
          className={`absolute top-[0.8em] block h-[2.75em] w-[1.875em] ${finger.place}`}
          animate={{ rotate: isOpen ? finger.open : 0 }}
          transition={GRIP}
        >
          <svg
            viewBox="0 0 30 44"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-full overflow-visible ${finger.draw}`}
          >
            <path d="M2 3 C 20 4, 27 14, 26 24 L 17 40" />
          </svg>
        </motion.span>
      ))}
      <span className="absolute top-0 left-1/2 -ml-[1.5em] h-[1.5em] w-[3em] rounded-t-[0.9em] rounded-b-[0.4em] bg-current" />
    </motion.div>
  );
}
