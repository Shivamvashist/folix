'use client';

import {
  motion,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { type PointerEvent, useRef } from 'react';

import { SERIF, SHALLOW } from './style';

/** A pointer closer than this pushes a word away, by at most `PUSH` pixels. */
const REACH = 120;
const PUSH = 34;

type Spot = { x: number; y: number } | null;

/** Words loose on the water. They part around the pointer and drift back once it has gone. */
export function DriftWords({ words, order }: { words: readonly string[]; order: number }) {
  const shouldReduceMotion = useReducedMotion();
  const listRef = useRef<HTMLUListElement>(null);
  const pointer = useMotionValue<Spot>(null);

  function handleMove(event: PointerEvent) {
    const box = listRef.current?.getBoundingClientRect();
    if (!box || shouldReduceMotion) return;
    pointer.set({ x: event.clientX - box.left, y: event.clientY - box.top });
  }

  return (
    <div onPointerMove={handleMove} onPointerLeave={() => pointer.set(null)} className="-m-8 p-8">
      <ul ref={listRef} className="relative flex flex-wrap justify-center gap-x-3 gap-y-4 @3xl:gap-x-4">
        {words.map((word, index) => (
          <Word key={`${word}-${index}`} word={word} order={order * 3 + index} pointer={pointer} />
        ))}
      </ul>
    </div>
  );
}

function Word({ word, order, pointer }: { word: string; order: number; pointer: MotionValue<Spot> }) {
  const ref = useRef<HTMLLIElement>(null);
  const x = useSpring(0, { stiffness: 60, damping: 9 });
  const y = useSpring(0, { stiffness: 60, damping: 9 });

  useMotionValueEvent(pointer, 'change', (at) => {
    const element = ref.current;
    if (!element) return;
    // Offsets ignore the push itself, so a word cannot chase its own movement.
    const dx = at ? element.offsetLeft + element.offsetWidth / 2 - at.x : 0;
    const dy = at ? element.offsetTop + element.offsetHeight / 2 - at.y : 0;
    const far = Math.hypot(dx, dy);
    const push = at && far < REACH ? (1 - far / REACH) * PUSH : 0;
    x.set(push === 0 ? 0 : (dx / Math.max(1, far)) * push);
    y.set(push === 0 ? 0 : (dy / Math.max(1, far)) * push);
  });

  return (
    <motion.li ref={ref} style={{ x, y }}>
      <span
        style={{ animationDelay: `${(order % 6) * -1.1}s`, animationDuration: `${6 + (order % 4)}s` }}
        className={`block animate-bob rounded-[1.4rem_1.6rem_1.5rem_0.5rem] px-5 py-2.5 text-lg shadow-[8px_16px_14px_oklch(0.42_0.06_210/0.16)] motion-reduce:animate-none @3xl:text-xl ${SERIF} ${SHALLOW}`}
      >
        {word}
      </span>
    </motion.li>
  );
}
