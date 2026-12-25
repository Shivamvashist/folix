'use client';

import { motion, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { useIsWide } from '../use-is-wide';
import { Diorama } from './diorama';
import { CARVED, FOCUS, MUTED } from './style';

export type Room = {
  anchorId: string;
  head: ReactNode;
  /** Year and role, one quiet line. */
  note: ReactNode;
  body: ReactNode;
  actions: ReactNode;
};

type Choice = { id: string; isLink: boolean };
type RoomsProps = { items: readonly Room[]; isEditing: boolean };

/** Where the list and the open project stand side by side: `@3xl`, in pixels. */
const SIDE_BY_SIDE = 768;

/** With more projects than this the list is set tighter, so it still fits next to an open story. */
const ROOMY = 5;

/** How far a story may start above its place before the page moves for it, in pixels. */
const SLACK = 28;

const SCROLL_TOP = 'scroll-mt-[calc(var(--page-top,0px)+2rem)]';
const TITLE = 'font-alcove leading-tight font-semibold tracking-[-0.02em] text-balance';

/**
 * Projects as a list of small niches with one open niche beside it. Nothing in the list ever
 * moves: on a wide page the open project changes in place and stays in view, on a narrow one it
 * opens right below its own title and the others are left as they are. Every story is in the
 * page from the start, and `#work-<id>` arrives with that project open.
 */
export function Rooms({ items, isEditing }: RoomsProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const isWide = useIsWide(listRef, SIDE_BY_SIDE);
  const isStill = useReducedMotion() === true;
  const first = items[0]?.anchorId ?? '';
  // Side by side one project is always open. One below the other, any number can be.
  const [current, setCurrent] = useState(first);
  const [opened, setOpened] = useState<readonly string[]>([first]);
  // The last thing chosen, by hand or by a link. A new object each time, so choosing twice counts.
  const [choice, setChoice] = useState<Choice | null>(null);
  const shown = items.some((item) => item.anchorId === current) ? current : first;

  useEffect(() => {
    if (isEditing) return;
    function openFromHash() {
      const id = window.location.hash.slice(1);
      if (!id.startsWith('work-')) return;
      setCurrent(id);
      setOpened((ids) => (ids.includes(id) ? ids : [...ids, id]));
      setChoice({ id, isLink: true });
    }
    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener('hashchange', openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openFromHash);
    };
  }, [isEditing]);

  useEffect(() => {
    if (!choice) return;
    showFromTop(choice);
    if (!choice.isLink) return;
    // The browser is still on its way to the link's target, and ends up there whatever we do now.
    const settle = () => showFromTop(choice);
    window.addEventListener('scrollend', settle, { once: true });
    const timer = setTimeout(() => window.removeEventListener('scrollend', settle), 1500);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scrollend', settle);
    };
  }, [choice]);

  if (isEditing) return <OpenRooms items={items} />;
  const isTight = items.length > ROOMY;

  function choose(id: string) {
    setCurrent(id);
    setChoice({ id, isLink: false });
    setOpened((ids) => {
      if (!ids.includes(id)) return [...ids, id];
      return isWide ? ids : ids.filter((other) => other !== id);
    });
  }

  return (
    // The last row takes up whatever the open story needs, so the rows of the list keep their size.
    <ul
      ref={listRef}
      style={{ gridTemplateRows: `repeat(${items.length}, auto) 1fr` }}
      className="grid gap-x-12 @3xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @5xl:gap-x-16"
    >
      {items.map((item, index) => {
        const isCurrent = item.anchorId === shown;
        const isOpen = opened.includes(item.anchorId);
        return (
          <li key={item.anchorId} className="@3xl:contents">
            <div
              id={item.anchorId}
              className={`group/open relative isolate -mx-3 flex items-center gap-4 rounded-3xl @3xl:col-start-1 @5xl:gap-5 ${isTight ? 'p-3 @3xl:py-2' : 'p-3 @3xl:mb-1'} ${SCROLL_TOP}`}
            >
              {isCurrent ? (
                <motion.span
                  aria-hidden="true"
                  layoutId="alcove-slot"
                  transition={isStill ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 30 }}
                  style={{ borderRadius: 24 }}
                  className={`absolute inset-0 -z-10 hidden @3xl:block ${CARVED}`}
                />
              ) : null}
              <Diorama
                index={index + 1}
                className={`aspect-[4/3] w-20 shrink-0 ${isTight ? '@3xl:w-14' : '@5xl:w-24'}`}
              />
              <div className="min-w-0 flex-1">
                <h3
                  className={`${isTight ? 'text-[1.15rem]' : 'text-[clamp(1.2rem,2cqi,1.45rem)]'} ${TITLE}`}
                >
                  <button
                    type="button"
                    onClick={() => choose(item.anchorId)}
                    aria-expanded={isWide ? isCurrent : isOpen}
                    aria-controls={`${item.anchorId}-story`}
                    className={`w-full rounded-lg text-left before:absolute before:inset-0 before:rounded-3xl ${FOCUS}`}
                  >
                    <span className={isTight ? '@3xl:line-clamp-2' : ''}>{item.head}</span>
                  </button>
                </h3>
                <div className={`mt-1 text-[0.95rem] ${isTight ? '@3xl:mt-0.5 @3xl:text-sm' : ''} ${MUTED}`}>
                  {item.note}
                </div>
              </div>
              <span className="@3xl:hidden">
                <Notch isOpen={isOpen} />
              </span>
              <span className="hidden @3xl:block">
                <Notch isOpen={isCurrent} />
              </span>
            </div>
            <div
              id={`${item.anchorId}-story`}
              style={{ gridRow: `1 / span ${items.length + 1}` }}
              className={`pt-5 pb-10 transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none @3xl:sticky @3xl:top-[calc(var(--page-top,0px)+2rem)] @3xl:col-start-2 @3xl:self-start @3xl:py-0 starting:translate-y-3 starting:opacity-0 ${isOpen ? 'block' : 'hidden'} ${isCurrent ? '@3xl:block' : '@3xl:hidden'}`}
            >
              <Diorama index={index + 1} className="aspect-[4/3] w-full @3xl:aspect-[3/2]" />
              <div className="pt-7">{item.body}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * A story longer than the window runs out of room to stay in view near the end of the list, and
 * would begin above the top. Then the page moves up just enough to read it from the start.
 */
function showFromTop({ id }: Choice) {
  const story = document.getElementById(`${id}-story`);
  const style = story ? getComputedStyle(story) : null;
  if (!story || style?.position !== 'sticky') return;
  const above = story.getBoundingClientRect().top - parseFloat(style.top);
  if (above >= -SLACK) return;
  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({ top: above, behavior: isStill ? 'instant' : 'smooth' });
}

/** In the editor every project is open, one below the other. */
function OpenRooms({ items }: { items: readonly Room[] }) {
  return (
    <ul className="space-y-16">
      {items.map((item, index) => (
        <li key={item.anchorId} id={item.anchorId} className={`group relative ${SCROLL_TOP}`}>
          {item.actions}
          <Diorama index={index + 1} isStill className="aspect-[4/3] w-full max-w-sm" />
          <h3 className={`pt-6 text-[clamp(1.5rem,3.4cqi,2rem)] ${TITLE}`}>{item.head}</h3>
          <div className={`mt-1.5 text-[0.95rem] ${MUTED}`}>{item.note}</div>
          <div className="pt-6">{item.body}</div>
        </li>
      ))}
    </ul>
  );
}

/** A small round hole with a peg in it: the peg slides across when the niche is open. */
export function Notch({ isOpen }: { isOpen: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-6 w-10 shrink-0 items-center rounded-full bg-(--hollow) px-1 shadow-(--carve)"
    >
      <span
        className={`size-4 rounded-full shadow-[calc(var(--lx)*3px)_2px_4px_oklch(0.36_0.05_45/0.35),inset_0_1px_0_oklch(1_0_0/0.7)] transition-[translate,background-color] duration-300 ease-[cubic-bezier(0.34,1.6,0.5,1)] ${isOpen ? 'translate-x-4 bg-(--t-accent)' : 'bg-(--lit) group-hover/open:translate-x-1'}`}
      />
    </span>
  );
}
