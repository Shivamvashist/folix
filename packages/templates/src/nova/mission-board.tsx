'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';

import { DISPLAY, EASE, FAINT, GLOW, HUD, LINE, MUTED } from './style';

export type Mission = {
  anchorId: string;
  code: string;
  title: string;
  year: string;
  /** One line under the title in the list. */
  brief: string;
  detail: ReactNode;
  /** In the editor: the editable header. */
  head: ReactNode;
  actions: ReactNode;
};

/**
 * The missions (projects). A list of rows; one opens as a holographic debrief over the page,
 * with arrow keys to move between missions and Escape to close. `#work-<id>` opens it from a
 * link. In the editor there is no overlay: every debrief is inline under its row, editable.
 */
export function MissionBoard({ missions, isEditing }: { missions: Mission[]; isEditing: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const position = missions.findIndex((mission) => mission.anchorId === openId);
  const open = position >= 0 ? missions[position] : undefined;

  function show(id: string | null) {
    setOpenId(id);
    window.history.replaceState(null, '', id ? `#${id}` : window.location.pathname);
  }

  function step(delta: number) {
    if (position < 0) return;
    const next = missions[(position + delta + missions.length) % missions.length];
    if (next) show(next.anchorId);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') show(null);
    else if (event.key === 'ArrowRight') step(1);
    else if (event.key === 'ArrowLeft') step(-1);
  });

  useEffect(() => {
    if (isEditing) return;
    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (missions.some((mission) => mission.anchorId === id)) setOpenId(id);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [isEditing, missions]);

  const isOpen = open !== undefined;
  useEffect(() => {
    if (!isOpen) return;
    const handle = (event: KeyboardEvent) => onKey(event);
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', handle);
    closeRef.current?.focus();
    return () => {
      document.documentElement.style.overflow = previous;
      window.removeEventListener('keydown', handle);
      returnTo.current?.focus();
    };
  }, [isOpen]);

  if (isEditing) {
    return (
      <ol className="space-y-6">
        {missions.map((mission) => (
          <li key={mission.anchorId} id={mission.anchorId} className={`group relative border-t pt-5 ${LINE}`}>
            {mission.actions}
            {mission.head}
            <div className="mt-4">{mission.detail}</div>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <>
      <ol className={`divide-y border-y ${LINE} divide-[oklch(0.82_0.05_230/0.14)]`}>
        {missions.map((mission) => (
          <li key={mission.anchorId} id={mission.anchorId} className="scroll-mt-16">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={(event) => {
                returnTo.current = event.currentTarget;
                show(mission.anchorId);
              }}
              className="group/row relative flex w-full items-center gap-4 py-4 text-left outline-none focus-visible:bg-(--t-accent)/10"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-0.5 origin-top scale-y-0 bg-(--t-accent) transition-transform duration-300 group-hover/row:scale-y-100"
              />
              <span className={`${HUD} w-12 shrink-0 pl-3 ${FAINT} group-hover/row:text-(--t-accent-text)`}>
                {mission.code}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`${DISPLAY} block text-lg leading-snug font-medium text-balance`}>
                  {mission.title}
                </span>
                {mission.brief ? (
                  <span className={`mt-0.5 line-clamp-1 text-sm ${MUTED}`}>{mission.brief}</span>
                ) : null}
              </span>
              <span className={`${HUD} hidden shrink-0 @2xl:block ${FAINT}`}>{mission.year}</span>
              <span
                aria-hidden="true"
                className={`${HUD} shrink-0 transition-transform group-hover/row:translate-x-1 ${GLOW}`}
              >
                Open ▸
              </span>
            </button>
            {/* The whole story is in the page from the start, so search engines find it. */}
            <div hidden>{mission.detail}</div>
          </li>
        ))}
      </ol>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="debrief"
            className="fixed inset-0 z-[60] flex items-center justify-center p-3 @2xl:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          >
            <div className="absolute inset-0 bg-[oklch(0.08_0.02_265/0.78)]" onClick={() => show(null)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Mission ${open.code}: ${open.title}`}
              initial={{ scaleY: 0.03, opacity: 0 }}
              animate={{ scaleY: 1, opacity: 1 }}
              exit={{ scaleY: 0.03, opacity: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.38, ease: EASE }}
              className={`relative flex max-h-[86svh] w-full max-w-2xl flex-col border bg-[oklch(0.16_0.03_258/0.94)] shadow-[0_0_60px_-10px_color-mix(in_oklch,var(--t-accent)_45%,transparent)] ${LINE}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg_in_srgb,oklch(1_0_0/0.025)_0px,oklch(1_0_0/0.025)_1px,transparent_1px,transparent_4px)]"
              />
              <div className={`flex items-center justify-between gap-3 border-b px-5 py-3 ${LINE}`}>
                <p className={`${HUD} ${GLOW}`}>Debrief / {open.code}</p>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => show(null)}
                  className={`${HUD} ${MUTED} rounded px-2 py-1 outline-none hover:text-(--t-accent-text) focus-visible:ring-2 focus-visible:ring-(--t-accent)`}
                >
                  Close [Esc]
                </button>
              </div>
              <motion.div
                key={open.anchorId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.3, delay: 0.12 }}
                className="relative overflow-y-auto px-5 py-6 @2xl:px-8"
              >
                {open.detail}
              </motion.div>
              {missions.length > 1 ? (
                <div className={`flex items-center justify-between border-t px-5 py-3 ${LINE} ${HUD}`}>
                  <button type="button" onClick={() => step(-1)} className="hover:text-(--t-accent-text)">
                    ◂ Previous
                  </button>
                  <span className={FAINT}>
                    {position + 1} / {missions.length}
                  </span>
                  <button type="button" onClick={() => step(1)} className="hover:text-(--t-accent-text)">
                    Next ▸
                  </button>
                </div>
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
