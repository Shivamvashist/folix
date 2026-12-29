'use client';

import { TASTE_ANSWER_MS } from '@folix/templates/tastes';
import { useEffect, useState } from 'react';

import { TasteTile } from '@/components/tour/taste-tile';
import { getTasteLook, type TasteId } from '@/components/tour/tour-looks';
import { SCENES } from '@/components/tour/tour-tastes';
import { TOUR } from '@/content/tour';

/** The taste tiles of the tour. Here a pick goes nowhere, and can be made again. */
export function TasteBench({ className, titleClassName }: { className: string; titleClassName: string }) {
  const [picked, setPicked] = useState<TasteId | null>(null);

  useEffect(() => {
    if (!picked) return;
    const timer = setTimeout(() => setPicked(null), TASTE_ANSWER_MS + 600);
    return () => clearTimeout(timer);
  }, [picked]);

  return (
    <section aria-labelledby="lab-tastes" className={`border border-border bg-card ${className}`}>
      <h2 id="lab-tastes" className={titleClassName}>
        Tastes
      </h2>
      <p className="mt-2 text-muted-foreground">
        Point at one, then press it. Five templates in one word each.
      </p>
      <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {TOUR.tastes.options.map((option) => (
          <li key={option.id}>
            <TasteTile
              look={getTasteLook(option.id)}
              name={option.name}
              line={option.line}
              Scene={SCENES[option.id]}
              state={picked === option.id ? 'picked' : 'open'}
              onPick={() => setPicked(option.id)}
            />
          </li>
        ))}
      </ul>
      <p className="mt-6 font-mono text-xs text-muted-foreground">packages/templates/src/tastes</p>
    </section>
  );
}
