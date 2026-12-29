'use client';

import { type ReactNode, useEffect, useState } from 'react';

import { readHash, SCROLL_TOP } from '../page';
import { FAINT, LINE, SERIF } from './style';

export type InkProject = {
  /** The anchor id, `work-<id>`, so one project can be linked to. */
  anchorId: string;
  number: string;
  title: string;
  year: string;
  /** In the editor: the editable title row. */
  head: ReactNode;
  body: ReactNode;
  /** Move and remove controls, in the editor only. */
  actions: ReactNode;
};

/**
 * The work, as a quiet list of rows that open in place. Short to scan, with the story one click
 * away. A link to `#work-<id>` opens that row. In the editor every row is open, because a
 * closed row cannot be edited. Closed bodies stay in the page for search engines and are
 * `inert`, so keyboard and screen readers skip them.
 */
export function ProjectList({ items, isEditing }: { items: InkProject[]; isEditing: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (isEditing) return;
    const fromHash = () => {
      const id = readHash();
      if (items.some((item) => item.anchorId === id)) setOpenId(id);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [isEditing, items]);

  function toggle(id: string) {
    const next = openId === id ? null : id;
    setOpenId(next);
    window.history.replaceState(null, '', next ? `#${next}` : window.location.pathname);
  }

  return (
    <ol className="-mt-6">
      {items.map((item) => {
        const isOpen = isEditing || openId === item.anchorId;
        return (
          <li
            key={item.anchorId}
            id={item.anchorId}
            className={`group relative ${SCROLL_TOP} border-b ${LINE}`}
          >
            {item.actions}
            {isEditing ? (
              <div className="py-5">{item.head}</div>
            ) : (
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${item.anchorId}-body`}
                data-ink={isOpen ? 'close' : 'open'}
                onClick={() => toggle(item.anchorId)}
                className="group/row flex w-full items-baseline gap-4 py-5 text-left outline-none focus-visible:bg-[color-mix(in_oklch,var(--t-accent)_14%,transparent)]"
              >
                <span className={`w-6 shrink-0 font-sans text-xs tabular-nums ${FAINT}`}>{item.number}</span>
                <span
                  className={`${SERIF} relative min-w-0 flex-1 text-[1.45rem] leading-snug transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:translate-x-1.5`}
                >
                  {item.title}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-(--t-accent) transition-transform duration-500 group-hover/row:scale-x-100"
                  />
                </span>
                <span className={`shrink-0 font-sans text-xs tabular-nums ${FAINT}`}>{item.year}</span>
                <span
                  aria-hidden="true"
                  className={`relative size-3 shrink-0 self-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'rotate-[135deg]' : ''}`}
                >
                  <span className="absolute top-1/2 left-0 h-px w-3 bg-current" />
                  <span className="absolute top-0 left-1/2 h-3 w-px bg-current" />
                </span>
              </button>
            )}
            <div
              id={`${item.anchorId}-body`}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="pb-8 pl-10">{item.body}</div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
