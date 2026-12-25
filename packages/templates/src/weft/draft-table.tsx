'use client';

import { useState } from 'react';

import type { Draft } from './draft-data';
import { FLANNEL, FOCUS, MUTED } from './style';

type Spot = { row: number | null; column: number };

const CELL = 'size-[clamp(0.9rem,2.2cqi,1.75rem)]';

/**
 * Tools against work, drawn the way weavers write a pattern down: a filled square where the two
 * cross. Resting on a square names both, and the names along the top lead to the work itself.
 */
export function DraftTable({ columns, rows }: Draft) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const column = spot ? columns[spot.column] : undefined;
  const row = spot?.row === null || spot === null ? undefined : rows[spot.row];
  const isUsed = row?.marks[spot?.column ?? 0];

  return (
    <div className="w-fit max-w-full" onPointerLeave={() => setSpot(null)}>
      {/* More work than fits scrolls sideways in here, with the names of the tools staying put. */}
      <div className="overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
        <table className="border-separate border-spacing-0">
          <caption className="sr-only">Which tools were used in which project or role</caption>
          <thead>
            <tr>
              <td className={`sticky left-0 z-10 ${FLANNEL}`} />
              {columns.map((piece, at) => (
                <th key={piece.href} scope="col" className="p-0 pb-2.5 align-bottom">
                  <a
                    href={piece.href}
                    onPointerEnter={() => setSpot({ row: null, column: at })}
                    onFocus={() => setSpot({ row: null, column: at })}
                    onBlur={() => setSpot(null)}
                    className={`mx-auto block max-h-40 rotate-180 truncate text-left text-[clamp(0.65rem,1.3cqi,0.875rem)] leading-tight font-normal transition-colors duration-150 [writing-mode:vertical-rl] ${spot?.column === at ? '' : MUTED} ${FOCUS}`}
                  >
                    {piece.title}
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ tool, marks }, rowAt) => (
              <tr key={tool}>
                <th
                  scope="row"
                  className={`sticky left-0 z-10 max-w-28 truncate pr-3 text-left text-sm font-normal transition-colors duration-150 @3xl:max-w-40 @3xl:pr-4 @3xl:text-[0.95rem] ${FLANNEL} ${spot?.row === rowAt ? '' : MUTED}`}
                >
                  {tool}
                </th>
                {marks.map((isMarked, at) => {
                  const isCrossed = spot !== null && (spot.row === rowAt || spot.column === at);
                  const isHere = spot?.row === rowAt && spot.column === at;
                  return (
                    <td
                      key={columns[at]?.href}
                      onPointerEnter={() => setSpot({ row: rowAt, column: at })}
                      className={`border-t border-l border-[oklch(0.25_0.03_265/0.16)] p-0 transition-colors duration-150 ${at === marks.length - 1 ? 'border-r' : ''} ${rowAt === rows.length - 1 ? 'border-b' : ''} ${isCrossed ? 'bg-[color-mix(in_oklab,var(--t-accent)_22%,transparent)]' : ''}`}
                    >
                      <span className={`grid place-items-center ${CELL}`}>
                        {isMarked ? (
                          <>
                            <span className="sr-only">Used</span>
                            <span
                              aria-hidden="true"
                              className={`size-full transition-[scale,background-color] duration-150 ease-out motion-reduce:transition-none ${isHere ? 'scale-[0.82] bg-(--t-accent-text)' : 'bg-[oklch(0.25_0.03_265)]'}`}
                            />
                          </>
                        ) : null}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p aria-hidden="true" className={`mt-4 min-h-10 max-w-sm text-sm leading-5 ${MUTED}`}>
        {column ? (
          <>
            {row ? <span className="font-medium text-[oklch(0.25_0.03_265)]">{row.tool} </span> : null}
            {row ? (isUsed ? 'was used in ' : 'was not used in ') : null}
            {column.title}
          </>
        ) : (
          'A filled square means the tool was used there.'
        )}
      </p>
    </div>
  );
}
