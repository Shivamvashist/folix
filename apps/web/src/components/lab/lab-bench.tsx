'use client';

import { type AccentId, DEFAULT_THEME, type HeadingFontId } from '@folix/schema';
import {
  ALCOVE_INK,
  Diorama,
  DriftWords,
  DropALine,
  FeedButton,
  FloatingName,
  getThemeStyle,
  KeyCap,
  Leaf,
  Notch,
  Pip,
  POND_INK,
  POND_SERIF,
  PushButton,
  Stone,
  SunArc,
  Sunlight,
  Water,
  WATER,
} from '@folix/templates/lab';
import { ACCENTS } from '@folix/templates';
import { useState } from 'react';

import { CameoBench } from '@/components/lab/cameo-bench';
import { ChordBench } from '@/components/lab/chord-bench';
import { EditorBench } from '@/components/lab/editor-bench';
import { KilnBench } from '@/components/lab/kiln-bench';
import { LampBench } from '@/components/lab/lamp-bench';
import { LaunchBench } from '@/components/lab/launch-bench';
import { LoupeBench } from '@/components/lab/loupe-bench';
import { MachineBench } from '@/components/lab/machine-bench';
import { MantleBench } from '@/components/lab/mantle-bench';
import { MessageBench } from '@/components/lab/message-bench';
import { NovaBench } from '@/components/lab/nova-bench';
import { Specimen } from '@/components/lab/specimen';
import { TasteBench } from '@/components/lab/taste-bench';
import { UnfoldBench } from '@/components/lab/unfold-bench';
import { WeftBench } from '@/components/lab/weft-bench';
import { AccentDots } from '@/components/templates/accent-dots';
import { type CollectionChoice, CollectionFilter } from '@/components/templates/collection-filter';
import { FontCycle } from '@/components/templates/font-cycle';
import { MoodPad } from '@/components/templates/mood-pad';
import { type Look, TryOnBar } from '@/components/templates/try-on-bar';

const ALCOVE = 'packages/templates/src/alcove';
const POND = 'packages/templates/src/pond';
const GALLERY = 'apps/web/src/components/templates';

const BENCH = 'rounded-[2rem] p-5 sm:p-10';
const GRID = 'mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3';
const TITLE = 'font-display text-3xl font-semibold tracking-tight';

/** Every small interactive piece, loose on the bench, in the accent chosen at the top. */
export function LabBench({ fontClassName }: { fontClassName: string }) {
  const [accent, setAccent] = useState<AccentId>(DEFAULT_THEME.accent);

  return (
    <div className={`space-y-8 ${fontClassName}`}>
      <div className="sticky top-4 z-30 w-fit rounded-full border border-border bg-background/85 p-2 shadow-soft backdrop-blur-xl">
        <AccentDots value={accent} onChange={setAccent} />
      </div>
      <MessageBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <MantleBench accent={accent} />
      <KilnBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <UnfoldBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <ChordBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <CameoBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <NovaBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <LoupeBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <WeftBench accent={accent} className={BENCH} titleClassName={TITLE} />
      <AlcoveBench accent={accent} />
      <PondBench accent={accent} />
      <MachineBench className={BENCH} titleClassName={TITLE} />
      <TasteBench className={BENCH} titleClassName={TITLE} />
      <LampBench className={BENCH} titleClassName={TITLE} />
      <GalleryBench />
      <EditorBench />
      <LaunchBench />
    </div>
  );
}

