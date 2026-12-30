'use client';

import { ArrowRight } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { IntakeProgress } from '@/components/intake/intake-progress';
import { Specimen } from '@/components/lab/specimen';
import { BUILD_MS, BuildSheet } from '@/components/machine/build-sheet';
import { Claw } from '@/components/machine/claw';
import { Gear } from '@/components/machine/gear';
import { MachineInside } from '@/components/machine/machine-inside';
import { MachineScene, type MachineSceneHandle } from '@/components/machine/machine-scene';
import { KeyButton } from '@/components/shared/key-button';
import { getBuildLook } from '@/components/tastes/build-look';
import { BUILD_WORDS, MACHINE_WORDS } from '@/content/machine';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';

const FOLDER = 'apps/web/src/components/machine';
const CHAPTERS = ['Your CV', 'Questions', 'Check', 'Look'] as const;

/** The Folix machine and what goes with it, as used by the tour and by every way to start a portfolio. */
export function MachineBench({ className, titleClassName }: { className: string; titleClassName: string }) {
  const isStill = useMediaQuery(REDUCED_MOTION);
  const scene = useRef<MachineSceneHandle>(null);
  const [round, setRound] = useState(0);
  const [isBuilding, setIsBuilding] = useState(false);
  const [chapter, setChapter] = useState(1);
  const [isDown, setIsDown] = useState(false);

  useEffect(() => {
    if (!isBuilding) return;
    const timer = setTimeout(() => setIsBuilding(false), BUILD_MS);
    return () => clearTimeout(timer);
  }, [isBuilding]);

  return (
    <section aria-labelledby="lab-machine" className={`border border-border bg-card ${className}`}>
      <h2 id="lab-machine" className={titleClassName}>
        The machine
      </h2>
      <div className="mt-8 grid gap-x-6 gap-y-10 lg:grid-cols-2">
        <div>
          <Specimen
            name="Machine scene"
            hint="Pull the sheet down, or press the key. The camera goes in and comes back here."
            file={`${FOLDER}/machine-scene.tsx`}
          >
            <MachineScene
              key={round}
              ref={scene}
              words={MACHINE_WORDS}
              keyLabel="Let it go"
              hint="or pull it down"
              isPullable
              isOnRail
              isStill={isStill}
              onPress={() => scene.current?.feed()}
              onEntered={() => setRound((count) => count + 1)}
              className="relative z-40 my-6 text-[11px]"
            >
              <p className="font-display text-[1.4em] font-semibold">Any sheet</p>
            </MachineScene>
          </Specimen>
        </div>
        <Specimen
          name="Key button"
          hint="Press and hold. The last one stays down."
          file="apps/web/src/components/shared/key-button.tsx"
        >
          <div className="flex flex-wrap items-center justify-center gap-4">
            <KeyButton>
              Continue
              <ArrowRight aria-hidden="true" className="group-hover/key:translate-x-1" />
            </KeyButton>
            <KeyButton tone="brand" onClick={() => setIsBuilding(true)}>
              Build it
            </KeyButton>
            <KeyButton tone="brand" isDown={isDown} onClick={() => setIsDown(!isDown)}>
              Stays down
            </KeyButton>
          </div>
        </Specimen>
        <Specimen
          name="Build sheet"
          hint="Press “Build it” above. One sheet turns into the page that was picked."
          file={`${FOLDER}/build-sheet.tsx`}
        >
          <Gear teeth={16} className="size-32 text-foreground/30 [animation-duration:20s]" />
        </Specimen>
        <Specimen name="Claw" hint="Holds any sheet. Sized in em." file={`${FOLDER}/claw.tsx`}>
          <div className="relative h-32 w-40 pt-9">
            <div className="absolute inset-x-0 top-0 text-[15px]">
              <Claw isOpen={isDown} isOnRail />
            </div>
            <div className="h-24 rounded-2xl border border-border bg-background shadow-soft" />
          </div>
        </Specimen>
        <Specimen
          name="Progress"
          hint="Press to go on. A finished part gets a tick."
          file="apps/web/src/components/intake/intake-progress.tsx"
        >
          <button
            type="button"
            aria-label="Next part"
            onClick={() => setChapter((chapter + 1) % (CHAPTERS.length + 1))}
            className="w-full rounded-xl p-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <IntakeProgress chapters={CHAPTERS} current={chapter} within={0.5} label="Example" />
          </button>
        </Specimen>
      </div>

      <AnimatePresence>
        {isBuilding ? (
          <div key="build" className="fixed inset-0 z-50">
            <MachineInside />
            <BuildSheet look={getBuildLook('pond')} name="Shivam" photo={null} words={BUILD_WORDS} />
          </div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
