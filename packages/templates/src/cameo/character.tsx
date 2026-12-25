'use client';

import type { AvatarId } from '@folix/schema';
import { useReducedMotion } from 'motion/react';
import { useRef } from 'react';

import { AVATARS } from './avatar-data';
import { getAvatarUrl } from './avatars';
import { useCast } from './cast';
import { useHead } from './use-head';

type CharacterProps = {
  avatar: AvatarId;
  /** Loads the picture first: for the one at the top of the page. */
  isFirst?: boolean;
  /** Only the picture, for the editor. */
  isStill?: boolean;
  className?: string;
};

const SQUASH = [
  { transform: 'scale(1)' },
  { transform: 'scale(1.09, 0.88)', offset: 0.22 },
  { transform: 'scale(0.95, 1.06)', offset: 0.5 },
  { transform: 'scale(1.02, 0.98)', offset: 0.76 },
  { transform: 'scale(1)' },
];

/**
 * The owner's character. In the page's own HTML it is a picture. Where the browser can and motion
 * is welcome, it becomes a head that turns, looks and blinks, and gives when it is pressed.
 */
export function Character({ avatar, isFirst = false, isStill = false, className = '' }: CharacterProps) {
  const shouldReduceMotion = useReducedMotion();
  const isLive = !isStill && !shouldReduceMotion;
  const bodyRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { isReady, blink } = useHead(canvasRef, avatar, isLive);
  const { poke } = useCast();
  const { width, height } = AVATARS[avatar];

  function handlePress() {
    const box = bodyRef.current?.getBoundingClientRect();
    if (!isLive || !box) return;
    bodyRef.current?.animate(SQUASH, { duration: 560, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' });
    blink();
    poke(box.left + box.width / 2);
  }

  return (
    <span
      ref={bodyRef}
      onPointerDown={handlePress}
      style={{ aspectRatio: `${width} / ${height}` }}
      className={`relative block origin-bottom select-none ${className}`}
    >
      <img
        src={getAvatarUrl(avatar)}
        alt=""
        width={width}
        height={height}
        draggable={false}
        fetchPriority={isFirst ? 'high' : 'auto'}
        loading={isFirst ? 'eager' : 'lazy'}
        className={`size-full ${isReady ? 'invisible' : ''}`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 size-full ${isReady ? '' : 'opacity-0'}`}
      />
    </span>
  );
}
