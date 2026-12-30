'use client';

import { useEffect, useState } from 'react';

import { toItemKey } from '../parts';
import type { Studio } from './glazes';
import { useWorkshop } from './workshop';

/** Printed once for every studio on the page, and kept: the pictures are small. */
const printed = new Map<string, Promise<(string | null)[]>>();

function getTiles(studioKey: string, studio: Studio): Promise<(string | null)[]> {
  const known = printed.get(studioKey);
  if (known) return known;
  const tiles = import('./prints').then(({ printTiles }) => printTiles(studio)).catch(() => []);
  printed.set(studioKey, tiles);
  return tiles;
}

/** Skills as the test tiles a studio hangs on its wall: one glaze to a group. A tile swings when touched. */
export function Tiles({ items, group }: { items: readonly string[]; group: number }) {
  const { studio, studioKey } = useWorkshop();
  const [pictures, setPictures] = useState<readonly (string | null)[]>([]);
  useEffect(() => {
    let isGone = false;
    void getTiles(studioKey, studio).then((tiles) => {
      if (!isGone) setPictures(tiles);
    });
    return () => {
      isGone = true;
    };
  }, [studioKey, studio]);

  const { length } = studio.glazes;
  const glaze = group % length;
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.75rem,1fr))] gap-x-4 gap-y-8 @4xl:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
      {items.map((item, index) => {
        const picture = pictures[glaze + (index % 3) * length];
        return (
          <li key={toItemKey(item, index)} className="group/tile text-center">
            <span
              aria-hidden="true"
              style={
                picture
                  ? { backgroundImage: `url(${picture})` }
                  : { backgroundColor: `var(--glaze-${glaze})` }
              }
              className={`mx-auto block aspect-[5/7] w-24 origin-[50%_12%] bg-contain bg-center bg-no-repeat drop-shadow-[0_7px_6px_rgb(0_0_0/0.2)] group-hover/tile:animate-[kiln-swing_1.5s_cubic-bezier(0.36,0,0.3,1)] motion-reduce:group-hover/tile:animate-none @4xl:w-30 ${picture ? '' : 'rounded-[0.3rem] shadow-[inset_0_-1.6rem_0_var(--fired)]'}`}
            />
            <span className="mt-2.5 block text-[0.95rem] leading-snug text-balance">{item}</span>
          </li>
        );
      })}
    </ul>
  );
}
