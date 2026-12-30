'use client';

import { useInstrument } from './instrument-context';

/** How long a role was held: a mark for every year, struck one after another while it plays. */
export function Years({ id }: { id: string }) {
  const { tunes, playing } = useInstrument();
  const tune = tunes.find((one) => one.id === id);
  if (!tune || tune.year === null) return null;
  const isPlaying = playing === id;
  return (
    <span aria-hidden="true" className="flex h-9 max-w-full items-end gap-1.5">
      {Array.from({ length: tune.beats }, (_, beat) => (
        <span
          key={beat}
          style={{ transitionDelay: isPlaying ? `${beat * 360}ms` : '0ms' }}
          className={`w-2.5 origin-bottom bg-(--loud) transition-[height,background-color] duration-200 motion-reduce:transition-none ${isPlaying ? 'h-9 bg-(--t-accent-text)' : 'h-5'}`}
        />
      ))}
    </span>
  );
}
