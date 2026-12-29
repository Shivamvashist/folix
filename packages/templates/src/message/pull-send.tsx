'use client';

import {
  animate,
  motion,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useEffect, useRef } from 'react';

import { Caption, SEND_FILL, SendButton, type SendProps } from './send-button';
import type { MessageState } from './use-message-form';
import { ENOUGH, FURTHEST, usePull } from './use-pull';

/** Where the stone sits at rest and where the posts stand, in pixels from the left. */
const STONE_AT = 50;
const POSTS_AT = 54;
const STONE_RADIUS = 8;
/** How far the band has to come forward to be straight, with no stone in it. */
const EMPTY = POSTS_AT - STONE_AT + STONE_RADIUS;
/** The target, in pixels from the right, and the circle flown around it. */
const TARGET_AT = 32;
const ORBIT = 8;
const TURNS_A_SECOND = 1.1;

const LOOSE = { type: 'spring', stiffness: 520, damping: 18 } as const;
const TWANG = { type: 'spring', stiffness: 1400, damping: 14 } as const;

/**
 * The button is a slingshot. Draw the stone back and let go, or simply press. It flies to the
 * target and circles it until the message has arrived. When it has not, the stone comes back.
 */
export function PullSend(props: SendProps) {
  const { state, refusals, isDisabled } = props;
  const isPlain = useReducedMotion() === true;
  const field = useRef<HTMLSpanElement>(null);
  /** Both in pixels from their place at rest: below zero when drawn back. */
  const stone = useMotionValue(0);
  const band = useMotionValue(0);
  const turn = useMotionValue(0);
  const orbit = useMotionValue(0);
  const x = useTransform(() => stone.get() + Math.cos(turn.get()) * orbit.get());
  const y = useTransform(() => Math.sin(turn.get()) * orbit.get());
  const isAway = state === 'sending' || state === 'sent' || state === 'done';

  useEffect(() => {
    if (isPlain || state !== 'sending') return;
    let isOver = false;
    const playing: { stop: () => void }[] = [];
    async function fly() {
      if (stone.get() > -ENOUGH) {
        const draw = { duration: 0.14, ease: 'easeOut' } as const;
        const drawn = animate(stone, -FURTHEST, draw);
        playing.push(drawn, animate(band, -FURTHEST, draw));
        await drawn;
        if (isOver) return;
      }
      const far = (field.current?.offsetWidth ?? 0) - TARGET_AT - STONE_AT;
      const flight = animate(stone, far, { duration: 0.42, ease: [0.16, 0.7, 0.4, 1] });
      playing.push(flight, animate(band, EMPTY, TWANG));
      await flight;
      if (isOver) return;
      playing.push(
        animate(orbit, ORBIT, { duration: 0.3 }),
        animate(turn, [0, 2 * Math.PI], {
          duration: 1 / TURNS_A_SECOND,
          repeat: Infinity,
          ease: 'linear',
        }),
      );
    }
    void fly();
    return () => {
      isOver = true;
      playing.forEach((playback) => playback.stop());
    };
  }, [state, isPlain, stone, band, orbit, turn]);

  // Arrived: it settles on the target. Refused, or ready for another: back into the sling.
  useEffect(() => {
    if (state === 'sending') return;
    const playing = [animate(orbit, 0, { duration: 0.25 })];
    if (!isAway) playing.push(animate(stone, 0, LOOSE), animate(band, 0, LOOSE));
    return () => playing.forEach((playback) => playback.stop());
  }, [state, isAway, refusals, stone, band, orbit]);

  const pull = usePull({ stone, band, isOff: isPlain || isAway || isDisabled });

  return (
    <SendButton send={props} handlers={pull} className="w-full touch-pan-y pr-14 pl-20">
      <span ref={field} className={`absolute inset-0 rounded-[inherit] ${SEND_FILL}`}>
        <Sling band={band} />
        <Target state={state} isPlain={isPlain} />
        <motion.span style={{ x, y }} className="absolute top-1/2 left-[50px] block size-0">
          <span
            className={`absolute -top-2 -left-2 block size-4 rounded-full bg-current transition-transform duration-300 ease-out motion-reduce:transition-none ${
              isAway ? 'scale-60' : 'group-hover/send:group-enabled/send:-translate-x-0.5'
            }`}
          />
        </motion.span>
      </span>
      <Caption
        state={state}
        className="pointer-events-none relative text-[color:var(--send-ink,var(--t-on-accent))]"
      />
    </SendButton>
  );
}

/** Two posts, and a band that runs from one to the other round the back of the stone. */
function Sling({ band }: { band: MotionValue<number> }) {
  const path = useTransform(
    band,
    (pull) => `M${POSTS_AT} 12L${(STONE_AT - STONE_RADIUS - 1 + pull).toFixed(1)} 26L${POSTS_AT} 40`,
  );
  return (
    <svg
      viewBox="0 0 64 52"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="absolute inset-y-0 left-0 h-full w-16 overflow-visible"
    >
      <path d={`M${POSTS_AT} 8v7M${POSTS_AT} 37v7`} strokeWidth="3.4" />
      <motion.path d={path} strokeWidth="1.6" className="opacity-70" />
    </svg>
  );
}

function Target({ state, isPlain }: { state: MessageState; isPlain: boolean }) {
  const isHit = !isPlain && (state === 'sent' || state === 'done');
  return (
    <span className="absolute top-1/2 right-8 block size-0">
      <span className="absolute -top-3 -left-3 block size-6 rounded-full border-2 border-current opacity-45" />
      <span className="absolute -top-0.5 -left-0.5 block size-1 rounded-full bg-current opacity-70" />
      {isHit
        ? [0, 1].map((ring) => (
            <motion.span
              key={ring}
              initial={{ scale: 0.6, opacity: 0.9 }}
              animate={{ scale: 1.7 + ring * 0.7, opacity: 0 }}
              transition={{ duration: 0.8, delay: ring * 0.12, ease: 'easeOut' }}
              className="absolute -top-3 -left-3 block size-6 rounded-full border-2 border-current"
            />
          ))
        : null}
    </span>
  );
}
