import type { CSSProperties, ReactNode } from 'react';

import { SCROLL_TOP } from '../page';
import { FRAME_PAPER } from './style';

type FrameProps = {
  id: string;
  /** The name above the frame, like a design tool's frame label: "Intro", "Work / 02". */
  label: string;
  /** Width on the canvas, in pixels. On narrow screens frames are full width. */
  width: number;
  children: ReactNode;
  /** `bare` drops the paper, for things that sit straight on the board (sticky notes). */
  variant?: 'paper' | 'bare';
};

const CORNERS = ['-top-1 -left-1', '-top-1 -right-1', '-bottom-1 -left-1', '-bottom-1 -right-1'];

/**
 * One frame on the canvas. `data-frame` is how the stage finds frames to measure, list in the
 * layers panel, show on the minimap and fly to. Hovering shows a selection outline with corner
 * handles, the way a design tool marks the frame under the pointer.
 */
export function Frame({ id, label, width, children, variant = 'paper' }: FrameProps) {
  const Label = id === 'intro' ? 'p' : 'h2';
  return (
    <article
      id={id}
      data-frame={id}
      data-frame-label={label}
      aria-label={label}
      style={{ '--w': `${width}px` } as CSSProperties}
      className={`relative w-full @3xl:w-(--w) ${SCROLL_TOP}`}
    >
      <Label className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] text-white/45">
        <span aria-hidden="true" className="text-white/30">
          #
        </span>
        {label}
      </Label>
      <div
        className={
          variant === 'paper'
            ? `group/frame relative rounded-[18px] p-7 shadow-[0_40px_80px_-40px_oklch(0_0_0/0.75)] ring-1 ring-black/5 transition-shadow duration-300 hover:shadow-[0_0_0_2px_var(--t-accent),0_40px_80px_-40px_oklch(0_0_0/0.75)] @3xl:p-9 ${FRAME_PAPER}`
            : 'group/frame relative'
        }
      >
        {children}
        {variant === 'paper'
          ? CORNERS.map((corner) => (
              <span
                key={corner}
                aria-hidden="true"
                className={`pointer-events-none absolute size-2 bg-white opacity-0 ring-[1.5px] ring-(--t-accent) transition-opacity group-hover/frame:opacity-100 ${corner}`}
              />
            ))
          : null}
      </div>
    </article>
  );
}
