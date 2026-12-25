'use client';

import type { AvatarId } from '@folix/schema';
import { useEffect, useState } from 'react';

import { AVATARS } from './avatar-data';
import { Character } from './character';

/** Where along the edge the head comes up, card by card. */
const SEATS = [76, 22, 54, 84, 36, 66];
const DUCK_MS = 260;

type PeekerProps = {
  avatar: AvatarId;
  /** The card on top. When it changes, the head goes down and comes up somewhere else. */
  seat: number;
  isPinned: boolean;
};

/** The character behind the pile of cards, with only its eyes over the edge. */
export function Peeker({ avatar, seat, isPinned }: PeekerProps) {
  const [shown, setShown] = useState(seat);
  const isDown = shown !== seat;

  useEffect(() => {
    if (!isDown) return;
    const timer = setTimeout(() => setShown(seat), DUCK_MS);
    return () => clearTimeout(timer);
  }, [isDown, seat]);

  const { width, height, eyes } = AVATARS[avatar];
  const [, down, radius] = eyes[0];
  const peek = down + (radius * width * 0.9) / height;
  // Faces are the same size in every picture, whatever is on top of them.
  const wide = `calc(var(--face) * ${(width / 700).toFixed(3)})`;

  return (
    <li
      aria-hidden="true"
      className={`pointer-events-none h-0 [--face:8.5rem] @4xl:[--face:11.5rem] ${isPinned ? 'sticky top-(--first)' : 'relative'}`}
    >
      {/* Cut off a little below the edge, so nothing hangs out when the pile has passed. */}
      <div className="absolute inset-x-0 -bottom-1 h-72 overflow-y-clip">
        <div
          style={{ left: `${SEATS[shown % SEATS.length]}%`, width: wide }}
          className="absolute top-[17.75rem] -translate-x-1/2"
        >
          <div
            style={{ transform: `translateY(${isDown ? 4 : -peek * 100}%)` }}
            className={`motion-reduce:transition-none ${isDown ? 'transition-transform duration-200 ease-in' : 'transition-transform duration-600 ease-[cubic-bezier(0.25,1.35,0.4,1)]'}`}
          >
            <Character avatar={avatar} className="pointer-events-auto w-full" />
          </div>
        </div>
      </div>
    </li>
  );
}
