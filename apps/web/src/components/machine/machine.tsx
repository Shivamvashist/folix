import { motion } from 'motion/react';
import type { ReactNode, RefObject } from 'react';

import { Logo } from '@/components/brand/logo';
import { Gear } from '@/components/machine/gear';
import { KeyButton } from '@/components/shared/key-button';
import { cn } from '@/lib/utils';

/** What the lamp on the machine says while it waits, sees a paper, can take it, and has it. */
export type MachineMood = 'waiting' | 'eager' | 'near' | 'fed';

export type MachineWords = {
  /** Under the name on the front. */
  slogan: string;
  says: Record<MachineMood, string>;
};

type MachineProps = {
  words: MachineWords;
  /** What is written on the key. */
  keyLabel: ReactNode;
  /** The id of a text that says more about the key, such as what went wrong. */
  keyDescribedBy?: string;
  /** When the paper reaches the throat, in seconds from now. Null until it is let go. */
  swallowAt: number | null;
  /** The paper is in somebody's hand: the mouth opens. */
  isEager: boolean;
  /** The paper is over the slot: letting go is enough. */
  isNear: boolean;
  onPress: () => void;
  /** The window on the front: the way in. */
  windowRef: RefObject<HTMLDivElement | null>;
};

/**
 * The Folix machine: a slot on top, a window into it, and one key. All of it is in em, so it is
 * as large as the space allows. The key is a real button and stays large enough to press.
 */
export function Machine({
  words,
  keyLabel,
  keyDescribedBy,
  swallowAt,
  isEager,
  isNear,
  onPress,
  windowRef,
}: MachineProps) {
  const isFed = swallowAt !== null;
  const at = swallowAt ?? 0;
  const mood: MachineMood = isFed ? 'fed' : isNear ? 'near' : isEager ? 'eager' : 'waiting';

  return (
    <motion.div
      className="absolute inset-x-0 bottom-[0.9em] z-20 h-[15em] origin-bottom"
      animate={
        isFed
          ? { scaleY: [1, 0.92, 1.05, 0.98, 1], scaleX: [1, 1.04, 0.98, 1.01, 1] }
          : { scaleX: isEager ? 0.985 : 1, scaleY: isEager ? 1.03 : 1 }
      }
      transition={isFed ? { delay: at, duration: 0.6 } : { type: 'spring', stiffness: 300, damping: 14 }}
    >
      {/* The lip of the slot. The paper goes behind it. */}
      <div className="absolute inset-x-[4.6em] -top-[1.3em] h-[2em] rounded-t-[0.7em] bg-brand-foreground ring-1 ring-foreground/20">
        <motion.div
          className="mx-[1em] mt-[0.45em] h-[0.22em] origin-top rounded-full bg-brand"
          animate={{ scaleY: isEager ? 2.6 : 1, opacity: isEager ? 1 : 0.7 }}
          transition={{ duration: 0.2 }}
        />
      </div>
      {/* Feet */}
      <div className="absolute -bottom-[0.9em] left-[2.6em] h-[1.6em] w-[3em] rounded-b-[0.6em] bg-brand-foreground ring-1 ring-foreground/20" />
      <div className="absolute right-[2.6em] -bottom-[0.9em] h-[1.6em] w-[3em] rounded-b-[0.6em] bg-brand-foreground ring-1 ring-foreground/20" />

      <div className="absolute inset-0 rounded-[2.2em] bg-brand text-brand-foreground shadow-lift">
        {/* Light from above, shade below. */}
        <div className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0.35em_0_color-mix(in_oklab,var(--brand),white_55%),inset_0_-0.9em_0_color-mix(in_oklab,var(--brand),var(--brand-foreground)_18%)]" />

        <div className="absolute top-[1.9em] left-[1.9em]">
          <Logo className="-ml-[0.2em] gap-[0.18em] text-[3.5em] leading-none [&_svg]:size-[1.05em]" />
          <p className="mt-[0.75em] font-mono text-[max(0.78em,9px)] leading-none">{words.slogan}</p>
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
            transition={isFed ? { delay: at + 0.14, duration: 0.42, ease: 'easeIn' } : { duration: 0 }}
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
            key={mood}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: isFed ? at + 0.1 : 0, duration: 0.1 }}
            className="text-[max(0.85em,10px)]"
          >
            {words.says[mood]}
          </motion.span>
        </p>
      </div>

      <KeyButton
        tone="machine"
        isDown={isFed}
        onClick={onPress}
        aria-disabled={isFed}
        aria-describedby={keyDescribedBy}
        className="absolute bottom-[1.95em] left-[1.8em] h-[max(3.3em,44px)] w-[11.8em]"
        faceClassName="px-0"
      >
        <span className="flex items-center gap-[0.45em] text-[max(1.05em,14px)]">{keyLabel}</span>
      </KeyButton>
    </motion.div>
  );
}
