'use client';

import { motion, useReducedMotion } from 'motion/react';

import { CARD_SHADOW, LINE, leanOf, MONO, PAPER, SERIF } from './style';
import type { DeckCardData } from './types';

/** Every card dealt face up on the table, to pick one. Opened from the deck's controls. */
export function Spread({
  cards,
  topId,
  onPick,
}: {
  cards: DeckCardData[];
  topId: string | undefined;
  onPick: (id: string) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.ol
      aria-label="All cards"
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      className="col-start-1 row-start-1 grid w-full grid-cols-2 content-start gap-4 @2xl:grid-cols-3 @4xl:grid-cols-4 @5xl:gap-6"
    >
      {cards.map((card, index) => {
        const lean = leanOf(card.id);
        return (
          <motion.li
            key={card.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: -120, rotate: lean * 6, scale: 0.7 }}
            animate={{ opacity: 1, y: 0, rotate: lean * 0.5, scale: 1 }}
            whileHover={
              prefersReducedMotion ? undefined : { y: -8, rotate: 0, transition: { duration: 0.2 } }
            }
            transition={{
              type: 'spring',
              stiffness: 240,
              damping: 22,
              delay: prefersReducedMotion ? 0 : index * 0.04,
            }}
          >
            <button
              type="button"
              onClick={() => onPick(card.id)}
              aria-current={card.id === topId ? 'true' : undefined}
              className={`flex aspect-[4/5] w-full flex-col rounded-2xl border p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.22_0.014_70)] ${CARD_SHADOW} ${
                card.tone === 'accent'
                  ? 'border-transparent bg-(--t-accent) text-(--t-on-accent)'
                  : `${PAPER} ${LINE}`
              } ${card.id === topId ? 'ring-2 ring-[oklch(0.22_0.014_70)] ring-offset-2 ring-offset-transparent' : ''}`}
            >
              <span className="flex items-start justify-between">
                <span className={`${SERIF} text-xl leading-none lining-nums`}>{card.number}</span>
                <span className={`${MONO} opacity-60`}>{card.kind}</span>
              </span>
              <span className={`mt-auto line-clamp-4 ${SERIF} text-[1.15rem] leading-tight @4xl:text-xl`}>
                {card.title}
              </span>
              <span
                aria-hidden="true"
                className={`mt-3 self-end ${card.tone === 'accent' ? '' : 'text-(--t-accent-text)'}`}
              >
                {card.glyph}
              </span>
            </button>
          </motion.li>
        );
      })}
    </motion.ol>
  );
}
