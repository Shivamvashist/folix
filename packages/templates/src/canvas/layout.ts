import type { ReactNode } from 'react';

/**
 * How frames are arranged on the canvas. Frames flow into columns, left to right, in the owner's
 * section order, and each column is pushed down a little by a different amount, so the board
 * looks laid out by hand. Columns are normal flex columns, so frames never overlap however long
 * their text grows: the estimates only decide where a column ends.
 */

export type PlannedFrame = {
  key: string;
  /** Rough height in pixels, from how much the frame holds. */
  estimate: number;
  node: ReactNode;
};

export type PlannedColumn = { key: string; offset: number; frames: PlannedFrame[] };

/** How tall a column may grow before the next frame starts a new one. */
const COLUMN_HEIGHT = 1500;
const FRAME_GAP = 96;
const OFFSETS = [0, 140, 48, 210, 96, 170];

export function planColumns(frames: PlannedFrame[]): PlannedColumn[] {
  const columns: PlannedColumn[] = [];
  let height = Infinity;
  for (const frame of frames) {
    const current = columns.at(-1);
    if (!current || height + frame.estimate > COLUMN_HEIGHT) {
      columns.push({
        key: frame.key,
        offset: OFFSETS[columns.length % OFFSETS.length] ?? 0,
        frames: [frame],
      });
      height = frame.estimate;
    } else {
      current.frames.push(frame);
      height += FRAME_GAP + frame.estimate;
    }
  }
  return columns;
}

/** Rough height of text in a frame of a given width, at about 9 pixels per character. */
export function estimateText(text: string, width: number, lineHeight = 28): number {
  const perLine = Math.max(20, Math.floor(width / 9));
  return Math.ceil(Math.max(1, text.length) / perLine) * lineHeight;
}
