'use client';

import type { AccentId } from '@folix/schema';
import {
  MANTLE_COLUMN,
  MANTLE_SIDES,
  MANTLE_TITLE,
  MantleCourt,
  MantleDecree,
  MantleRay,
  MantleRing,
  MantleRole,
} from '@folix/templates/lab';
import type { ReactNode } from 'react';

const RESULTS = ['The ray at the top', 'The next one round', 'The third', 'The fourth', 'The last'];
const GROUPS = [
  ['Type', 'Code', 'Tea'],
  ['Motion', 'Maps', 'Small print'],
  ['Night walks', 'Naming things'],
];
const PIECES = ['The collar and the breast', 'The first shoulder', 'The rest of it'];

/** The hall of Mantle on its own, one station after the other. Scroll through it to move the camera. */
export function MantleBench({ accent }: { accent: AccentId }) {
  return (
    <section aria-label="Mantle" className="overflow-x-clip rounded-[2rem]">
      <MantleCourt
        theme={{ accent }}
        seals={[{ seed: 44.2, rays: RESULTS.length, rivets: 7 }]}
        groups={GROUPS}
        roleCount={PIECES.length}
        stops={[]}
        isEditing={false}
      >
        <Station
          place="opening"
          title="Mantle"
          file="visage.ts, plates.ts, etching.ts, gaze.ts, mask.ts, iron.ts"
        >
          <MantleDecree
            text="The mask closes by itself and then watches the pointer. Press it for a surge of light, or hold it until the plates come off. These words are lit as they are read."
            className="mt-5 text-xl leading-relaxed"
          />
        </Station>
        <Station place="seal:0" title="Seal" file="seal.ts, marks.tsx">
          <ul className="mt-4">
            {RESULTS.map((result, ray) => (
              <MantleRay key={result} seal={0} ray={ray}>
                {result}
              </MantleRay>
            ))}
          </ul>
        </Station>
        <Station place="armour" title="Armour" file="armour.ts, dressing.ts, marks.tsx">
          <ol className="mt-6 space-y-[28svh]">
            {PIECES.map((piece, index) => (
              <MantleRole key={piece} id={`lab-piece-${index}`} index={index} className="text-xl">
                {piece}
              </MantleRole>
            ))}
          </ol>
        </Station>
        <Station place="rings" title="Rings" file="rings.ts, marks.tsx">
          <div className="mt-6">
            {GROUPS.map((group, index) => (
              <MantleRing key={group[0]} index={index}>
                {group.join(', ')}
              </MantleRing>
            ))}
          </div>
        </Station>
      </MantleCourt>
    </section>
  );
}

type StationProps = { place: string; title: string; file: string; children: ReactNode };

function Station({ place, title, file, children }: StationProps) {
  return (
    <div
      data-place={place}
      data-side="left"
      className={`flex min-h-svh flex-col justify-center py-[20svh] ${MANTLE_SIDES}`}
    >
      <div data-words="" className={MANTLE_COLUMN.left}>
        <h2 className={`text-6xl ${MANTLE_TITLE}`}>{title}</h2>
        <p className="mt-3 font-mono text-xs opacity-75">packages/templates/src/mantle: {file}</p>
        {children}
      </div>
    </div>
  );
}
