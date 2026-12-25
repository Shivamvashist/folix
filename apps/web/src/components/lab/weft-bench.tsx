'use client';

import { type AccentId, createDemoContent } from '@folix/schema';
import { ACCENTS } from '@folix/templates';
import {
  buildDraft,
  Cloth,
  DraftTable,
  fitName,
  getThemeStyle,
  Hank,
  Selvedge,
  SewnButton,
  toRecipe,
  WEFT_INK,
  WovenName,
} from '@folix/templates/lab';
import { type CSSProperties, useState } from 'react';

import { Specimen } from '@/components/lab/specimen';

const WEFT = 'packages/templates/src/weft';
const CONTENT = createDemoContent();
const DRAFT = buildDraft(CONTENT, { projects: true, experience: true });
const TOOLS = ['React', 'Next.js', 'TypeScript', 'Playwright'];
/** Every weave a project can get. */
const WEAVES = 8;

type WeftBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The pieces of Weft. */
export function WeftBench({ accent, className, titleClassName }: WeftBenchProps) {
  const [turn, setTurn] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const { solid } = ACCENTS[accent];
  const style = { ...getThemeStyle({ accent }, 'light'), '--weft-weight': 400 } as CSSProperties;

  return (
    <section
      aria-labelledby="lab-weft"
      style={style}
      className={`bg-[oklch(0.96_0.003_90)] ${className} ${WEFT_INK}`}
    >
      <h2 id="lab-weft" className={titleClassName}>
        Weft
      </h2>
      <div className="mt-8 space-y-10">
        <Specimen
          name="Woven name and selvedge"
          hint="Push the threads about. Press for a poke."
          file={`${WEFT}/woven-name.tsx, ${WEFT}/selvedge.tsx`}
        >
          <div className="@container w-full overflow-clip rounded-xl">
            <WovenName
              narrow={fitName('Shivam', { width: 88, height: 92, smallest: 8, letter: 1 })}
              wide={fitName('Shivam', { width: 90, height: 24, smallest: 4.5, letter: 1 })}
              accent={solid}
            />
            <Selvedge words={['Folix lab', 'Shivam', 'Bengaluru']} accent={solid} isStill={false} />
          </div>
        </Specimen>
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          <Specimen
            name="Cloth"
            hint="Each weave in turn. Rest on a tool to light its stripe."
            file={`${WEFT}/cloth.tsx, ${WEFT}/patterns.ts`}
          >
            <div className="flex w-full flex-col items-center gap-4">
              <Cloth
                recipe={toRecipe(turn, TOOLS, 'Lab')}
                accent={solid}
                pitch={5}
                pinked={12}
                lit={lit}
                isPressable
                className="aspect-square w-56 max-w-full touch-pan-y"
              />
              <div className="flex flex-wrap justify-center gap-1.5 text-sm">
                {TOOLS.map((tool, index) => (
                  <span
                    key={tool}
                    onPointerEnter={() => setLit(index)}
                    onPointerLeave={() => setLit(null)}
                    className="cursor-default rounded-full border border-current/25 px-2.5 py-0.5"
                  >
                    {tool}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setTurn((count) => (count + 1) % WEAVES)}
                className="rounded-full border border-current/25 px-4 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
              >
                Weave the next one
              </button>
            </div>
          </Specimen>
          <Specimen name="Sewn button" hint="Lean on it, then press." file={`${WEFT}/sewn-button.tsx`}>
            <SewnButton href="#lab-weft">
              <span className="font-weft text-xl">Write to me</span>
            </SewnButton>
          </Specimen>
          <Specimen name="Yarn" hint="Rest on a name and the yarn runs out." file={`${WEFT}/sections.tsx`}>
            <ul className="flex flex-wrap justify-center gap-x-7 gap-y-3">
              <Hank shade="var(--t-accent)">Type</Hank>
              <Hank shade="color-mix(in oklab, var(--t-accent) 48%, white)">Colour</Hank>
              <Hank shade="oklch(0.25 0.03 265)">Code</Hank>
            </ul>
          </Specimen>
        </div>
        {DRAFT ? (
          <Specimen
            name="Draft"
            hint="Rest on a square: it names the tool and the work."
            file={`${WEFT}/draft-table.tsx`}
          >
            <div className="@container flex w-full justify-center">
              <DraftTable {...DRAFT} />
            </div>
          </Specimen>
        ) : null}
      </div>
    </section>
  );
}
