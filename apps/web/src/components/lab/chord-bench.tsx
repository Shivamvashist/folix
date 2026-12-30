'use client';

import { type AccentId, createDemoContent } from '@folix/schema';
import {
  ChordBox,
  ChordName,
  fitName,
  getChordStyle,
  Instrument,
  PlayButton,
  ToolButton,
  tune,
} from '@folix/templates/lab';

import { Specimen } from '@/components/lab/specimen';

const CHORD = 'packages/templates/src/chord';
const TUNING = tune(createDemoContent());
const FITTED = fitName('SHIVAM', { width: 40, height: 20, smallest: 5, letter: 0.62 });
const [FIRST] = TUNING.tunes;

type ChordBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The pieces of Chord. They share one instrument, as they do on the page. */
export function ChordBench({ accent, className, titleClassName }: ChordBenchProps) {
  return (
    <section aria-labelledby="lab-chord" className="@container overflow-clip rounded-[2rem]">
      <Instrument tuning={TUNING} isStill={false} style={getChordStyle({ accent })}>
        <div className={`relative z-10 ${className}`}>
          <h2 id="lab-chord" className={titleClassName}>
            Chord
          </h2>
          <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-2">
            <Specimen
              name="Strings and name"
              hint="Swipe across. The letters jump with the strings behind them."
              file={`${CHORD}/strings.ts, ${CHORD}/name.tsx`}
            >
              <ChordName name="Shivam" narrow={FITTED} wide={FITTED} />
            </Specimen>
            <Specimen
              name="Play and chord diagram"
              hint="Press Play. This one makes a sound."
              file={`${CHORD}/play.tsx, ${CHORD}/sound.ts`}
            >
              {FIRST ? (
                <div className="flex flex-wrap items-end gap-8 [--loud-text:var(--bare)] [--loud:var(--black)]">
                  <ChordBox id={FIRST.id} className="w-52" />
                  <PlayButton id={FIRST.id} title={FIRST.title} label="Play" />
                </div>
              ) : null}
            </Specimen>
            <Specimen name="Tools on strings" hint="Press one." file={`${CHORD}/play.tsx`}>
              <div className="flex flex-wrap gap-2 bg-(--bare) p-5 [--loud:var(--black)]">
                {TUNING.strings.slice(0, 5).map(({ label }, index) => (
                  <ToolButton key={label} index={index}>
                    {label}
                  </ToolButton>
                ))}
              </div>
            </Specimen>
          </div>
        </div>
      </Instrument>
    </section>
  );
}
