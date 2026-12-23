import type { ReactNode } from 'react';

/**
 * The maths of Reel: every part of the portfolio is a clip on a track, laid end to end. How long
 * each clip lasts is decided in `plan.ts`. Pure functions only, shared by the server template
 * and the client shell.
 */

export type TrackId = 'story' | 'work' | 'roles' | 'skills';

export const TRACKS: { id: TrackId; code: string; label: string }[] = [
  { id: 'story', code: 'V1', label: 'Story' },
  { id: 'work', code: 'V2', label: 'Work' },
  { id: 'roles', code: 'V3', label: 'Roles' },
  { id: 'skills', code: 'A1', label: 'Skills' },
];

export type ReelClip = {
  /** Also the panel's element id and the `#` link to it. */
  id: string;
  track: TrackId;
  /** Short name on the timeline. */
  label: string;
  /** "Project 02", shown over the viewer. */
  kind: string;
  /** Seconds on the timeline: the reading time, or the owner's own length. */
  duration: number;
  /** Bar heights for the audio track, 0 to 1. Empty for picture tracks. */
  wave: number[];
  panel: ReactNode;
};

export type TimedClip = ReelClip & { start: number };

/** Places clips one after another, in the order given. */
export function placeClips(clips: ReelClip[]): { clips: TimedClip[]; total: number } {
  let start = 0;
  const timed = clips.map((clip) => {
    const placed = { ...clip, start };
    start += clip.duration;
    return placed;
  });
  return { clips: timed, total: Math.max(start, 1) };
}

/** The clip under the playhead. The very end belongs to the last clip. */
export function clipAt(clips: readonly TimedClip[], time: number): TimedClip | undefined {
  return clips.find((clip) => time >= clip.start && time < clip.start + clip.duration) ?? clips.at(-1);
}

/** `01:07` */
export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

/** A ruler step that gives roughly eight labels across the runtime. */
export function rulerStep(total: number): number {
  return [5, 10, 15, 20, 30, 60, 120].find((step) => total / step <= 9) ?? 300;
}

/** A waveform for the skills track, one bar per skill. Same skills, same shape, every time. */
export function toWave(items: string[]): number[] {
  return items.map((item) => {
    let hash = 7;
    for (const char of item) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
    return 0.28 + (hash % 72) / 100;
  });
}
