'use client';

import { AVATAR_IDS, type AvatarId } from '@folix/schema';
import { AVATAR_NAMES, getAvatarUrl } from '@folix/templates';

type AvatarCycleProps = { value: AvatarId; onChange: (avatar: AvatarId) => void };

/** One button that steps through the characters of Cameo. */
export function AvatarCycle({ value, onChange }: AvatarCycleProps) {
  function handleClick() {
    onChange(AVATAR_IDS[(AVATAR_IDS.indexOf(value) + 1) % AVATAR_IDS.length] ?? value);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Character: ${AVATAR_NAMES[value]}. Try the next one`}
      title="Try the next character"
      className="group flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="size-7 overflow-clip rounded-full bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small file of its own already */}
        <img
          key={value}
          src={getAvatarUrl(value)}
          alt=""
          className="size-full object-cover object-top motion-safe:animate-pop-up"
        />
      </span>
      <span className="w-20 truncate text-left">{AVATAR_NAMES[value]}</span>
    </button>
  );
}
