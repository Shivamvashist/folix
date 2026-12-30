'use client';

import { motion, useReducedMotion, type Variants } from 'motion/react';

import { Caption, SEND_FILL, SendButton, type SendProps } from './send-button';

/** One corner of the sheet: a share of the button and an offset in pixels, across and down. */
type Corner = readonly [across: number, dx: number, down: number, dy: number];

/** Every shape has the same seven corners, so one can turn into the next. */
const toShape = (corners: readonly Corner[]) =>
  `polygon(${corners.map(([x, dx, y, dy]) => `calc(${x}% + ${dx}px) calc(${y}% + ${dy}px)`).join(', ')})`;

const FLAT = toShape([
  [0, 0, 0, 0],
  [100, 0, 0, 0],
  [100, 0, 0, 0],
  [100, 0, 50, 0],
  [100, 0, 100, 0],
  [0, 0, 100, 0],
  [0, 0, 50, 0],
]);
/** One corner turned over, as if somebody was about to start. */
const EARED = toShape([
  [0, 0, 0, 0],
  [100, -18, 0, 0],
  [100, 0, 0, 18],
  [100, 0, 50, 0],
  [100, 0, 100, 0],
  [0, 0, 100, 0],
  [0, 0, 50, 0],
]);
const HALFWAY = toShape([
  [0, 0, 0, 0],
  [58, 0, 0, 0],
  [79, 0, 25, 0],
  [100, 0, 50, 0],
  [58, 0, 100, 0],
  [0, 0, 100, 0],
  [0, 0, 50, 0],
]);
const PLANE = toShape([
  [50, -32, 50, -21],
  [50, 0, 50, -11.1],
  [50, 18, 50, -5.6],
  [50, 36, 50, 0],
  [50, 0, 50, 11.1],
  [50, -32, 50, 21],
  [50, -19, 50, 0],
]);

const SHEET: Variants = {
  idle: { clipPath: FLAT, x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
  ready: { clipPath: EARED },
  sending: {
    clipPath: [FLAT, HALFWAY, PLANE],
    y: [0, -3, 0, -5, 0],
    rotate: [0, 0, -5, -1, -5],
    transition: {
      clipPath: { duration: 0.55, times: [0, 0.45, 1], ease: 'easeInOut' },
      default: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
    },
  },
  // Off to the right, up in a wide turn, and gone.
  sent: {
    clipPath: PLANE,
    x: [0, 28, 40, 14],
    y: [0, -14, -104, -236],
    rotate: [-5, -36, -82, -112],
    scale: [1, 1, 0.92, 0.6],
    opacity: [1, 1, 1, 0],
    transition: { duration: 1.05, times: [0, 0.26, 0.6, 1], ease: 'easeIn' },
  },
};
const UNFOLD = { type: 'spring', stiffness: 260, damping: 22 } as const;

/**
 * The button is a sheet of paper. Sending folds it into a plane, which waits for the message to
 * get through and then flies off. When it does not get through, the sheet unfolds again.
 */
export function FoldSend(props: SendProps) {
  const { state } = props;
  const shouldReduceMotion = useReducedMotion();
  const isPlain = shouldReduceMotion === true;
  const pose = state === 'sending' ? 'sending' : state === 'sent' || state === 'done' ? 'sent' : 'idle';
  const isGone = pose === 'sent' && !isPlain;

  return (
    <SendButton send={props} className="px-7">
      {/* Where the sheet was lying. */}
      <span
        className={`absolute inset-0 rounded-[inherit] border-2 border-dashed border-current transition-opacity duration-300 ${
          pose === 'idle' || isPlain ? 'opacity-0' : 'opacity-35'
        }`}
      />
      <motion.span
        initial={false}
        animate={isPlain ? 'idle' : pose}
        whileHover={isPlain || pose !== 'idle' || props.isDisabled ? undefined : 'ready'}
        whileTap={isPlain || pose !== 'idle' ? undefined : { scale: 0.97 }}
        // Motion makes whatever can be pressed a stop for the keyboard. The button around it is one already.
        tabIndex={-1}
        variants={SHEET}
        transition={UNFOLD}
        className="absolute inset-0 rounded-[inherit]"
      >
        <span className={`absolute inset-0 rounded-[inherit] ${SEND_FILL}`} />
        {/* The far wing lies in shadow once it is folded. */}
        <span
          className={`absolute inset-x-0 top-1/2 bottom-0 bg-black/20 transition-opacity duration-300 ${pose === 'idle' ? 'opacity-0' : 'delay-200'}`}
        />
        {/* The back of the turned corner. */}
        <span className="absolute top-0 right-0 size-[18px] origin-top-right scale-0 bg-[color-mix(in_oklab,var(--send,var(--t-accent)),black_24%)] transition-transform duration-200 ease-out [clip-path:polygon(0_0,100%_100%,0_100%)] group-hover/send:group-enabled/send:scale-100 motion-reduce:hidden" />
      </motion.span>
      <Trail isFlying={isGone} />
      <Caption
        state={state}
        isAway={!isPlain}
        className={`pointer-events-none relative transition-colors duration-200 ${isGone ? '' : 'text-[color:var(--send-ink,var(--t-on-accent))]'}`}
      />
    </SendButton>
  );
}

/** A dotted line where the plane has been. */
function Trail({ isFlying }: { isFlying: boolean }) {
  if (!isFlying) return null;
  return (
    <motion.svg
      viewBox="-60 -236 120 240"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="0.1 9"
      initial={{ clipPath: 'inset(100% 0% 0% 0%)', opacity: 0.6 }}
      animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: [0.6, 0.6, 0] }}
      transition={{
        clipPath: { duration: 0.95, ease: 'easeIn' },
        opacity: { duration: 1.6, times: [0, 0.6, 1] },
      }}
      className="pointer-events-none absolute bottom-1/2 left-1/2 h-60 w-30 -translate-x-1/2"
    >
      <path d="M8 0C30-2 42-50 40-104S24-196 14-236" />
    </motion.svg>
  );
}