function AlcoveBench({ accent }: { accent: AccentId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [cheers, setCheers] = useState(0);

  return (
    <section aria-labelledby="lab-alcove">
      <Sunlight style={getThemeStyle({ accent }, 'light')} className={`bg-(--wall) ${BENCH} ${ALCOVE_INK}`}>
        <h2 id="lab-alcove" className={TITLE}>
          Alcove
        </h2>
        <div className={GRID}>
          <Specimen
            name="Sun arc"
            hint="Drag the sun. Every shadow in this panel follows it."
            file={`${ALCOVE}/sunlight.tsx`}
          >
            <SunArc />
          </Specimen>
          <Specimen
            name="Pip"
            hint="Watches the pointer, blinks, naps after 14 seconds. Poke it, or give it good news."
            file={`${ALCOVE}/pip.tsx`}
          >
            <div className="flex flex-col items-center gap-6 pt-8">
              <Pip cheer={cheers} />
              <button
                type="button"
                onClick={() => setCheers((count) => count + 1)}
                className="rounded-full border border-current/25 px-4 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
              >
                Good news
              </button>
            </div>
          </Specimen>
          <Specimen
            name="Push button"
            hint="Press and hold: it goes down, and Pip feels it."
            file={`${ALCOVE}/push-button.tsx`}
          >
            <PushButton href="#lab-alcove">Say hello</PushButton>
          </Specimen>
          {['Hills', 'Doorways', 'Steps', 'Moons'].map((scene, index) => (
            <Specimen
              key={scene}
              name={`Niche: ${scene.toLowerCase()}`}
              hint="Move across it. The layers slide and the ball hops."
              file={`${ALCOVE}/diorama.tsx`}
            >
              <Diorama index={index} className="aspect-[4/3] w-full" />
            </Specimen>
          ))}
          <Specimen name="Peg" hint="Click. It slides across its slot." file={`${ALCOVE}/rooms.tsx`}>
            <button
              type="button"
              aria-pressed={isOpen}
              aria-label="Slide the peg"
              onClick={() => setIsOpen((open) => !open)}
              className="group/open scale-150 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <Notch isOpen={isOpen} />
            </button>
          </Specimen>
          <Specimen name="Keys" hint="Run the pointer over them." file={`${ALCOVE}/sections.tsx`}>
            <ul className="flex flex-wrap justify-center gap-3">
              {['Type', 'Colour', 'Motion', 'Code'].map((word) => (
                <KeyCap key={word}>{word}</KeyCap>
              ))}
            </ul>
          </Specimen>
        </div>
      </Sunlight>
    </section>
  );
}

function PondBench({ accent }: { accent: AccentId }) {
  const [openPad, setOpenPad] = useState(0);

  return (
    <section aria-labelledby="lab-pond">
      <Water
        accent={ACCENTS[accent].solid}
        style={{ ...getThemeStyle({ accent }, 'light'), background: WATER }}
        className={`relative overflow-clip ${BENCH} ${POND_INK}`}
      >
        <div className="relative z-10">
          <h2 id="lab-pond" className={TITLE}>
            Pond
          </h2>
          <div className={GRID}>
            <Specimen
              name="Koi"
              hint="Tap open water anywhere in this panel, or rest the pointer."
              file={`${POND}/water.tsx, ${POND}/koi.ts`}
            >
              <FeedButton className="rounded-full bg-white/70 px-5 py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/60" />
            </Specimen>
            <Specimen
              name="Floating name"
              hint="Letters ride the water and dip when touched."
              file={`${POND}/floating-name.tsx`}
            >
              <p className={`text-6xl tracking-tight ${POND_SERIF}`}>
                <FloatingName name="Shivam" />
              </p>
            </Specimen>
            <Specimen name="Lily pads" hint="Choose one and it flowers." file={`${POND}/pads.tsx`}>
              <div className="flex flex-wrap justify-center gap-3">
                {['Calm', 'Clear'].map((word, index) => (
                  <button
                    key={word}
                    type="button"
                    aria-pressed={openPad === index}
                    onClick={() => setOpenPad(index)}
                    className="group/pad relative block size-32 rounded-full outline-none"
                  >
                    <Leaf turn={index * 110 - 48} order={index} isOpen={openPad === index}>
                      <span className={`text-lg ${POND_SERIF}`}>{word}</span>
                    </Leaf>
                  </button>
                ))}
              </div>
            </Specimen>
            <Specimen
              name="Stepping stones"
              hint="Nudge a stone. The current runs between them."
              file={`${POND}/stones.tsx`}
            >
              <div className="grid h-64 w-48 grid-rows-2">
                <Stone order={0} label="2024" isLast={false} isStill={false} />
                <Stone order={1} label="2026" isLast isStill={false} />
              </div>
            </Specimen>
            <Specimen
              name="Drifting words"
              hint="Push through them. They come back."
              file={`${POND}/drift-words.tsx`}
            >
              <DriftWords words={['React', 'Figma', 'Postgres', 'Motion', 'Type']} order={0} />
            </Specimen>
            <Specimen name="Fishing float" hint="Hover, then press." file={`${POND}/drop-a-line.tsx`}>
              <DropALine href="#lab-pond" />
            </Specimen>
          </div>
        </div>
      </Water>
    </section>
  );
}

function GalleryBench() {
  const [look, setLook] = useState<Look>({ name: 'Shivam', accent: 'lime', font: undefined });
  const [font, setFont] = useState<HeadingFontId | undefined>();
  const [choice, setChoice] = useState<CollectionChoice>('all');

  return (
    <section aria-labelledby="lab-gallery" className={`border border-border bg-card ${BENCH}`}>
      <h2 id="lab-gallery" className={TITLE}>
        Template gallery
      </h2>
      <div className="mt-8 space-y-10">
        <Specimen
          name="Mood pad"
          hint="Drag the dot. The closest template answers."
          file={`${GALLERY}/mood-pad.tsx`}
        >
          <div className="w-full">
            <MoodPad onShow={() => undefined} />
          </div>
        </Specimen>
        <Specimen name="Try-on bar" hint="Type, pick, roll the dice." file={`${GALLERY}/try-on-bar.tsx`}>
          <div className="w-full">
            <TryOnBar look={look} onChange={setLook} />
          </div>
        </Specimen>
        <div className="grid gap-x-6 gap-y-10 lg:grid-cols-2">
          <Specimen name="Font cycle" hint="Click through the names." file={`${GALLERY}/font-cycle.tsx`}>
            <FontCycle value={font} onChange={setFont} />
          </Specimen>
          <Specimen name="Sliding filter" hint="Pick another." file={`${GALLERY}/collection-filter.tsx`}>
            <CollectionFilter value={choice} onChange={setChoice} />
          </Specimen>
        </div>
      </div>
    </section>
  );
}
