'use client';

import {
  animate,
  motion,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useEffect } from 'react';

import { type Mark, type Signal, toSignal } from './morse';
import { Caption, SEND_FILL, SendButton, type SendProps } from './send-button';

/** Seconds for one dot, for a name of ordinary length and for a long one. */
const DOT_SECONDS = 0.045;
const LONGEST_SECONDS = 1.6;
/** Dots of silence before the name is tapped out again. */
const SILENCE = 7;

/**
 * The button is a signal lamp. Sending turns its words into Morse: the lamp taps out the name of
 * whoever is writing, over and over until the message has arrived.
 */
export function SignalSend(props: SendProps) {
  const { state, from } = props;
  const isPlain = useReducedMotion() === true;
  const isTapping = state === 'sending' && !isPlain;
  const isSent = state === 'sent' || state === 'done';
  const signal = toSignal(from);
  const { long } = signal;
  /** How far the tapping has got, in dots. */
  const clock = useMotionValue(-1);
  const glow = useTransform(clock, (now): number => (isOn(signal.marks, now) ? 1 : 0.25));

  useEffect(() => {
    if (!isTapping) return;
    const dots = long + SILENCE;
    const playback = animate(clock, [0, dots], {
      duration: Math.min(LONGEST_SECONDS, dots * DOT_SECONDS),
      repeat: Infinity,
      ease: 'linear',
    });
    return () => {
      playback.stop();
      clock.set(-1);
    };
  }, [isTapping, long, clock]);

  return (
    <SendButton send={props} className={`gap-3 px-5 ${SEND_FILL}`}>
      <Lamp glow={glow} isTapping={isTapping} isSent={isSent} />
      <span className="relative grid items-center transition-transform duration-150 ease-out group-active/send:translate-y-px">
        <Caption state={state} isAway={!isPlain} className="col-start-1 row-start-1" />
        {isTapping ? <Tape signal={signal} clock={clock} /> : null}
      </span>
    </SendButton>
  );
}

const isOn = (marks: readonly Mark[], now: number) =>
  marks.some(({ at, long }) => now >= at && now < at + long);

type LampProps = { glow: MotionValue<number>; isTapping: boolean; isSent: boolean };

/** Dark until there is something to say, in time with the marks, and steady once it is said. */
function Lamp({ glow, isTapping, isSent }: LampProps) {
  return (
    <span className="relative block size-2.5 rounded-full border-2 border-current">
      <motion.span
        style={isTapping ? { opacity: glow } : undefined}
        className={`absolute -inset-0.5 block rounded-full bg-current shadow-[0_0_10px_2px_currentColor] transition-opacity duration-200 ${
          isTapping ? 'transition-none' : isSent ? 'opacity-100' : 'opacity-0 group-hover/send:opacity-60'
        }`}
      />
    </span>
  );
}

/** The whole name in marks, each lit while its turn has come or gone. */
function Tape({ signal, clock }: { signal: Signal; clock: MotionValue<number> }) {
  return (
    <motion.svg
      viewBox={`0 0 ${signal.long} 3`}
      fill="currentColor"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      className="col-start-1 row-start-1 h-1.5 w-full"
    >
      {signal.marks.map((mark) => (
        <Tap key={mark.at} mark={mark} clock={clock} />
      ))}
    </motion.svg>
  );
}

function Tap({ mark, clock }: { mark: Mark; clock: MotionValue<number> }) {
  const opacity = useTransform(clock, (now) => (now >= mark.at ? 1 : 0.28));
  return <motion.rect style={{ opacity }} x={mark.at} y="1" width={mark.long} height="1" rx="0.5" />;
}
