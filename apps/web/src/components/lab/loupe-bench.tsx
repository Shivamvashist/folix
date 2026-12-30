'use client';

import { type AccentId, createDemoContent } from '@folix/schema';
import {
  collectPrint,
  Finder,
  getThemeStyle,
  IndexEntry,
  Lens,
  LOUPE_PAPER,
  Magnified,
  MicroRule,
} from '@folix/templates/lab';

import { Specimen } from '@/components/lab/specimen';

const LOUPE = 'packages/templates/src/loupe';
const WORDS = collectPrint(createDemoContent());

type LoupeBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The pieces of Loupe. */
export function LoupeBench({ accent, className, titleClassName }: LoupeBenchProps) {
  return (
    <section
      aria-labelledby="lab-loupe"
      style={{ ...getThemeStyle({ accent }, 'light'), ...LOUPE_PAPER }}
      className={`bg-(--paper) font-loupe-text text-(--ink) ${className}`}
    >
      <h2 id="lab-loupe" className={titleClassName}>
        Loupe
      </h2>
      <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-2">
        <Specimen
          name="Glass and small print"
          hint="Move over the name. On touch, drag the glass."
          file={`${LOUPE}/lens.tsx, ${LOUPE}/microprint.ts`}
        >
          <Lens words={WORDS} isStill={false} className="w-full px-4 py-12">
            <p data-name className="w-fit font-loupe text-8xl leading-none font-bold tracking-tighter">
              Shivam
            </p>
          </Lens>
        </Specimen>
        <Specimen
          name="Viewfinder"
          hint="Point at a line. The corners jump to it."
          file={`${LOUPE}/finder.tsx`}
        >
          <Finder isStill={false} className="@container w-full px-6">
            <ul className="space-y-14 py-6 font-loupe text-3xl font-bold tracking-tight">
              <li data-piece>First piece</li>
              <li data-piece>Second piece</li>
            </ul>
          </Finder>
        </Specimen>
        <Specimen name="Line of words" hint="Rest on the line." file={`${LOUPE}/micro-rule.tsx`}>
          <div className="w-full overflow-hidden">
            <MicroRule text="Selected work" />
          </div>
        </Specimen>
        <Specimen
          name="Index and swelling line"
          hint="Run the pointer along a word."
          file={`${LOUPE}/index-entry.tsx, ${LOUPE}/magnified.tsx`}
        >
          <div className="w-full">
            <ul>
              <IndexEntry mentions={[{ targetId: 'lab-loupe', title: 'This bench' }]}>TypeScript</IndexEntry>
            </ul>
            <p className="mt-6 font-loupe text-2xl font-bold tracking-tight">
              <Magnified text="hello@example.com" />
            </p>
          </div>
        </Specimen>
      </div>
    </section>
  );
}
