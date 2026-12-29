'use client';

import NumberFlow from '@number-flow/react';
import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';

import { isPageKey, readHash } from '../page';
import { DeckCard, type DeckCardHandle } from './deck-card';
import { Spread } from './spread';
import { MUTED } from './style';
import type { DeckCardData } from './types';

/**
 * The table: the stack of cards, the controls above it, and the spread view. Throwing the top
 * card (by dragging, the arrow keys or the buttons) sends it to the bottom of the deck; going
 * back slides the bottom card in on top. The order is a list of card ids, so cards the owner adds
 * or removes in the editor slot in without losing the visitor's place.
 */

const BUTTON =
  'flex size-10 items-center justify-center rounded-full border border-current/15 bg-white/50 text-lg backdrop-blur transition-[background-color,transform] outline-none hover:bg-white active:scale-90 focus-visible:ring-2 focus-visible:ring-current disabled:opacity-35';

type DeckShellProps = { cards: DeckCardData[]; isEditing: boolean; extras: ReactNode };

export function DeckShell({ cards, isEditing, extras }: DeckShellProps) {
  const ids = cards.map((card) => card.id);
  const [savedOrder, setOrder] = useState<string[]>(ids);
  const order = [
    ...savedOrder.filter((id) => ids.includes(id)),
    ...ids.filter((id) => !savedOrder.includes(id)),
  ];
  const topId = order[0];
  const top = cards.find((card) => card.id === topId);
  const [isSpread, setSpread] = useState(false);
  const [hasMoved, setMoved] = useState(false);
  const [topHeight, setTopHeight] = useState<number>();
  const handles = useRef(new Map<string, DeckCardHandle>());
  const isBusy = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const spreadRef = useRef<HTMLButtonElement>(null);
  const idList = ids.join(' ');

  async function next(direction: 1 | -1 = -1) {
    if (isBusy.current || order.length < 2 || !topId) return;
    isBusy.current = true;
    keepFocus();
    setMoved(true);
    const handle = handles.current.get(topId);
    await handle?.throwOut(direction);
    setOrder([...order.slice(1), topId]);
    handle?.settle();
    isBusy.current = false;
  }

  /** A card that leaves the top can hold no focus: it moves to the button that goes on. */
  function keepFocus() {
    if (document.activeElement?.closest('[data-tone]')) nextRef.current?.focus({ preventScroll: true });
  }

  function previous() {
    const last = order.at(-1);
    if (isBusy.current || order.length < 2 || !last) return;
    keepFocus();
    setMoved(true);
    setOrder([last, ...order.slice(0, -1)]);
    handles.current.get(last)?.enterFrom(-1);
  }

  /** The spread cards go away, so the focus goes back to what opened them. */
  function closeSpread() {
    spreadRef.current?.focus({ preventScroll: true });
    setSpread(false);
  }

  function bringToTop(id: string) {
    const index = order.indexOf(id);
    if (index < 0) return;
    setMoved(true);
    setOrder([...order.slice(index), ...order.slice(0, index)]);
    closeSpread();
  }

  // A shared link to one card (`/name#work-checkout`) deals it on top.
  useEffect(() => {
    if (isEditing) return;
    const id = readHash();
    if (!id || !idList.split(' ').includes(id)) return;
    setOrder((current) => {
      const index = current.indexOf(id);
      return index < 0 ? current : [...current.slice(index), ...current.slice(0, index)];
    });
  }, [isEditing, idList]);

  useEffect(() => {
    if (!isEditing && hasMoved && topId) window.history.replaceState(null, '', `#${topId}`);
  }, [isEditing, hasMoved, topId]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (!isPageKey(event, rootRef.current)) return;
    if (event.key === 'ArrowRight') void next(-1);
    else if (event.key === 'ArrowLeft') previous();
    else if (event.key === 'Escape' && isSpread) closeSpread();
    else return;
    event.preventDefault();
  });
  useEffect(() => {
    if (isEditing) return;
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [isEditing]);

  // The top card's height, so the cards under it can be cut to match.
  function measureTop(element: HTMLDivElement | null) {
    if (!element) return;
    const observer = new ResizeObserver(() => setTopHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }

  const position = top ? ids.indexOf(top.id) + 1 : 0;

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-16 @2xl:px-10">
      <div className="mx-auto flex max-w-[42rem] flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={BUTTON}
            onClick={previous}
            disabled={isSpread || order.length < 2}
            aria-label="Previous card"
          >
            &larr;
          </button>
          <p
            data-position={position}
            className="min-w-20 text-center font-mono text-sm tabular-nums"
            aria-hidden="true"
          >
            <NumberFlow value={position} format={{ minimumIntegerDigits: 2 }} />
            <span className={MUTED}> / {String(cards.length).padStart(2, '0')}</span>
          </p>
          <button
            ref={nextRef}
            type="button"
            className={BUTTON}
            onClick={() => void next(-1)}
            disabled={isSpread || order.length < 2}
            aria-label="Next card"
          >
            &rarr;
          </button>
        </div>
        <button
          ref={spreadRef}
          type="button"
          onClick={() => setSpread((value) => !value)}
          aria-pressed={isSpread}
          className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-current ${
            isSpread
              ? 'bg-[oklch(0.22_0.014_70)] text-white'
              : 'border border-current/15 bg-white/50 hover:bg-white'
          }`}
        >
          <SpreadIcon />
          {isSpread ? 'Back to the deck' : 'Spread the cards'}
        </button>
      </div>

      <div className="relative mt-16 grid grid-cols-1 @2xl:mt-20">
        <motion.div
          inert={isSpread}
          initial={false}
          animate={isSpread ? { opacity: 0, scale: 0.92, y: 24 } : { opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          className={`col-start-1 row-start-1 grid grid-cols-1 ${isSpread ? 'pointer-events-none' : ''}`}
        >
          {cards.map((card) => (
            <DeckCard
              key={card.id}
              ref={(handle) => {
                if (handle) handles.current.set(card.id, handle);
                return () => {
                  handles.current.delete(card.id);
                };
              }}
              card={card}
              depth={order.indexOf(card.id)}
              count={cards.length}
              isInteractive={!isEditing}
              maxHeight={topHeight}
              onThrow={(direction) => void next(direction)}
              measureRef={measureTop}
            />
          ))}
        </motion.div>
        <AnimatePresence>
          {isSpread ? <Spread cards={cards} topId={topId} onPick={bringToTop} /> : null}
        </AnimatePresence>

        {!isEditing && !hasMoved && cards.length > 1 ? (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute top-24 left-[calc(50%+22.5rem)] hidden w-40 rotate-[-6deg] font-hand text-2xl leading-tight @6xl:block"
          >
            <svg viewBox="0 0 60 30" className="mb-1 w-14 -scale-x-100 fill-none stroke-current stroke-2">
              <path
                d="M2 24 C 18 6, 38 4, 56 14 M48 6 l8 8 -10 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            throw it aside, there are more
          </p>
        ) : null}
      </div>

      {extras}
      <p className="sr-only" aria-live="polite">
        {hasMoved && top ? `Card ${position} of ${cards.length}: ${top.title}` : ''}
      </p>
    </div>
  );
}

function SpreadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.4]">
      <rect x="1.5" y="3" width="5" height="7" rx="1" transform="rotate(-8 4 6.5)" />
      <rect x="5.5" y="2.5" width="5" height="7" rx="1" />
      <rect x="9.5" y="3" width="5" height="7" rx="1" transform="rotate(8 12 6.5)" />
    </svg>
  );
}
