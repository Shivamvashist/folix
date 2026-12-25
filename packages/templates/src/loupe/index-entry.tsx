'use client';

import type { ReactNode } from 'react';

import { useTable } from './light-table';
import { toFrameNumber } from './sheet-face';
import { FOCUS, MUTED } from './style';

export type Mention = { index: number; targetId: string; title: string };

/**
 * One line of the index: a skill and the frames it appears in, as the back of a book does it.
 * Resting on the line picks those frames out on the sheet.
 */
export function IndexEntry({ children, mentions }: { children: ReactNode; mentions: readonly Mention[] }) {
  const { light } = useTable();
  const hasMentions = mentions.length > 0;
  return (
    <li
      onPointerEnter={hasMentions ? () => light(mentions.map(({ index }) => index)) : undefined}
      onPointerLeave={hasMentions ? () => light(null) : undefined}
      className="group/entry flex break-inside-avoid items-baseline gap-2 py-1 leading-snug"
    >
      <span className="max-w-full [overflow-wrap:break-word]">{children}</span>
      {hasMentions ? (
        <>
          <span
            aria-hidden="true"
            className="min-w-4 flex-1 translate-y-[-0.2em] border-b border-dotted border-(--muted) opacity-50 transition-opacity duration-150 group-hover/entry:opacity-100"
          />
          <span className={`flex flex-wrap justify-end gap-x-2.5 text-[0.95rem] ${MUTED}`}>
            {mentions.map(({ index, targetId, title }) => (
              <a
                key={targetId}
                href={`#${targetId}`}
                aria-label={title}
                onFocus={() => light([index])}
                onBlur={() => light(null)}
                className={`rounded-sm tabular-nums underline-offset-4 transition-colors duration-150 group-hover/entry:text-(--ink) hover:underline ${FOCUS}`}
              >
                {toFrameNumber(index)}
              </a>
            ))}
          </span>
        </>
      ) : null}
    </li>
  );
}
