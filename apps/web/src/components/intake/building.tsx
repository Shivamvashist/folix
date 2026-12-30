'use client';

import type { TemplateId } from '@folix/schema';
import { AnimatePresence, motion } from 'motion/react';

import { BuildSheet } from '@/components/machine/build-sheet';
import { MachineInside } from '@/components/machine/machine-inside';
import { getBuildLook } from '@/components/tastes/build-look';
import { BUILD_WORDS } from '@/content/machine';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';

type BuildingProps = {
  /** While the portfolio is being made, and until the editor opens. */
  isOn: boolean;
  /** The full name on the page. */
  name: string;
  templateId: TemplateId | null;
};

/**
 * The person's own details turning into the page they chose, over the whole screen. Nothing of it is
 * shown to people who asked for less movement: the button says that it is building.
 */
export function Building({ isOn, name, templateId }: BuildingProps) {
  const isStill = useMediaQuery(REDUCED_MOTION);
  const firstName = name.trim().split(/\s+/)[0] ?? '';

  return (
    <AnimatePresence>
      {isOn && !isStill && templateId ? (
        <motion.div
          key="building"
          className="fixed inset-0 z-30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <MachineInside />
          <BuildSheet
            look={getBuildLook(templateId)}
            name={firstName}
            photo={
              <span className="grid size-full place-items-center font-display text-[8cqw] leading-none font-semibold opacity-60">
                {firstName.slice(0, 1)}
              </span>
            }
            words={BUILD_WORDS}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
