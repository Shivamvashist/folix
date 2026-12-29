'use client';

import {
  animate,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { clipAt, type TimedClip } from './clips';

type Playback = {
  /** The playhead, in seconds. A motion value, so scrubbing never re-renders the page per frame. */
  time: MotionValue<number>;
  active: TimedClip | undefined;
  /** The playhead in whole seconds, for the timecode. */
  second: number;
  isPlaying: boolean;
  toggle: () => void;
  pause: () => void;
  /** Moves the playhead. Animated moves glide; the viewer cuts straight to the target. */
  seekTo: (time: number, animated?: boolean) => void;
  jumpTo: (id: string, animated?: boolean) => void;
  step: (direction: 1 | -1) => void;
};

const LONGEST_FRAME_MS = 100;

/** A little way into a clip, so the playhead sits visibly inside it. */
function entryPoint(clip: TimedClip): number {
  return clip.start + Math.min(0.25, clip.duration / 4);
}

export function usePlayback(clips: TimedClip[], total: number): Playback {
  const prefersReducedMotion = useReducedMotion();
  const time = useMotionValue(0);
  const [activeId, setActiveId] = useState(clips[0]?.id);
  const [second, setSecond] = useState(0);
  const [isPlaying, setPlaying] = useState(false);
  // While a jump glides across other clips, the viewer stays on the clip it is going to.
  const isJumping = useRef(false);

  useMotionValueEvent(time, 'change', (value) => {
    setSecond(Math.floor(value));
    if (!isJumping.current) setActiveId(clipAt(clips, value)?.id);
  });

  // Plays at reading speed: one second of runtime is one second of reading.
  useEffect(() => {
    if (!isPlaying) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // A tab in the background gets no frames: go on from where it was, not from the clock.
      const next = time.get() + Math.min(now - last, LONGEST_FRAME_MS) / 1000;
      last = now;
      if (next >= total) {
        time.set(total);
        setPlaying(false);
        return;
      }
      time.set(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, total, time]);

  const active = clips.find((clip) => clip.id === activeId) ?? clips[0];

  function seekTo(target: number, animated = false) {
    const value = Math.min(Math.max(target, 0), total);
    time.stop();
    if (!animated || prefersReducedMotion) {
      isJumping.current = false;
      time.set(value);
      return;
    }
    setPlaying(false);
    isJumping.current = true;
    setActiveId(clipAt(clips, value)?.id);
    void animate(time, value, { type: 'spring', stiffness: 170, damping: 30, restDelta: 0.01 }).then(() => {
      isJumping.current = false;
    });
  }

  function jumpTo(id: string, animated = true) {
    const clip = clips.find((item) => item.id === id);
    if (clip) seekTo(entryPoint(clip), animated);
  }

  function step(direction: 1 | -1) {
    const index = active ? clips.indexOf(active) : 0;
    const target = clips[Math.max(0, Math.min(clips.length - 1, index + direction))];
    if (target) seekTo(entryPoint(target), true);
  }

  function toggle() {
    if (isPlaying) {
      setPlaying(false);
      return;
    }
    time.stop();
    isJumping.current = false;
    if (time.get() >= total - 0.05) time.set(0);
    setPlaying(true);
  }

  return {
    time,
    active,
    second,
    isPlaying,
    toggle,
    pause: () => setPlaying(false),
    seekTo,
    jumpTo,
    step,
  };
}
