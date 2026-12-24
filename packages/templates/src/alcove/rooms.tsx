'use client';

import { motion, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useState } from 'react';

import { Diorama } from './diorama';
import { FOCUS, MUTED } from './style';

export type Room = {
  anchorId: string;
  head: ReactNode;
  /** Year and role, one quiet line. */
  note: ReactNode;
  body: ReactNode;
  actions: ReactNode;
};

type RoomsProps = { items: readonly Room[]; isEditing: boolean };

/**
 * Projects as a wall of niches. Opening one widens it to the full row and brings the story out
 * beside the scene, while the others slide over to make room. Every story is in the page from
 * the start, only hidden, and `#work-<id>` arrives with that niche open.
 */
export function Rooms({ items, isEditing }: RoomsProps) {
  const shouldReduceMotion = useReducedMotion();
  // A single project has the wall to itself, so it starts open.
  const [openId, setOpenId] = useState<string | null>(
    items.length === 1 ? (items[0]?.anchorId ?? null) : null,
  );

  useEffect(() => {
    if (isEditing) return;
    function openFromHash() {
      const id = window.location.hash.slice(1);
      if (id.startsWith('work-')) setOpenId(id);
    }
    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener('hashchange', openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openFromHash);
    };
  }, [isEditing]);

  const isCalm = isEditing || Boolean(shouldReduceMotion);
  // An odd number of closed niches would leave a hole at the end: the last one fills its row.
  const closed = items.filter((item) => item.anchorId !== openId);
  const loneId = closed.length % 2 === 1 ? closed[closed.length - 1]?.anchorId : undefined;

  return (
    <ul className="grid grid-flow-dense gap-x-10 gap-y-14 @3xl:grid-cols-2 @3xl:gap-y-20">
      {items.map((item, index) => {
        const isOpen = isEditing || openId === item.anchorId;
        const isWide = isOpen || item.anchorId === loneId;
        const toggle = () => setOpenId(isOpen ? null : item.anchorId);
        return (
          <motion.li
            key={item.anchorId}
            id={item.anchorId}
            layout={isCalm ? false : 'position'}
            transition={{ type: 'spring', stiffness: 170, damping: 26 }}
            className={`group relative scroll-mt-10 ${isWide ? '@3xl:col-span-2 @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] @3xl:items-start @3xl:gap-14' : ''}`}
          >
            {item.actions}
            <div onClick={isEditing ? undefined : toggle} className={isEditing ? '' : 'cursor-pointer'}>
              <Diorama
                index={index + 1}
                isStill={isEditing}
                className={`aspect-[4/3] w-full ${isEditing ? 'max-w-sm' : ''}`}
              />
            </div>
            <div className="pt-6">
              <h3 className="font-alcove text-[clamp(1.5rem,3.4cqi,2rem)] leading-tight font-semibold tracking-[-0.02em] text-balance">
                {isEditing ? (
                  item.head
                ) : (
                  <button
                    type="button"
                    onClick={toggle}
                    aria-expanded={isOpen}
                    aria-controls={`${item.anchorId}-story`}
                    className={`group/open flex w-full items-start justify-between gap-5 rounded-lg text-left ${FOCUS}`}
                  >
                    <span>{item.head}</span>
                    <Notch isOpen={isOpen} />
                  </button>
                )}
              </h3>
              <div className={`mt-1.5 text-[0.95rem] ${MUTED}`}>{item.note}</div>
              <motion.div
                id={`${item.anchorId}-story`}
                hidden={!isOpen}
                initial={false}
                animate={{ opacity: isOpen ? 1 : 0, y: isOpen ? 0 : 14 }}
                transition={isCalm || !isOpen ? { duration: 0 } : { duration: 0.45, delay: 0.12 }}
                className="pt-6"
              >
                {item.body}
              </motion.div>
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}

/** A small round hole with a peg in it: the peg slides across when the niche is open. */
export function Notch({ isOpen }: { isOpen: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="mt-1.5 flex h-6 w-10 shrink-0 items-center rounded-full bg-(--hollow) px-1 shadow-(--carve)"
    >
      <span
        className={`size-4 rounded-full shadow-[calc(var(--lx)*3px)_2px_4px_oklch(0.36_0.05_45/0.35),inset_0_1px_0_oklch(1_0_0/0.7)] transition-[translate,background-color] duration-300 ease-[cubic-bezier(0.34,1.6,0.5,1)] ${isOpen ? 'translate-x-4 bg-(--t-accent)' : 'bg-(--lit) group-hover/open:translate-x-1'}`}
      />
    </span>
  );
}
