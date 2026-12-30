'use client';

import type { TemplateId } from '@folix/schema';

import { getTasteLook } from '@/components/tastes/looks';
import { SCENES } from '@/components/tastes/scenes';
import { TasteTile } from '@/components/tastes/taste-tile';
import { TASTES } from '@/content/tastes';
import { cn } from '@/lib/utils';

type TasteChoiceProps = {
  value: TemplateId | null;
  onPick: (templateId: TemplateId) => void;
};

/** Five looks in one word each, for who would rather choose by feeling than compare all templates. */
export function TasteChoice({ value, onPick }: TasteChoiceProps) {
  return (
    <ul
      aria-label="Tastes"
      className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5"
    >
      {TASTES.map((taste, index) => {
        const look = getTasteLook(taste.id);
        const isWide = index === TASTES.length - 1;
        return (
          <li key={taste.id} className={cn(isWide && 'max-lg:col-span-2')}>
            <TasteTile
              look={look}
              name={taste.name}
              line={taste.line}
              isWide={isWide}
              isChoice
              Scene={SCENES[taste.id]}
              state={look.templateId === value ? 'picked' : 'open'}
              onPick={() => onPick(look.templateId)}
            />
          </li>
        );
      })}
    </ul>
  );
}
