'use client';

import NumberFlow from '@number-flow/react';
import { motion, useReducedMotion } from 'motion/react';
import {
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

import { readHash, SCROLL_TOP } from '../page';
import { useEntrance } from '../use-entrance';
import { useIsWide } from '../use-is-wide';
import { LINE, MONO, MUTED } from './style';

export type IndexItem =
  | { kind: 'heading'; id: string; label: string; count: number }
  | { kind: 'add'; id: string; node: ReactNode }
  | {
      kind: 'entry';
      id: string;
      number: string;
      title: string;
      meta: string;
      /** Move and remove controls, in the editor only. */
      actions: ReactNode;
      panel: ReactNode;
    };

type Entry = Extract<IndexItem, { kind: 'entry' }>;

/** Container width at which the index becomes two columns (matches `@4xl`, 56rem). */
const WIDE_PX = 896;
const ARRIVES = {
  keyframes: { opacity: [0, 1], y: [18, 0], filter: ['blur(8px)', 'blur(0px)'] },
  duration: 0.55,
  ease: [0.22, 1, 0.36, 1] as const,
};

/**
 * The list on the left and the open entry on the right. One DOM for both layouts: every panel
 * sits right after its entry, so on a narrow screen the index reads as an accordion, and on a
 * wide one a grid lifts every panel into the right column, where only the open one shows.
 * Every panel is in the page for search engines; closed ones are `hidden`.
 */
export function IndexShell({ items, isEditing }: { items: IndexItem[]; isEditing: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const isWide = useIsWide(rootRef, WIDE_PX);
  const prefersReducedMotion = useReducedMotion();
  const entries = items.filter((item): item is Entry => item.kind === 'entry');
  const [openId, setOpenId] = useState<string | null>(entries[0]?.id ?? null);
  /** The first entry is there from the start. The ones picked later arrive. */
  const [hasChosen, setHasChosen] = useState(false);

  // On a wide screen something is always open. A removed entry falls back to the first.
  const open = entries.find((entry) => entry.id === openId) ?? (isWide ? entries[0] : undefined);
  const position = open ? entries.indexOf(open) : 0;

  function select(id: string) {
    if (id === open?.id) {
      if (!isWide) setOpenId(null);
      return;
    }
    setOpenId(id);
    setHasChosen(true);
    if (!isEditing) window.history.replaceState(null, '', `#${id}`);
  }

  // A shared link to one entry (`/name#work-checkout`) opens it.
  const entryIds = entries.map((entry) => entry.id).join(' ');
  useEffect(() => {
    if (isEditing) return;
    const id = readHash();
    if (id && entryIds.split(' ').includes(id)) {
      setOpenId(id);
      setHasChosen(true);
      // Panels change height above it, so wait until they have.
      const entry = rootRef.current?.querySelector(`[data-entry="${CSS.escape(id)}"]`);
      requestAnimationFrame(() => entry?.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
  }, [isEditing, entryIds]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const targets: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: entries.length - 1,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const entry = entries[Math.max(0, Math.min(entries.length - 1, next))];
    if (!entry) return;
    select(entry.id);
    rootRef.current?.querySelector<HTMLButtonElement>(`[data-entry="${entry.id}"]`)?.focus();
  }

  const rows = { '--rows': `repeat(${items.length}, auto) 1fr` } as CSSProperties;

  return (
    <div ref={rootRef}>
      <p className={`flex items-center justify-between pb-4 ${MONO} ${MUTED} @4xl:w-[min(24rem,34%)]`}>
        <span>Index</span>
        <span className="tabular-nums">
          <NumberFlow value={position} format={{ minimumIntegerDigits: 2 }} /> /{' '}
          {String(Math.max(0, entries.length - 1)).padStart(2, '0')}
        </span>
      </p>

      <div
        style={rows}
        className="group/list @4xl:grid @4xl:grid-cols-[minmax(16rem,24rem)_1fr] @4xl:[grid-template-rows:var(--rows)] @4xl:gap-x-[6cqi]"
      >
        {items.map((item) => {
          if (item.kind === 'heading') {
            return (
              <h2
                key={item.id}
                className={`mt-10 mb-1 flex justify-between first:mt-0 @4xl:col-start-1 ${MONO} ${MUTED}`}
              >
                <span>{item.label}</span>
                <span className="tabular-nums">{String(item.count).padStart(2, '0')}</span>
              </h2>
            );
          }
          if (item.kind === 'add') {
            return (
              <div key={item.id} className="py-3 @4xl:col-start-1">
                {item.node}
              </div>
            );
          }

          const index = entries.indexOf(item);
          const isOpen = item.id === open?.id;
          return (
            <Fragment key={item.id}>
              <div className="group relative @4xl:col-start-1">
                <button
                  type="button"
                  id={`${item.id}-entry`}
                  data-entry={item.id}
                  aria-expanded={isOpen}
                  aria-controls={`${item.id}-panel`}
                  onClick={() => select(item.id)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  className={`relative flex w-full items-baseline gap-4 border-b ${SCROLL_TOP} py-3 text-left transition-[opacity,padding] duration-300 outline-none focus-visible:bg-(--t-accent)/15 ${LINE} ${
                    isOpen ? 'pl-5' : 'opacity-70 group-hover/list:opacity-45 hover:opacity-100!'
                  }`}
                >
                  {isOpen ? (
                    <motion.span
                      layoutId="index-mark"
                      aria-hidden="true"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 520, damping: 40 }
                      }
                      className="absolute top-[1.15rem] left-0 size-2.5 bg-(--t-accent)"
                    />
                  ) : null}
                  <span className={`w-6 shrink-0 font-mono text-xs tabular-nums ${MUTED}`}>
                    {item.number}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[1.05rem] font-medium tracking-tight">
                    {item.title}
                  </span>
                  <span className={`shrink-0 font-mono text-xs ${MUTED}`}>{item.meta}</span>
                </button>
                {item.actions}
              </div>
              <section
                id={`${item.id}-panel`}
                aria-labelledby={`${item.id}-entry`}
                hidden={!isOpen}
                className="min-w-0 @4xl:col-start-2 @4xl:row-start-1 @4xl:[grid-row-end:-1]"
              >
                <Panel isOpen={isOpen} isAnimated={hasChosen && !prefersReducedMotion}>
                  {item.panel}
                </Panel>
              </section>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

type PanelProps = { isOpen: boolean; isAnimated: boolean; children: ReactNode };

function Panel({ isOpen, isAnimated, children }: PanelProps) {
  const panel = useEntrance(isOpen, isAnimated, ARRIVES);
  return (
    <div ref={panel} className="py-8 @4xl:sticky @4xl:top-[calc(var(--page-top,0px)+2rem)] @4xl:py-0">
      {children}
    </div>
  );
}
