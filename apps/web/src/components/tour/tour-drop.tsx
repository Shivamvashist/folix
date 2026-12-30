'use client';

import { ArrowDown, FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef, useState } from 'react';

import { MachineScene, type MachineSceneHandle } from '@/components/machine/machine-scene';
import { TourSheet } from '@/components/tour/tour-sheet';
import { MACHINE_WORDS } from '@/content/machine';
import { TOUR } from '@/content/tour';

type TourDropProps = {
  /** No fall and no camera: for people who asked for less movement. */
  isStill: boolean;
  onEntered: () => void;
};

/**
 * The start of the tour: a CV in a claw, over a machine that wants it. The key on the machine drops
 * it, and so does pulling it down by hand.
 */
export function TourDrop({ isStill, onEntered }: TourDropProps) {
  const scene = useRef<MachineSceneHandle>(null);
  /** Seconds until the camera moves in. Null while the CV still hangs. */
  const [enterAt, setEnterAt] = useState<number | null>(null);
  const isFed = enterAt !== null;

  return (
    <div className="mx-auto grid w-full max-w-6xl items-center gap-x-16 gap-y-8 px-5 py-6 sm:px-8 lg:grid-cols-[1fr_1.05fr]">
      <motion.div
        animate={isFed ? { opacity: 0, x: -24 } : { opacity: 1, x: 0 }}
        transition={{ delay: isFed ? enterAt - 0.2 : 0, duration: 0.3 }}
        className="relative z-10 max-lg:text-center"
      >
        <h1 className="mx-auto max-w-lg font-display text-title font-semibold lg:mx-0 lg:text-display">
          {TOUR.drop.title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground max-sm:text-sm lg:mx-0 lg:mt-6 lg:text-lead max-sm:[@media(max-height:640px)]:hidden">
          {TOUR.drop.lead}
        </p>
      </motion.div>

      {/* It takes the height there is, and never more than the width. */}
      <MachineScene
        ref={scene}
        words={MACHINE_WORDS}
        keyLabel={
          <>
            {TOUR.drop.button}
            <ArrowDown aria-hidden="true" className="group-hover/key:animate-bounce" />
          </>
        }
        hint={TOUR.drop.hint}
        isPullable
        isStill={isStill}
        onPress={() => scene.current?.feed()}
        onFed={setEnterAt}
        onEntered={onEntered}
        className="text-[length:clamp(10px,min((100svh-18.5rem)/34.5,(100vw-2.5rem)/24),17px)] lg:text-[length:clamp(11px,(100svh-7.5rem)/34.5,20px)]"
      >
        <p className="flex items-center gap-[0.4em] font-mono text-[0.46em] text-muted-foreground">
          <FileText className="size-[1.4em]" />
          {TOUR.scan.fileName}
        </p>
        <TourSheet isMarked={false} />
      </MachineScene>

      <p role="status" className="sr-only">
        {isFed ? TOUR.drop.status : ''}
      </p>
    </div>
  );
}
