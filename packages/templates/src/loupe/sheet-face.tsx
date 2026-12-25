import type { ReactNode } from 'react';

import type { Years } from '../years';
import type { Frame } from './frames';
import { EXPOSURE, FILM, LIGHT } from './style';

/**
 * What is printed on the sheet. Every size is a share of the sheet's own width, so the copy
 * under the glass is this same drawing laid out larger: sharp, and exactly in register.
 */

type SheetFaceProps = {
  strip: ReactNode;
  columns: number;
  rows: number;
  /** One cell per frame, in order. */
  children: ReactNode;
  /** How many exposures are left over. */
  blanks: number;
  /** What the first spare exposure says, readable only under the glass. */
  blankNote: string;
  years: Years | null;
};

export function SheetFace({ strip, columns, rows, children, blanks, blankNote, years }: SheetFaceProps) {
  return (
    <div
      className="relative flex h-full flex-col overflow-hidden rounded-[1.4cqw] font-loupe"
      style={{ background: FILM, color: LIGHT }}
    >
      {strip}
      <div
        className="grid min-h-0 flex-1 gap-[1cqw] px-[2cqw] pt-[2cqw] pb-[1.2cqw]"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {children}
        {Array.from({ length: Math.max(0, blanks) }, (_, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="@container grid place-items-center overflow-hidden rounded-[0.5cqw] bg-[oklch(0.955_0.016_245/0.055)]"
          >
            {index === 0 ? (
              <span className="px-[8cqw] text-center text-[5.6cqw] leading-[1.25] opacity-75">
                {blankNote}
              </span>
            ) : null}
          </span>
        ))}
      </div>
      <EdgeCode years={years} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(112deg,transparent_34%,oklch(1_0_0/0.055)_46%,transparent_47%,transparent_52%,oklch(1_0_0/0.03)_58%,transparent_64%)]"
      />
    </div>
  );
}

/** One exposure: a page number, a title that can just be made out, and text that cannot. */
export function Exposure({ frame, index }: { frame: Frame; index: number }) {
  const isLong = frame.title.length > 58;
  return (
    <span
      aria-hidden="true"
      className="@container block size-full overflow-hidden rounded-[0.5cqw]"
      style={{ background: EXPOSURE }}
    >
      <span className="flex justify-between gap-[4cqw] px-[6cqw] pt-[5cqw] text-[5.2cqw] leading-none opacity-70">
        <span>{toFrameNumber(index)}</span>
        <span className="truncate">{frame.note}</span>
      </span>
      <span
        className={`mx-[6cqw] mt-[5cqw] line-clamp-5 font-bold tracking-[-0.015em] text-balance [overflow-wrap:anywhere] ${isLong ? 'text-[7.6cqw] leading-[1.1]' : 'text-[10.4cqw] leading-[1.04]'}`}
      >
        {frame.title}
      </span>
      <span className="mx-[6cqw] mt-[4.5cqw] block space-y-[2cqw] text-[4.7cqw] leading-[1.34] [overflow-wrap:anywhere] opacity-85">
        {frame.lines.map((line, at) => (
          <span key={at} className="block">
            {line}
          </span>
        ))}
      </span>
    </span>
  );
}

/** `01`, `02`: the numbers photographed next to each frame. */
export function toFrameNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

/** The code along the edge of the film: which years each role and project took. */
function EdgeCode({ years }: { years: Years | null }) {
  if (!years) return <div className="h-[1.4cqw] shrink-0" />;
  const length = years.last - years.first;
  const toShare = (year: number) => `${((year - years.first) / length) * 100}%`;
  return (
    <div
      aria-hidden="true"
      className="flex shrink-0 items-center gap-[1.6cqw] px-[2cqw] pb-[1.5cqw] text-[1.55cqw] leading-none"
    >
      <span>{years.first}</span>
      <span className="relative h-[1.5cqw] flex-1">
        {Array.from({ length: length + 1 }, (_, at) => (
          <span
            key={at}
            className="absolute inset-y-0 w-[0.12cqw] bg-current opacity-35"
            style={{ left: toShare(years.first + at) }}
          />
        ))}
        {years.spans.map(({ targetId, start, end }) =>
          start === end ? (
            <span
              key={targetId}
              className="absolute top-0 size-[0.62cqw] -translate-x-1/2 bg-current"
              style={{ left: toShare(start) }}
            />
          ) : (
            <span
              key={targetId}
              className="absolute bottom-0 h-[0.5cqw] rounded-full bg-(--t-accent)"
              style={{ left: toShare(start), width: `calc(${toShare(years.first + end - start)} - 0.4cqw)` }}
            />
          ),
        )}
      </span>
      <span>{years.last}</span>
    </div>
  );
}
