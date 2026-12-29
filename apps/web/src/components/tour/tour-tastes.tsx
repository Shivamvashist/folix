'use client';

import type { TemplateId } from '@folix/schema';
import {
  CalmTaste,
  DreamyTaste,
  PlayfulTaste,
  QuietTaste,
  SunnyTaste,
  TASTE_ANSWER_MS,
  type TasteSceneProps,
} from '@folix/templates/tastes';
import { Shuffle } from 'lucide-react';
import { motion } from 'motion/react';
import { type ComponentType, useEffect, useEffectEvent, useRef, useState } from 'react';

import { TasteTile } from '@/components/tour/taste-tile';
import { getTasteLook, pickLook, type TasteId, type TourLook } from '@/components/tour/tour-looks';
import { Button } from '@/components/ui/button';
import { TOUR } from '@/content/tour';
import { cn } from '@/lib/utils';

export const SCENES: Record<TasteId, ComponentType<TasteSceneProps>> = {
  quiet: QuietTaste,
  playful: PlayfulTaste,
  dreamy: DreamyTaste,
  sunny: SunnyTaste,
  calm: CalmTaste,
};

type TourTastesProps = {
  isStill: boolean;
  /** The template that was just looked at: a surprise is a different one. */
  previous: TemplateId | null;
  onPick: (look: TourLook) => void;
};

/** Five tastes, each a small picture of its template that answers when it is picked. */
export function TourTastes({ isStill, previous, onPick }: TourTastesProps) {
  const [picked, setPicked] = useState<TourLook | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const leave = useEffectEvent(onPick);

  // What was pressed to get here is gone, so the keyboard and the screen reader start at the title.
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    if (!picked) return;
    const timer = setTimeout(() => leave(picked), isStill ? 0 : TASTE_ANSWER_MS);
    return () => clearTimeout(timer);
  }, [picked, isStill]);

  function pick(look: TourLook) {
    if (picked) return;
    // The download starts with the press, so it is there when the building ends.
    look.load().catch(() => undefined);
    setPicked(look);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div>
          <h1 ref={title} tabIndex={-1} className="font-display text-title font-semibold outline-none">
            {TOUR.tastes.title}
          </h1>
          <p className="mt-3 text-muted-foreground sm:text-lead">{TOUR.tastes.lead}</p>
        </div>
        <Button variant="outline" onClick={() => pick(pickLook(previous))}>
          <Shuffle aria-hidden="true" />
          {TOUR.tastes.surprise}
        </Button>
      </div>

      <ul className="mt-7 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5">
        {TOUR.tastes.options.map((option, index) => {
          const look = getTasteLook(option.id);
          // An odd one out would leave a hole in the rows of a small screen.
          const isWide = index === TOUR.tastes.options.length - 1;
          const isPicked = picked?.taste === option.id;
          return (
            <motion.li
              key={option.id}
              className={cn(isWide && 'max-lg:col-span-2')}
              initial={{ opacity: 0, y: 56, rotate: index % 2 === 0 ? -3 : 3 }}
              animate={{ opacity: picked && !isPicked ? 0.25 : 1, y: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 190, damping: 20, delay: picked ? 0 : index * 0.07 }}
            >
              <TasteTile
                look={look}
                name={option.name}
                line={option.line}
                isWide={isWide}
                Scene={SCENES[option.id]}
                state={isPicked ? 'picked' : picked ? 'passed' : 'open'}
                onPick={() => pick(look)}
              />
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
