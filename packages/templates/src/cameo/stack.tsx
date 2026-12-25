'use client';

import type { AvatarId } from '@folix/schema';
import { useReducedMotion } from 'motion/react';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';

import { toIndexLabel } from '../parts';
import { Peeker } from './peeker';
import { FOCUS, LOUD, TITLE } from './style';
import { uncover } from './uncover';

export type Card = { anchorId: string; title: string; year: string; role: string; story: ReactNode };

/** The three grounds cards take in turn: night, the accent, plain white. */
const GROUNDS = [
  'bg-[oklch(0.215_0.008_70)] text-[oklch(0.95_0.008_85)]',
  'bg-(--t-accent) text-(--t-on-accent)',
  'bg-[oklch(0.995_0.002_85)] text-[oklch(0.2_0.008_70)]',
];

/** How narrow a figure is before its card has arrived, and how wide it ends up. */
const FIGURE = { from: 50, to: 128 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Projects as a pile of cards. Each one slides over the one before and leaves its title showing.
 * A card taller than the window moves on until its end has been read, and only then lies still.
 * The character hides behind the pile and comes up in another place for every card.
 */
export function Stack({ cards, avatar }: { cards: readonly Card[]; avatar: AvatarId }) {
  const listRef = useRef<HTMLOListElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [isPiled, setIsPiled] = useState(false);

  // Cards pile up only once their heights are known, so that none can hide its own end.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const articles = [...list.querySelectorAll<HTMLElement>('[data-card]')];
    const measuring = new ResizeObserver((entries) => {
      for (const { target } of entries)
        if (target instanceof HTMLElement) target.style.setProperty('--h', `${target.offsetHeight}px`);
      setIsPiled(true);
    });
    articles.forEach((article) => measuring.observe(article));

    let frame = 0;
    function read() {
      frame = 0;
      const places = articles.map((article) => ({
        top: article.getBoundingClientRect().top,
        rest: Number.parseFloat(getComputedStyle(article).top) || 0,
        height: article.offsetHeight,
      }));
      let newest = 0;
      places.forEach(({ top, rest, height }, index) => {
        const arrived = clamp(1 - (top - rest) / (window.innerHeight * 0.62));
        if (arrived > 0.72) newest = index;
        const next = places[index + 1];
        const covered = next ? clamp(1 - (next.top - next.rest) / Math.min(height, window.innerHeight)) : 0;
        const article = articles[index];
        if (!article || shouldReduceMotion) return;
        article.style.setProperty('--covered', covered.toFixed(3));
        const figure = article.querySelector<HTMLElement>('[data-figure]');
        if (figure) figure.style.fontStretch = `${FIGURE.from + (FIGURE.to - FIGURE.from) * arrived ** 1.6}%`;
      });
      setCurrent(newest);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(read);
    }
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      measuring.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [cards, shouldReduceMotion]);

  return (
    <ol
      ref={listRef}
      style={{ '--more': Math.max(1, cards.length - 1) } as CSSProperties}
      className="relative [--first:calc(var(--page-top,0px)+5.5rem)] [--step:min(0.8rem,calc(8svh/var(--more)))] @4xl:[--first:calc(var(--page-top,0px)+8rem)] @4xl:[--step:min(4rem,calc(27svh/var(--more)))]"
    >
      <Peeker avatar={avatar} seat={current} isPinned={isPiled} />
      {cards.map((card, index) => (
        // The place to link to stays behind in the list while the card itself moves.
        <li key={card.anchorId} className="contents">
          <span id={card.anchorId} className="block scroll-mt-(--first)" />
          <article
            data-card=""
            aria-labelledby={`${card.anchorId}-title`}
            onFocus={(event) => uncover(event, card.anchorId)}
            style={
              isPiled
                ? {
                    top: `min(calc(var(--first) + ${index} * var(--step)), calc(100svh - var(--h) - 1.25rem))`,
                  }
                : undefined
            }
            className={`relative z-1 mb-5 last:mb-0 ${isPiled ? 'sticky' : ''}`}
          >
            <div
              className={`origin-top rounded-[1.75rem] px-6 pt-4 pb-9 motion-safe:[scale:calc(1-var(--covered,0)*0.035)] @4xl:min-h-[min(34rem,calc(100svh-var(--first)-6rem))] @4xl:rounded-[2.25rem] @4xl:px-10 @4xl:pb-12 ${GROUNDS[index % GROUNDS.length]}`}
            >
              <a
                href={`#${card.anchorId}`}
                className={`flex min-h-10 items-baseline justify-between gap-6 rounded-md ${FOCUS}`}
              >
                <h3
                  id={`${card.anchorId}-title`}
                  className={`text-[clamp(1.45rem,2.5cqi,2.2rem)] leading-[1.1] text-balance ${TITLE}`}
                >
                  {card.title}
                </h3>
                {card.year.trim() ? <span className="shrink-0 tabular-nums">{card.year}</span> : null}
              </a>
              <div className="mt-6 grid gap-x-12 gap-y-6 @4xl:mt-10 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
                <div className="flex flex-col justify-between gap-4">
                  <p className="text-[1.08rem]">{card.role}</p>
                  <span
                    aria-hidden="true"
                    data-figure=""
                    style={{ fontStretch: `${FIGURE.to}%` }}
                    className={`hidden text-[min(17cqi,15rem)] leading-[0.74] whitespace-nowrap @4xl:block ${LOUD}`}
                  >
                    {toIndexLabel(index)}
                  </span>
                </div>
                <div>{card.story}</div>
              </div>
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}
