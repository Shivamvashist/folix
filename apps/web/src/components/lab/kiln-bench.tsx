'use client';

import type { AccentId } from '@folix/schema';
import {
  KILN_TITLE,
  KilnFire,
  KilnPiece,
  KilnPieceProvider,
  KilnRing,
  KilnSeal,
  KilnTiles,
  KilnWheel,
  KilnWorkshop,
} from '@folix/templates/lab';

import { Specimen } from '@/components/lab/specimen';

const KILN = 'packages/templates/src/kiln';
const RESULTS = ['The top ring', 'The one below it', 'The third', 'The last'];
const GRID = 'mt-10 grid gap-x-8 gap-y-12 lg:grid-cols-2';

type KilnBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The studio of Kiln in pieces. The pot shaped on the wheel here is the one in the kiln below. */
export function KilnBench({ accent, className, titleClassName }: KilnBenchProps) {
  return (
    <section aria-labelledby="lab-kiln" className="overflow-hidden rounded-[2rem]">
      <KilnWorkshop theme={{ accent }} isEditing={false}>
        <div className={className}>
          <h2 id="lab-kiln" className={titleClassName}>
            Kiln
          </h2>
          <div className={GRID}>
            <Specimen
              name="Wheel"
              hint="Wait for the pot: the hand shows how. Then press on the clay and pull it in or out."
              file={`${KILN}/wheel-stage.tsx, ${KILN}/making.ts, ${KILN}/hand.tsx, ${KILN}/puppet.ts`}
            >
              <div className="@container w-full max-w-md">
                <KilnWheel>
                  <p className={`pt-4 text-3xl ${KILN_TITLE}`}>Shivam</p>
                </KilnWheel>
              </div>
            </Specimen>
            <Specimen
              name="Kiln"
              hint="The pot from the wheel, still hot. Press to stoke the fire."
              file={`${KILN}/fire-stage.tsx, ${KILN}/firing.ts`}
            >
              <div className="@container w-full max-w-xs">
                <KilnFire>{null}</KilnFire>
              </div>
            </Specimen>
            <Specimen
              name="Piece"
              hint="Scroll and it turns. Drag to turn it, tap to knock on it. Point at a ring or at a line."
              file={`${KILN}/piece-stage.tsx, ${KILN}/piece.ts, ${KILN}/roll.ts`}
            >
              <KilnPieceProvider>
                <div className="w-full max-w-sm">
                  <KilnPiece id="bench" index={2} ringCount={RESULTS.length} />
                  <ul>
                    {RESULTS.map((result, ring) => (
                      <KilnRing key={result} ring={ring}>
                        {result}
                      </KilnRing>
                    ))}
                  </ul>
                </div>
              </KilnPieceProvider>
            </Specimen>
            <Specimen
              name="Test tiles and seal"
              hint="Point at a tile and it swings on its nail. The seal is stamped with real initials."
              file={`${KILN}/tiles.tsx, ${KILN}/seal.tsx, ${KILN}/prints.ts`}
            >
              <div className="group @container flex w-full max-w-md flex-col items-center gap-8">
                <div className="w-full">
                  <KilnTiles items={['Type', 'Code', 'Tea']} group={0} />
                </div>
                <KilnSeal name="University of Delhi" />
              </div>
            </Specimen>
          </div>
        </div>
      </KilnWorkshop>
    </section>
  );
}
