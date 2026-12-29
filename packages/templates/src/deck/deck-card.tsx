'use client';

import {
  animate,
  motion,
  useDragControls,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { type PointerEvent, type Ref, useImperativeHandle } from 'react';

import { WRITING } from '../page';
import { CARD_SHADOW, LINE, leanOf, PAPER } from './style';
import type { DeckCardData } from './types';

/**
 * One card of the deck, in three layers: where it sits in the stack (depth), where the visitor
 * has dragged it (a throw), and how it leans towards the pointer (a 3D tilt with a sheen). The
 * shell moves cards through the handle; the card owns its own motion values.
 */

export type DeckCardHandle = {
  /** Flies the card off the table. Resolves once it is gone. */
  throwOut: (direction: 1 | -1) => Promise<void>;
  /** Brings a thrown card back to its place in the stack. */
  settle: () => void;
  /** Slides the card in from one side, for going back a card. */
  enterFrom: (direction: 1 | -1) => void;
};

const SPRING = { type: 'spring', stiffness: 260, damping: 30 } as const;
const THROW_DISTANCE = 140;
const THROW_SPEED = 650;

type DeckCardProps = {
  card: DeckCardData;
  depth: number;
  count: number;
  /** Visitors can throw and tilt it. Off in the editor, where clicks edit text. */
  isInteractive: boolean;
  /** Cards under the top one are cut to its height, so the stack stays one card tall. */
  maxHeight: number | undefined;
  onThrow: (direction: 1 | -1) => void;
  measureRef?: Ref<HTMLDivElement>;
  ref?: Ref<DeckCardHandle>;
};

export function DeckCard({
  card,
  depth,
  count,
  isInteractive,
  maxHeight,
  onThrow,
  measureRef,
  ref,
}: DeckCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const isTop = depth === 0;
  const drag = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const dragLean = useTransform(x, [-320, 0, 320], [-14, 0, 14]);
  const tiltX = useSpring(0, { stiffness: 200, damping: 20 });
  const tiltY = useSpring(0, { stiffness: 200, damping: 20 });
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(30);
  const glareOpacity = useSpring(0, { stiffness: 160, damping: 26 });
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, oklch(1 0 0 / 0.6), transparent 48%)`;

  useImperativeHandle(ref, () => {
    const away = () => window.innerWidth * 0.6 + 480;
    const settle = () => {
      void animate(x, 0, prefersReducedMotion ? { duration: 0 } : SPRING);
      void animate(y, 0, prefersReducedMotion ? { duration: 0 } : SPRING);
    };
    return {
      throwOut: async (direction) => {
        if (prefersReducedMotion) return;
        await Promise.all([
          animate(x, direction * away(), { duration: 0.34, ease: [0.45, 0, 0.9, 0.5] }),
          animate(y, y.get() + 60, { duration: 0.34, ease: 'easeIn' }),
        ]);
      },
      settle,
      enterFrom: (direction) => {
        if (prefersReducedMotion) return;
        x.set(direction * away());
        y.set(-40);
        settle();
      },
    };
  }, [x, y, prefersReducedMotion]);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!isTop || !isInteractive || prefersReducedMotion || event.pointerType !== 'mouse') return;
    // Nobody can write on a card that sways.
    if (event.currentTarget.contains(document.activeElement?.closest('form') ?? null)) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const across = (event.clientX - bounds.left) / bounds.width;
    const down = (event.clientY - bounds.top) / bounds.height;
    tiltY.set((across - 0.5) * 7);
    tiltX.set(-(down - 0.5) * Math.min(5, 2400 / bounds.height));
    glareX.set(across * 100);
    glareY.set(down * 100);
    glareOpacity.set(1);
  }

  function handlePointerLeave() {
    tiltX.set(0);
    tiltY.set(0);
    glareOpacity.set(0);
  }

  const shown = Math.min(depth, 3);
  const isAccent = card.tone === 'accent';

  return (
    <motion.div
      inert={!isTop}
      initial={false}
      animate={{
        rotate: isTop ? 0 : leanOf(card.id),
        y: shown * -14,
        scale: 1 - shown * 0.035,
        opacity: depth > 3 ? 0 : 1,
      }}
      transition={prefersReducedMotion ? { duration: 0 } : SPRING}
      style={{ zIndex: count - depth }}
      className="col-start-1 row-start-1 w-full max-w-[42rem] justify-self-center"
    >
      <motion.div
        drag={isTop && isInteractive ? 'x' : false}
        dragListener={false}
        dragControls={drag}
        onPointerDown={(event) => {
          const isWriting = event.target instanceof Element && event.target.closest(WRITING);
          if (isTop && isInteractive && !isWriting) drag.start(event);
        }}
        dragMomentum={false}
        whileDrag={{ scale: 1.025 }}
        onDragEnd={(_, info) => {
          const push = info.offset.x + info.velocity.x * 0.15;
          if (Math.abs(info.offset.x) > THROW_DISTANCE || Math.abs(info.velocity.x) > THROW_SPEED) {
            onThrow(push > 0 ? 1 : -1);
          } else {
            void animate(x, 0, SPRING);
          }
        }}
        style={{ x, y, rotate: dragLean }}
        className={
          isTop && isInteractive ? 'cursor-grab touch-pan-y select-none active:cursor-grabbing' : undefined
        }
      >
        <motion.div
          ref={isTop ? measureRef : undefined}
          data-tone={card.tone}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          style={{
            rotateX: tiltX,
            rotateY: tiltY,
            transformPerspective: 1400,
            maxHeight: isTop ? undefined : maxHeight,
          }}
          className={`group/card relative overflow-hidden rounded-[1.75rem] border ${CARD_SHADOW} ${
            isAccent ? `border-transparent bg-(--t-accent) text-(--t-on-accent)` : `${PAPER} ${LINE}`
          }`}
        >
          <motion.div
            initial={false}
            animate={{ opacity: isTop ? 1 : 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.28 }}
          >
            {card.face}
          </motion.div>
          <motion.div
            aria-hidden="true"
            style={{ backgroundImage: glare, opacity: glareOpacity }}
            className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
