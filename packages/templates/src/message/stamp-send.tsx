'use client';

import { motion, useReducedMotion, type Variants } from 'motion/react';

import { Caption, SEND_FILL, SEND_FILL_VALUE, SendButton, type SendProps } from './send-button';

const STAMP: Variants = {
  idle: { y: 0, rotate: 0, scale: 1 },
  ready: { y: -5, rotate: 7, scale: 1.04 },
  // Lifted, and brought down hard.
  sending: {
    y: [-5, -16, 0],
    rotate: [7, -9, -3],
    scale: [1.04, 1.4, 1],
    transition: { duration: 0.42, times: [0, 0.5, 1], ease: ['easeOut', 'easeIn'] },
  },
  sent: { y: 0, rotate: -3, scale: 1 },
};
/** The whole envelope gives when the stamp lands. */
const ENVELOPE: Variants = {
  idle: { scale: 1 },
  sending: { scale: [1, 1, 0.965, 1], transition: { duration: 0.62, times: [0, 0.66, 0.76, 1] } },
  sent: { scale: [1, 0.975, 1], transition: { duration: 0.3 } },
};
const POSTMARK: Variants = {
  idle: { opacity: 0, scale: 1.7, rotate: -34 },
  sending: { opacity: 0, scale: 1.7, rotate: -34 },
  sent: {
    opacity: 1,
    scale: 1,
    rotate: -14,
    transition: { type: 'spring', stiffness: 520, damping: 24 },
  },
};

const DAY = new Intl.DateTimeFormat('en', { day: 'numeric' });
const MONTH = new Intl.DateTimeFormat('en', { month: 'short' });

/**
 * The button is an envelope. Sending puts the stamp on it with a thump, and once the message has
 * arrived it gets a postmark with the real date.
 */
export function StampSend(props: SendProps) {
  const { state, to, at } = props;
  const shouldReduceMotion = useReducedMotion();
  const pose = state === 'sending' ? 'sending' : state === 'sent' || state === 'done' ? 'sent' : 'idle';
  const isPlain = shouldReduceMotion === true;

  return (
    <SendButton send={props} className="pr-2 pl-7">
      <motion.span
        initial={false}
        animate={isPlain ? 'idle' : pose}
        variants={ENVELOPE}
        className={`absolute inset-0 rounded-[inherit] ${SEND_FILL}`}
      >
        {pose === 'sending' && !isPlain ? <Waves /> : null}
      </motion.span>
      <Caption state={state} className="relative text-[color:var(--send-ink,var(--t-on-accent))]" />
      <motion.span
        initial={false}
        animate={isPlain ? 'idle' : pose}
        whileHover={isPlain || pose !== 'idle' || props.isDisabled ? undefined : 'ready'}
        variants={STAMP}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        className="relative ml-6 block h-10 w-8 drop-shadow-[0_1px_1px_oklch(0_0_0/0.3)]"
      >
        <svg viewBox="0 0 32 40" className="size-full overflow-visible">
          <rect width="32" height="40" fill="oklch(0.975 0.012 90)" />
          {/* The teeth: a line of dots in the colour of the envelope. */}
          <rect
            width="32"
            height="40"
            fill="none"
            stroke={SEND_FILL_VALUE}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeDasharray="0 5.142"
          />
          <rect
            x="4.500"
            y="4.500"
            width="23"
            height="31"
            fill="color-mix(in oklab, var(--t-accent) 26%, oklch(0.975 0.012 90))"
          />
          <text x="16" y="26" textAnchor="middle" fontSize="17" fontWeight="700" fill="oklch(0.24 0.02 60)">
            {[...to][0]?.toUpperCase()}
          </text>
        </svg>
      </motion.span>
      <motion.span
        initial={false}
        animate={pose === 'sent' ? 'sent' : 'idle'}
        variants={POSTMARK}
        transition={isPlain ? { duration: 0 } : undefined}
        className="pointer-events-none absolute right-6 -bottom-2 block size-15 text-[oklch(0.24_0.02_60)] mix-blend-multiply"
      >
        <svg viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-full">
          <circle cx="30" cy="30" r="27" />
          <circle cx="30" cy="30" r="20" strokeWidth="1.2" />
          <g fill="currentColor" stroke="none" textAnchor="middle" fontWeight="700">
            <text x="30" y="33" fontSize="16">
              {at ? DAY.format(at) : ''}
            </text>
            <text x="30" y="42" fontSize="8" letterSpacing="0.6">
              {at ? MONTH.format(at).toUpperCase() : ''}
            </text>
          </g>
        </svg>
      </motion.span>
    </SendButton>
  );
}

/** The wavy bars a sorting machine rolls over an envelope, again and again until there is news. */
function Waves() {
  return (
    <motion.svg
      viewBox="0 0 120 30"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      initial={{ clipPath: 'inset(0% 100% 0% 0%)', opacity: 0 }}
      animate={{
        clipPath: ['inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)', 'inset(0% 0% 0% 100%)'],
        opacity: 0.35,
      }}
      transition={{ clipPath: { duration: 1.1, repeat: Infinity, delay: 0.4, ease: 'easeInOut' } }}
      className="absolute inset-y-2.5 right-14 left-3 h-[calc(100%-1.25rem)] w-[calc(100%-4.25rem)]"
    >
      {[5, 12, 19, 26].map((y) => (
        <path key={y} d={`M0 ${y}q7.500-6 15 0t15 0 15 0 15 0 15 0 15 0 15 0 15 0`} />
      ))}
    </motion.svg>
  );
}
