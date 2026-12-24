'use client';

import { motion, useReducedMotion } from 'motion/react';
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';

import { PAD, PAD_RIM, SERIF, SHALLOW } from './style';

export type PadItem = {
  anchorId: string;
  title: string;
  year: string;
  /** Everything about the project, shown under the pads. */
  panel: ReactNode;
};

/** A disc with a slice taken out, as lily pads have. */
const LEAF = 'M112 100 L189.6 120.7 A92 92 0 1 1 189.6 79.3 Z';
const TURNS = [-48, 128, 212, 64, 300, 170];
/** Pads sit a little out of line with each other. */
const DRIFTS = ['', 'mt-8 @3xl:mt-14', 'mt-2 @3xl:mt-4', 'mt-6 @3xl:mt-16'];

/**
 * Projects as lily pads. Choosing one sets a flower open on it and brings its story up from
 * under the water. They work as tabs: arrow keys move between pads, `#work-<id>` opens one,
 * and every story is in the page from the start.
 */
export function Pads({ items }: { items: readonly PadItem[] }) {
  const shouldReduceMotion = useReducedMotion();
  const [openId, setOpenId] = useState(items[0]?.anchorId ?? '');
  const tabsRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    function openFromHash() {
      const id = window.location.hash.slice(1);
      if (!id.startsWith('work-')) return;
      setOpenId(id);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'center' }));
    }
    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener('hashchange', openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openFromHash);
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const last = items.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = items[targets[event.key] ?? -1];
    if (!next) return;
    event.preventDefault();
    setOpenId(next.anchorId);
    tabsRef.current.get(next.anchorId)?.focus();
  }

  // A link to a project that no longer exists falls back to the first one.
  const shown = items.some((item) => item.anchorId === openId) ? openId : items[0]?.anchorId;

  return (
    <div>
      <div
        role="tablist"
        aria-label="Projects"
        className="flex flex-wrap justify-center gap-x-3 gap-y-6 @3xl:gap-x-10"
      >
        {items.map((item, index) => {
          const isOpen = item.anchorId === shown;
          return (
            <div key={item.anchorId} role="presentation" className={DRIFTS[index % DRIFTS.length]}>
              <button
                ref={(element) => {
                  if (element) tabsRef.current.set(item.anchorId, element);
                  else tabsRef.current.delete(item.anchorId);
                }}
                type="button"
                role="tab"
                id={`${item.anchorId}-pad`}
                aria-selected={isOpen}
                aria-controls={item.anchorId}
                tabIndex={isOpen ? 0 : -1}
                onClick={() => setOpenId(item.anchorId)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className="group/pad relative block size-38 rounded-full outline-none @md:size-44 @3xl:size-56"
              >
                <Leaf turn={TURNS[index % TURNS.length] ?? 0} order={index} isOpen={isOpen}>
                  <span className={`${SERIF} line-clamp-3 text-base leading-tight text-balance @3xl:text-xl`}>
                    {item.title}
                  </span>
                  {item.year ? <span className="mt-1.5 block text-xs @3xl:text-sm">{item.year}</span> : null}
                </Leaf>
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-10 @3xl:mt-14">
        {items.map((item) => {
          const isOpen = item.anchorId === shown;
          return (
            <motion.div
              key={item.anchorId}
              id={item.anchorId}
              role="tabpanel"
              aria-labelledby={`${item.anchorId}-pad`}
              hidden={!isOpen}
              initial={false}
              animate={isOpen ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 34, scale: 0.97 }}
              transition={
                shouldReduceMotion || !isOpen
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 120, damping: 19 }
              }
              className={`mx-auto max-w-3xl rounded-[2.25rem] p-7 @3xl:p-12 ${SHALLOW}`}
            >
              {item.panel}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

type LeafProps = { turn: number; order: number; isOpen: boolean; children: ReactNode };

/** One pad: the leaf, its shadow far below, the words, and a flower that opens with it. */
export function Leaf({ turn, order, isOpen, children }: LeafProps) {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className={`absolute inset-0 size-full blur-[5px] transition-transform duration-500 ${isOpen ? 'translate-x-2 translate-y-3' : 'translate-x-5 translate-y-8 group-hover/pad:translate-x-3 group-hover/pad:translate-y-5'}`}
      >
        <path d={LEAF} fill="oklch(0.42 0.06 210 / 0.2)" transform={`rotate(${turn} 100 100)`} />
      </svg>
      <span
        className="absolute inset-0 animate-bob motion-reduce:animate-none"
        style={{ animationDelay: `${order * -1.3}s`, animationDuration: `${7 + (order % 3)}s` }}
      >
        <span
          className={`absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.34,1.6,0.5,1)] motion-reduce:transition-none ${isOpen ? 'scale-100' : 'scale-95 group-hover/pad:scale-[0.98] group-hover/pad:rotate-3'}`}
        >
          <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute inset-0 size-full">
            <g transform={`rotate(${turn} 100 100)`}>
              <path d={LEAF} fill={PAD} stroke={PAD_RIM} strokeWidth="2.5" strokeLinejoin="round" />
              <g stroke={PAD_RIM} strokeWidth="1.2" strokeLinecap="round" opacity="0.55">
                {[50, 90, 130, 180, 230, 270, 310].map((angle) => (
                  <path key={angle} d="M128 100 H176" transform={`rotate(${angle} 100 100)`} />
                ))}
              </g>
            </g>
          </svg>
          <Flower isOpen={isOpen} />
        </span>
        <span className="absolute inset-0 grid place-content-center px-7 text-center text-[oklch(0.25_0.04_215)] group-focus-visible/pad:underline group-focus-visible/pad:decoration-2 group-focus-visible/pad:underline-offset-4 @3xl:px-9">
          {children}
        </span>
      </span>
    </>
  );
}

const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

/** A water lily. Its petals unfold one after another when the pad is chosen. */
function Flower({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-30 -30 60 60"
      className="absolute top-[2%] right-[4%] size-[27%] overflow-visible drop-shadow-[4px_7px_5px_oklch(0.42_0.06_210/0.3)]"
    >
      {PETALS.map((angle, index) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <ellipse
            cx="0"
            cy="-14"
            rx="7"
            ry="14"
            fill={index % 2 ? 'oklch(0.99 0.008 20)' : 'color-mix(in oklch, var(--t-accent) 22%, white)'}
            className="transition-transform duration-500 ease-[cubic-bezier(0.34,1.5,0.5,1)] motion-reduce:transition-none"
            style={{ transform: `scale(${isOpen ? 1 : 0})`, transitionDelay: `${isOpen ? index * 35 : 0}ms` }}
          />
        </g>
      ))}
      <circle
        r="5.5"
        fill="oklch(0.86 0.15 90)"
        className="transition-transform duration-300 motion-reduce:transition-none"
        style={{ transform: `scale(${isOpen ? 1 : 0})` }}
      />
    </svg>
  );
}
