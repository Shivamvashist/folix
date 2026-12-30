'use client';

import type { SectionId } from '@folix/schema';

import { useSession } from './session';
import { DIM, FOCUS, RULE } from './style';

/** A section as a path to run. The one being read stays lit. */
export function SectionLink({ id }: { id: SectionId }) {
  const isHere = useSession().section === id;
  return (
    <a
      href={`#${id}`}
      aria-current={isHere ? 'location' : undefined}
      className={`group/link inline-flex rounded-md border px-2.5 py-1 text-xs transition-colors hover:border-(--t-accent) hover:text-(--t-accent-text) pointer-coarse:py-2.5 ${isHere ? 'border-(--t-accent) text-(--t-accent-text)' : `${RULE} ${DIM}`} ${FOCUS}`}
    >
      {/* What a press does: the path turns into a command. */}
      <span
        aria-hidden="true"
        className="max-w-0 overflow-hidden whitespace-pre transition-[max-width] duration-200 ease-out group-hover/link:max-w-[3ch] motion-reduce:transition-none"
      >
        {'cd '}
      </span>
      ./{id}
    </a>
  );
}
