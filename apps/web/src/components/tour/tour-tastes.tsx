'use client';

import type { TemplateId } from '@folix/schema';
import { TASTE_ANSWER_MS } from '@folix/templates/tastes';
import { Shuffle } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { pickLook, type TasteLook } from '@/components/tastes/looks';
import { SCENES } from '@/components/tastes/scenes';
import { getTasteTiles } from '@/components/tastes/taste-grid';
import { TasteTile } from '@/components/tastes/taste-tile';
import { useTemplates } from '@/components/templates/templates-context';
import { Button } from '@/components/ui/button';
import { TOUR } from '@/content/tour';
import { cn } from '@/lib/utils';

type TourTastesProps = {
  isStill: boolean;
  /** The template that was just looked at: a surprise is a different one. */
  previous: TemplateId | null;
  onPick: (look: TasteLook) => void;
};

/** Five tastes, each a small picture of its template that answers when it is picked. */
export function TourTastes({ isStill, previous, onPick }: TourTastesProps) {
  const [picked, setPicked] = useState<TasteLook | null>(null);
  const { isOff } = useTemplates();
  const { gridClassName, tiles } = getTasteTiles(isOff);
  const title = useRef<HTMLHeadingElement>(null);
  const leave = useEffectEvent(onPick);

  // What was pressed to get here is gone, so the keyboard and the screen reader start at the title.
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    if (!picked) return;
    const timer = setTimeout(() => leave(picked), isStill ? 0 : TASTE_ANSWER_MS);
    return () => clearTimeout(timer);
  }, [picked, isStill]);

  function pick(look: TasteLook) {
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
        <Button variant="outline" onClick={() => pick(pickLook(previous, { isOff }))}>
          <Shuffle aria-hidden="true" />
          {TOUR.tastes.surprise}
        </Button>
      </div>

      <ul className={cn('mt-7 grid gap-x-3 gap-y-6 sm:gap-x-4', gridClassName)}>
        {tiles.map(({ taste: option, look, isWide }, index) => {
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
