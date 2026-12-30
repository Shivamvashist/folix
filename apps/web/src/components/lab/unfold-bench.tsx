'use client';

import type { AccentId } from '@folix/schema';
import { type Spread, UNFOLD_TITLE, UnfoldRoom } from '@folix/templates/lab';

import { Specimen } from '@/components/lab/specimen';

const UNFOLD = 'packages/templates/src/unfold';

/** One of every kind of scene. */
const SPREADS: readonly Spread[] = [
  { id: 'bench-name', ground: 'meadow', subject: { kind: 'name', name: 'Shivam' } },
  {
    id: 'bench-project',
    ground: 'paved',
    subject: { kind: 'project', index: 0, title: 'A project', points: 4 },
  },
  { id: 'bench-sea', ground: 'water', subject: { kind: 'project', index: 4, title: 'Another', points: 3 } },
  { id: 'bench-street', ground: 'paved', subject: { kind: 'street', towers: [{ name: 'Folix', years: 3 }] } },
  { id: 'bench-garden', ground: 'meadow', subject: { kind: 'garden', groups: [['Type', 'Code', 'Tea']] } },
  { id: 'bench-school', ground: 'meadow', subject: { kind: 'school', count: 2 } },
  { id: 'bench-letter', ground: 'sky', subject: { kind: 'letter' } },
];
const NAMES = ['Name', 'City', 'Sea', 'Street', 'Garden', 'School', 'Letter'];

type UnfoldBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The book of Unfold, with the lamp and the ribbons that belong to it. */
export function UnfoldBench({ accent, className, titleClassName }: UnfoldBenchProps) {
  return (
    <section aria-labelledby="lab-unfold" className={`border border-border bg-card ${className}`}>
      <h2 id="lab-unfold" className={titleClassName}>
        Unfold
      </h2>
      <div className="mt-8">
        <Specimen
          name="Pop-up book"
          hint="Scroll inside to turn the pages. Tap a piece, drag to look around, pull the lamp."
          file={`${UNFOLD}/book.ts, ${UNFOLD}/fold.ts, ${UNFOLD}/scenes.ts`}
        >
          <div className="@container h-[38rem] w-full max-w-xl overflow-y-auto rounded-2xl">
            <UnfoldRoom
              name="Shivam"
              theme={{ accent }}
              spreads={SPREADS}
              stops={[{ id: 'bench-street', label: 'Street', spreads: ['bench-street'] }]}
              isStill={false}
            >
              {SPREADS.map(({ id }, index) => (
                <div key={id} id={id} data-spread="" className="h-[36rem] pt-10">
                  <p className={`text-4xl ${UNFOLD_TITLE}`}>{NAMES[index]}</p>
                </div>
              ))}
            </UnfoldRoom>
          </div>
        </Specimen>
      </div>
    </section>
  );
}
