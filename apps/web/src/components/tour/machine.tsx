import { ArrowDown } from 'lucide-react';
import { motion } from 'motion/react';
import type { RefObject } from 'react';

import { Logo } from '@/components/brand/logo';
import { Gear } from '@/components/tour/gear';
import { TOUR } from '@/content/tour';
import { cn } from '@/lib/utils';

/** When the paper reaches the slot, in seconds after the press. The swallow starts here. */
export const SWALLOW_AT = 0.62;

type MachineProps = {
  isFed: boolean;
  onFeed: () => void;
  /** The window on the front: the way in. */
  windowRef: RefObject<HTMLDivElement | null>;
};

/**
 * The Folix machine: a slot on top, a window into it, and one key. All of it is in em, so it is
 * as large as the space allows. The key is a real button and stays large enough to press.
 */
export function Machine({ isFed, onFeed, windowRef }: MachineProps) {
  return (
    <motion.div
      className="absolute inset-x-0 bottom-[0.9em] z-20 h-[15em] origin-bottom"
      animate={
        isFed
          ? { scaleY: [1, 0.92, 1.05, 0.98, 1], scaleX: [1, 1.04, 0.98, 1.01, 1] }
          : { scaleX: 1, scaleY: 1 }
      }
      transition={{ delay: SWALLOW_AT, duration: 0.6 }}
    >
      {/* The lip of the slot. The paper goes behind it. */}
      <div className="absolute inset-x-[4.6em] -top-[1.3em] h-[2em] rounded-t-[0.7em] bg-brand-foreground ring-1 ring-foreground/20">
        <div className="mx-[1em] mt-[0.45em] h-[0.22em] rounded-full bg-brand/70" />
      </div>
      {/* Feet */}
      <div className="absolute -bottom-[0.9em] left-[2.6em] h-[1.6em] w-[3em] rounded-b-[0.6em] bg-brand-foreground ring-1 ring-foreground/20" />
      <div className="absolute right-[2.6em] -bottom-[0.9em] h-[1.6em] w-[3em] rounded-b-[0.6em] bg-brand-foreground ring-1 ring-foreground/20" />

      <div className="absolute inset-0 rounded-[2.2em] bg-brand text-brand-foreground shadow-lift">
        {/* Light from above, shade below. */}
        <div className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0.35em_0_color-mix(in_oklab,var(--brand),white_55%),inset_0_-0.9em_0_color-mix(in_oklab,var(--brand),var(--brand-foreground)_18%)]" />

        <div className="absolute top-[1.9em] left-[1.9em]">
          <Logo className="-ml-[0.2em] gap-[0.18em] text-[3.5em] leading-none [&_svg]:size-[1.05em]" />
          <p className="mt-[0.75em] font-mono text-[max(0.78em,9px)] leading-none">{TOUR.drop.slogan}</p>
        </div>

        <div
          ref={windowRef}
          data-theme="dark"
          className="absolute top-[1.7em] right-[1.7em] h-[8.2em] w-[7em] overflow-hidden rounded-[1.5em] bg-background text-foreground shadow-[0_0_0_0.36em_var(--brand-foreground)]"
        >
          <Gear
            teeth={16}
            className="absolute -right-[2.4em] -bottom-[2.6em] size-[7em] text-foreground/30 [animation-duration:14s]"
          />
          <Gear
            teeth={10}
            isReversed
            className="absolute bottom-[2.1em] -left-[0.9em] size-[4.4em] text-foreground/30 [animation-duration:8.75s]"
          />
          {/* The paper on its way through. */}
          <motion.span
            data-theme="light"
            className="absolute inset-x-[1.5em] top-0 block h-[5.2em] rounded-[0.3em] bg-card p-[0.5em]"
            initial={false}
            animate={{ y: isFed ? '9em' : '-6em' }}
            transition={
              isFed ? { delay: SWALLOW_AT + 0.14, duration: 0.42, ease: 'easeIn' } : { duration: 0 }
            }
          >
            <span className="block h-[0.55em] w-1/2 rounded-full bg-foreground" />
            <span className="mt-[0.5em] block h-[0.3em] rounded-full bg-foreground/25" />
            <span className="mt-[0.35em] block h-[0.3em] rounded-full bg-foreground/25" />
            <span className="mt-[0.35em] block h-[0.3em] w-2/3 rounded-full bg-foreground/25" />
          </motion.span>
          {/* Glass */}
          <span className="absolute inset-0 bg-[linear-gradient(115deg,transparent_38%,color-mix(in_oklab,var(--foreground)_12%,transparent)_38%_52%,transparent_52%)]" />
        </div>

        <p
          aria-hidden="true"
          className="absolute right-[1.35em] bottom-[2em] flex h-[2.2em] w-[7.7em] items-center justify-center gap-[0.5em] rounded-full bg-brand-foreground font-mono text-brand"
        >
          <span className={cn('size-[0.6em] rounded-full bg-brand', !isFed && 'animate-pulse')} />
          <motion.span
            key={isFed ? 'fed' : 'waiting'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: isFed ? SWALLOW_AT + 0.1 : 0, duration: 0.1 }}
            className="text-[max(0.85em,10px)]"
          >
            {isFed ? TOUR.drop.fed : TOUR.drop.waiting}
          </motion.span>
        </p>
      </div>

      {/* The key: it stands on its own shadow and goes down into it. */}
      <button
        type="button"
        onClick={onFeed}
        aria-disabled={isFed}
        className={cn(
          'group absolute bottom-[1.95em] left-[1.8em] h-[max(3.3em,44px)] w-[11.8em] rounded-full outline-none',
          'bg-[color-mix(in_oklab,var(--brand),var(--brand-foreground)_45%)] focus-visible:ring-3 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-brand',
        )}
      >
        <span
          className={cn(
            'flex size-full items-center justify-center gap-[0.5em] rounded-full bg-brand-foreground font-medium text-brand transition-transform duration-150',
            isFed
              ? '-translate-y-[0.05em]'
              : '-translate-y-[0.4em] group-hover:-translate-y-[0.55em] group-active:-translate-y-[0.1em]',
          )}
        >
          <span className="text-[max(1.05em,14px)]">{TOUR.drop.button}</span>
          <ArrowDown aria-hidden="true" className="size-[1.1em] group-hover:animate-bounce" />
        </span>
      </button>
    </motion.div>
  );
}
