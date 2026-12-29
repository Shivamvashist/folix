'use client';

import { type ReactNode, useEffect, useState } from 'react';

import { SCROLL_TOP } from '../page';
import { useSky } from './sky';
import { FOCUS, LINE, MUTED, TITLE } from './style';

type TrailRowProps = {
  anchorId: string;
  title: string;
  note: ReactNode;
  /** The whole story. In the page from the start, folded away until the row is opened. */
  children: ReactNode;
  startsOpen: boolean;
};

/**
 * One project. The point beside the title runs out into a line under a hand, the sky behind turns
 * to the same project, and a press unfolds the story right below. Opening one never closes
 * another, so nothing above ever moves.
 */
export function TrailRow({ anchorId, title, note, children, startsOpen }: TrailRowProps) {
  const { look } = useSky();
  const [isOpen, setIsOpen] = useState(startsOpen);

  useEffect(() => {
    const openFromLink = () => {
      if (window.location.hash === `#${anchorId}`) setIsOpen(true);
    };
    const frame = requestAnimationFrame(openFromLink);
    window.addEventListener('hashchange', openFromLink);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openFromLink);
    };
  }, [anchorId]);

  return (
    <li
      id={anchorId}
      data-trail={anchorId}
      onPointerEnter={(event) => (event.pointerType === 'mouse' ? look([anchorId]) : undefined)}
      onPointerLeave={(event) => (event.pointerType === 'mouse' ? look(null) : undefined)}
      className={`border-t ${LINE} ${SCROLL_TOP}`}
    >
      <div className="group/row relative py-6 @3xl:py-7">
        <h3 className={`text-[clamp(1.6rem,3.1cqi,2.5rem)] leading-[1.12] ${TITLE}`}>
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={`${anchorId}-story`}
            onFocus={() => look([anchorId])}
            onBlur={() => look(null)}
            onClick={() => {
              look([anchorId]);
              setIsOpen((open) => !open);
            }}
            className={`flex w-full items-start gap-4 rounded-md text-left before:absolute before:inset-0 @3xl:gap-6 ${FOCUS}`}
          >
            <span
              aria-hidden="true"
              className={`mt-[0.52em] h-[3px] w-6 shrink-0 rounded-full transition-[clip-path,background-color] duration-300 ease-out motion-reduce:transition-none @3xl:w-10 ${
                isOpen
                  ? 'bg-(--t-accent) [clip-path:inset(0_0_0_0_round_2px)]'
                  : 'bg-current [clip-path:inset(0_calc(100%-3px)_0_0_round_2px)] group-hover/row:[clip-path:inset(0_0_0_0_round_2px)]'
              }`}
            />
            <span className="min-w-0 text-balance">{title}</span>
          </button>
        </h3>
        <div className={`mt-1.5 pl-10 @3xl:pl-16 ${MUTED}`}>{note}</div>
      </div>
      <div
        id={`${anchorId}-story`}
        inert={!isOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="min-h-0 overflow-clip">
          <div className="pt-1 pb-10 pl-10 @3xl:pl-16">{children}</div>
        </div>
      </div>
    </li>
  );
}

type LooksAtProps = { targetIds: readonly string[]; className?: string; children: ReactNode };

/** Anything else that points at the sky: a role at its own trail, a skill at all that used it. */
export function LooksAt({ targetIds, className, children }: LooksAtProps) {
  const { look } = useSky();
  if (targetIds.length === 0) return <div className={className}>{children}</div>;
  return (
    <div onPointerEnter={() => look(targetIds)} onPointerLeave={() => look(null)} className={className}>
      {children}
    </div>
  );
}
