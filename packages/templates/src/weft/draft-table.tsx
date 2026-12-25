'use client';

import { type PointerEvent, useState } from 'react';

import type { Draft } from './draft-data';
import { FLANNEL, FOCUS, MUTED } from './style';

type Spot = {
  row: number | null;
  column: number;
  /** Where the square lies in the table, in pixels. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the squares begin, below the names along the top. */
  head: number;
  /** The bands slide from one square to the next, but appear in place when the pointer arrives. */
  isGliding: boolean;
};

const CELL = 'size-[clamp(0.9rem,2.2cqi,1.75rem)]';
const BAND =
  'pointer-events-none absolute top-0 left-0 bg-[color-mix(in_oklab,var(--t-accent)_22%,transparent)] motion-reduce:transition-none';

/**
 * Tools against work, drawn the way weavers write a pattern down: a filled square where the two
 * cross. Resting on a square names both, and the names along the top lead to the work itself.
 * Nothing here changes size while it is used: the sentence below has a fixed place, so the
 * table never moves away from the pointer.
 */
export function DraftTable({ columns, rows }: Draft) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const column = spot ? columns[spot.column] : undefined;
  const row = spot === null || spot.row === null ? undefined : rows[spot.row];
  const isUsed = row?.marks[spot?.column ?? 0];

  function rest(square: HTMLElement | null, at: number, rowAt: number | null) {
    const table = square?.closest('table');
    if (!square || !table) return;
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = square;
    const head = table.tHead?.offsetHeight ?? 0;
    setSpot((last) => ({
      row: rowAt,
      column: at,
      left: offsetLeft,
      top: offsetTop,
      width: offsetWidth,
      height: offsetHeight,
      head,
      isGliding: last !== null,
    }));
  }

  // A finger lifts after every tap, and what it asked about should stay.
  function leave(event: PointerEvent) {
    if (event.pointerType !== 'touch') setSpot(null);
  }

  return (
    <div className="w-fit max-w-full min-w-[min(100%,16rem)]" onPointerLeave={leave}>
      {/* More work than fits scrolls sideways in here, with the names of the tools staying put. */}
      <div className="overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
        <div className="relative w-fit">
          {spot ? <Bands spot={spot} hasRow={spot.row !== null} /> : null}
          <table className="relative border-separate border-spacing-0">
            <caption className="sr-only">Which tools were used in which project or role</caption>
            <thead>
              <tr>
                <td className={`sticky left-0 z-10 ${FLANNEL}`} />
                {columns.map((piece, at) => (
                  <th key={piece.href} scope="col" className="p-0 pb-2.5 align-bottom">
                    <a
                      href={piece.href}
                      onPointerEnter={(event) => rest(event.currentTarget.closest('th'), at, null)}
                      onFocus={(event) => rest(event.currentTarget.closest('th'), at, null)}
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
                  {marks.map((isMarked, at) => (
                    <td
                      key={columns[at]?.href}
                      onPointerEnter={(event) => rest(event.currentTarget, at, rowAt)}
                      className={`border-t border-l border-[oklch(0.25_0.03_265/0.16)] p-0 ${at === marks.length - 1 ? 'border-r' : ''} ${rowAt === rows.length - 1 ? 'border-b' : ''}`}
                    >
                      <span className={`grid place-items-center ${CELL}`}>
                        {isMarked ? <Square isHere={spot?.row === rowAt && spot.column === at} /> : null}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* No width of its own (`w-0`), and room for three lines: a longer sentence moves nothing. */}
      <p
        aria-hidden="true"
        className={`mt-4 line-clamp-3 h-15 w-0 min-w-full text-sm leading-5 text-pretty ${MUTED}`}
      >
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

/** The row and the column that cross at the square, laid under the table. */
function Bands({ spot, hasRow }: { spot: Spot; hasRow: boolean }) {
  const glide = spot.isGliding ? 'transition-transform duration-200 ease-out' : '';
  return (
    <>
      <span
        style={{
          transform: `translate(${spot.left}px, ${spot.head}px)`,
          width: spot.width,
          height: `calc(100% - ${spot.head}px)`,
        }}
        className={`${BAND} ${glide}`}
      />
      {hasRow ? (
        <span
          style={{ transform: `translateY(${spot.top}px)`, height: spot.height }}
          className={`right-0 ${BAND} ${glide}`}
        />
      ) : null}
    </>
  );
}

function Square({ isHere }: { isHere: boolean }) {
  return (
    <>
      <span className="sr-only">Used</span>
      <span
        aria-hidden="true"
        className={`size-full transition-[scale,background-color] duration-200 ease-out motion-reduce:transition-none ${isHere ? 'scale-[0.82] bg-(--t-accent-text)' : 'bg-[oklch(0.25_0.03_265)]'}`}
      />
    </>
  );
}
