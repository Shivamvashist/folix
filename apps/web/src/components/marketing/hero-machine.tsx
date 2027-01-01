'use client';

import { ArrowDown, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { MachineScene, type MachineSceneHandle } from '@/components/machine/machine-scene';
import { TourSheet } from '@/components/tour/tour-sheet';
import { type ROUTES } from '@/config/routes';
import { MACHINE_WORDS } from '@/content/machine';
import { HERO } from '@/content/marketing';
import { TOUR } from '@/content/tour';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';
import { enterTourWithCv } from '@/lib/tour-entry';

type HeroMachineProps = {
  /** Which tour goes on inside the machine. */
  tour: typeof ROUTES.howItWorks | typeof ROUTES.waitlistTour;
};

/**
 * The machine of the tour, already standing in the hero. Dropping the CV is the first step of the
 * tour, so the camera goes in here and comes out there, at the reading.
 */
export function HeroMachine({ tour }: HeroMachineProps) {
  const router = useRouter();
  const scene = useRef<MachineSceneHandle>(null);
  const [isFed, setIsFed] = useState(false);
  const [round, setRound] = useState(0);
  const isStill = useMediaQuery(REDUCED_MOTION);
  // On a touch screen pulling the sheet would stop the page from scrolling. The key works there.
  const isPullable = useMediaQuery('(hover: hover) and (pointer: fine)');

  useEffect(() => router.prefetch(tour), [router, tour]);

  // Next keeps this page alive after leaving it. Coming back, the machine has to be hungry again.
  useLayoutEffect(
    () => () => {
      setRound((count) => count + 1);
      setIsFed(false);
    },
    [],
  );

  return (
    <div>
      <MachineScene
        key={round}
        ref={scene}
        words={MACHINE_WORDS}
        keyLabel={
          <>
            {HERO.machineCta}
            <ArrowDown aria-hidden="true" className="group-hover/key:animate-bounce" />
          </>
        }
        hint={isPullable ? HERO.machineHint : undefined}
        isPullable={isPullable}
        isStill={isStill}
        onPress={() => scene.current?.feed()}
        onFed={() => setIsFed(true)}
        onEntered={() => {
          enterTourWithCv();
          router.push(tour);
        }}
        className="text-[length:clamp(10px,(100vw-2.5rem)/24,15px)] lg:text-[length:clamp(11px,min((100svh-9rem)/34.5,37vw/24),18.5px)]"
      >
        <p className="flex items-center gap-[0.4em] font-mono text-[0.46em] text-muted-foreground">
          <FileText className="size-[1.4em]" />
          {TOUR.scan.fileName}
        </p>
        <TourSheet isMarked={false} />
      </MachineScene>
      <p role="status" className="sr-only">
        {isFed ? HERO.machineStatus : ''}
      </p>
    </div>
  );
}
