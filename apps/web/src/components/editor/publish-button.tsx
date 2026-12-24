'use client';

import { Check, Send } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { PointerEvent } from 'react';

import { cn } from '@/lib/utils';

/** Where a publish is: resting, saving the draft, going live, just landed, or refused. */
export type PublishStage = 'idle' | 'saving' | 'publishing' | 'done' | 'failed';

type PublishButtonProps = {
  stage: PublishStage;
  /** What pressing it will do. Replaced by the progress while a publish runs. */
  label: string;
  /** The live page already matches the draft: the key stays down until there is something to send. */
  isUpToDate: boolean;
  isDisabled: boolean;
};

const STAGE_LABELS: Partial<Record<PublishStage, string>> = {
  saving: 'Saving your draft',
  publishing: 'Sending it live',
  done: 'It is live',
};

/** How far the light along the key has travelled. It waits short of the end until it is true. */
const PROGRESS: Record<PublishStage, number> = {
  idle: 0,
  saving: 0.25,
  publishing: 0.88,
  done: 1,
  failed: 0,
};

const SPRING = { type: 'spring', stiffness: 520, damping: 24 } as const;

/** Pen strokes thrown from the key when a page goes live: where each one lands, and its angle. */
const STROKES = [-132, -98, -66, -34, 0, 34, 66, 98, 132].map((x, index) => ({
  x,
  y: -34 - (index % 3) * 13,
  rotate: x / 2.2,
  isInk: index % 2 === 1,
}));

/** Air rushing past the paper plane while the page is on its way. */
const STREAKS = [
  { top: '16%', delay: 0 },
  { top: '84%', delay: 0.45 },
  { top: '24%', delay: 0.6 },
];

/** Light on the key follows the pointer, through two CSS variables so nothing re-renders. */
function followPointer(event: PointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--glow-x', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--glow-y', `${event.clientY - box.top}px`);
}

/**
 * The publish key. It has a real edge and travels when pressed, stays down while the page is
 * on its way, and springs back up when it lands. Once the live page matches the draft it rests
 * down, and it rises again with the next edit.
 */
export function PublishButton({ stage, label, isUpToDate, isDisabled }: PublishButtonProps) {
  const shouldReduceMotion = useReducedMotion();
  const isSending = stage === 'saving' || stage === 'publishing';
  const isBusy = isSending || stage === 'done';
  const isResting = isUpToDate && !isBusy;
  const text = STAGE_LABELS[stage] ?? label;
  const depth = isSending || isResting ? 'down' : 'up';

  return (
    <motion.button
      type="submit"
      disabled={isDisabled && !isBusy}
      aria-disabled={isBusy || isResting || undefined}
      aria-busy={isSending || undefined}
      data-stage={stage}
      onPointerMove={followPointer}
      initial={false}
      animate={depth}
      whileHover={depth === 'up' ? 'lifted' : undefined}
      whileTap={depth === 'up' ? 'pressed' : undefined}
      className="group relative block h-15 w-full rounded-full outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default"
    >
      {/* The edge of the key: the same colour, in shade. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-2 bottom-0 rounded-full bg-brand shadow-soft"
      >
        <span className="absolute inset-0 rounded-full bg-brand-foreground/35" />
      </span>

      <motion.span
        variants={{ up: { y: 0 }, lifted: { y: -2 }, pressed: { y: 6 }, down: { y: 6 } }}
        transition={shouldReduceMotion ? { duration: 0 } : SPRING}
        className="absolute inset-x-0 top-0 bottom-2 block"
      >
        <motion.span
          animate={stage === 'failed' && !shouldReduceMotion ? { x: [0, -7, 6, -4, 3, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
          className={cn(
            'absolute inset-0 flex items-center justify-center gap-2.5 overflow-hidden rounded-full text-base font-medium transition-colors duration-500',
            isResting ? 'bg-brand-soft text-foreground' : 'bg-brand text-brand-foreground',
          )}
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(7rem_circle_at_var(--glow-x,50%)_var(--glow-y,0%),var(--color-card),transparent)] opacity-0 transition-opacity duration-300 group-hover:opacity-45 group-aria-disabled:opacity-0 dark:mix-blend-soft-light"
          />
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ scaleX: PROGRESS[stage], opacity: isSending ? 1 : 0 }}
            transition={{
              scaleX: { duration: isSending ? 1.5 : 0.25, ease: 'easeOut' },
              opacity: { duration: 0.3 },
            }}
            className="absolute inset-0 origin-left bg-linear-to-r from-transparent to-brand-foreground/20"
          />
          {isSending && !shouldReduceMotion
            ? STREAKS.map(({ top, delay }) => (
                <motion.span
                  key={top}
                  aria-hidden="true"
                  style={{ top }}
                  initial={{ x: 0, opacity: 0 }}
                  animate={{ x: -460, opacity: [0, 0.35, 0.35, 0] }}
                  transition={{ duration: 0.9, delay, repeat: Infinity, ease: 'linear' }}
                  className="absolute left-full h-px w-12 bg-brand-foreground"
                />
              ))
            : null}

          <span aria-hidden="true" className="relative grid size-5 place-items-center">
            <AnimatePresence initial={false}>
              {stage === 'done' || isResting ? (
                <motion.span
                  key="landed"
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0 }}
                  transition={{ ...SPRING, delay: stage === 'done' ? 0.12 : 0 }}
                  className="absolute"
                >
                  <Check className="size-5" strokeWidth={2.75} />
                </motion.span>
              ) : (
                <motion.span
                  key="plane"
                  initial={{ x: -26, y: 14, opacity: 0 }}
                  animate={
                    isSending && !shouldReduceMotion
                      ? { x: 0, y: [0, -3, 2, 0], rotate: [18, 12, 22, 18], opacity: 1 }
                      : { x: 0, y: 0, rotate: 0, opacity: 1 }
                  }
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { x: 190, y: -46, opacity: 0, transition: { duration: 0.45, ease: 'easeIn' } }
                  }
                  transition={isSending ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' } : SPRING}
                  className="absolute transition-[translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  <Send className="size-[1.125rem]" strokeWidth={2} />
                </motion.span>
              )}
            </AnimatePresence>
          </span>

          {/* The rolling words are for the eye. Two are on screen while they pass, so the name
              of the button is given once, here. */}
          <span className="sr-only">{text}</span>
          <span aria-hidden="true" className="relative">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={text}
                initial={shouldReduceMotion ? { opacity: 0 } : { y: 22, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { y: -22, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="block whitespace-nowrap"
              >
                {text}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.span>
      </motion.span>

      {stage === 'done' && !shouldReduceMotion ? (
        <span aria-hidden="true" className="pointer-events-none absolute top-2 left-1/2 z-10">
          {STROKES.map(({ x, y, rotate, isInk }) => (
            <motion.span
              key={x}
              initial={{ x: x * 0.4, y: 0, rotate, scaleY: 0.2, opacity: 0 }}
              animate={{ x, y: [0, y, y + 6], rotate, scaleY: [0.2, 1, 0.3], opacity: [0, 1, 0] }}
              transition={{ duration: 0.85, delay: 0.1 + Math.abs(x) / 1600, ease: 'easeOut' }}
              className={cn('absolute h-4 w-1 rounded-full', isInk ? 'bg-foreground' : 'bg-brand')}
            />
          ))}
        </span>
      ) : null}
    </motion.button>
  );
}
