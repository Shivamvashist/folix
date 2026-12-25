'use client';

import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';

import type { FittedName } from '../fit-name';
import type { Years } from '../years';
import { type Frame, toGrid } from './frames';
import { Glass } from './glass';
import { useTable } from './light-table';
import { Exposure, SheetFace, toFrameNumber } from './sheet-face';
import { NameLines, Strip } from './strip';
import { TITLE } from './style';
import { useGlass } from './use-glass';

type SheetProps = {
  /** The name on the strip, as a heading. */
  heading: ReactNode;
  name: FittedName;
  role: string;
  place: string;
  frames: readonly Frame[];
  years: Years | null;
  blankNote: string;
  isStill: boolean;
};

const PICKED_OUT = 'shadow-[0_0_0_0.45cqw_var(--t-accent)]';

/**
 * The whole career on one sheet of film, and a glass to read it with. The glass follows the
 * pointer, a finger or the arrow keys, and otherwise rests on whatever is being read in the
 * text. Every frame is a link to its full text, so nothing depends on the glass.
 */
export function Sheet({ heading, name, role, place, frames, years, blankNote, isStill }: SheetProps) {
  const { current, lit } = useTable();
  const sheetRef = useRef<HTMLElement>(null);
  const framesRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const [focused, setFocused] = useState(0);
  const { columns, rows, aspect } = toGrid(frames.length);
  const {
    place: glass,
    size,
    optics,
    restOn,
    overSheet,
    onGlass,
  } = useGlass({
    sheetRef,
    framesRef,
    columns,
    current,
    isStill,
  });

  function handleKeyDown(event: KeyboardEvent) {
    const steps: Record<string, number> = {
      ArrowRight: focused + 1,
      ArrowLeft: focused - 1,
      ArrowDown: focused + columns,
      ArrowUp: focused - columns,
      Home: 0,
      End: frames.length - 1,
    };
    const next = steps[event.key];
    if (next === undefined || next < 0 || next >= frames.length) return;
    event.preventDefault();
    framesRef.current[next]?.focus();
  }

  function handleFocus(index: number) {
    setFocused(index);
    restOn(index);
  }

  const face = { columns, rows, blanks: columns * rows - frames.length, blankNote, years };
  const mark = (index: number) => {
    if (lit) return lit.includes(index) ? PICKED_OUT : 'opacity-35';
    return index === current && !isStill ? PICKED_OUT : '';
  };

  return (
    <nav
      ref={sheetRef}
      id="sheet"
      aria-label="Everything on one sheet"
      {...(isStill ? {} : { ...overSheet, onKeyDown: handleKeyDown })}
      style={{ aspectRatio: aspect }}
      className={`@container relative w-full ${isStill ? '' : 'pointer-fine:cursor-none pointer-fine:[&_a]:cursor-none'}`}
    >
      <div className="absolute inset-0 rounded-[1.4cqw] shadow-(--glow)" aria-hidden="true" />
      <div className="relative h-full rounded-[1.4cqw] shadow-[0_0_0_1px_oklch(0.25_0.04_262/0.12),0_2px_3px_oklch(0.25_0.04_262/0.2),0_34px_60px_-26px_oklch(0.25_0.04_262/0.5)]">
        <SheetFace {...face} strip={<Strip heading={heading} role={role} place={place} />}>
          {frames.map((frame, index) => (
            <a
              key={frame.targetId}
              ref={(element) => {
                framesRef.current[index] = element;
              }}
              href={`#${frame.targetId}`}
              aria-label={[toFrameNumber(index), frame.title, frame.note].filter(Boolean).join(', ')}
              tabIndex={index === focused ? 0 : -1}
              onFocus={() => handleFocus(index)}
              className={`block min-h-0 min-w-0 rounded-[0.5cqw] transition-[opacity,box-shadow] duration-200 ease-out outline-none focus-visible:shadow-[0_0_0_0.6cqw_oklch(0.955_0.016_245)] ${mark(index)}`}
            >
              <Exposure frame={frame} index={index} />
            </a>
          ))}
        </SheetFace>
      </div>
      {size && !isStill ? (
        <Glass
          {...glass}
          {...optics}
          sheet={size}
          engraving={`${name.lines.join(' ')}   ${role}   `.repeat(3)}
          {...onGlass}
        >
          <SheetFace
            {...face}
            strip={
              <Strip
                heading={
                  <span className={TITLE} style={{ fontSize: `${name.size}cqw`, lineHeight: 0.92 }}>
                    <NameLines name={name} />
                  </span>
                }
                role={role}
                place={place}
              />
            }
          >
            {frames.map((frame, index) => (
              <span key={frame.targetId} className={`block min-h-0 min-w-0 rounded-[0.5cqw] ${mark(index)}`}>
                <Exposure frame={frame} index={index} />
              </span>
            ))}
          </SheetFace>
        </Glass>
      ) : null}
    </nav>
  );
}
