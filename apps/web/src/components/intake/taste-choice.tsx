'use client';

import type { TemplateId } from '@folix/schema';

import { SCENES } from '@/components/tastes/scenes';
import { getTasteTiles } from '@/components/tastes/taste-grid';
import { TasteTile } from '@/components/tastes/taste-tile';
import { useTemplates } from '@/components/templates/templates-context';
import { cn } from '@/lib/utils';

type TasteChoiceProps = {
  value: TemplateId | null;
  onPick: (templateId: TemplateId) => void;
};

/** Five looks in one word each, for who would rather choose by feeling than compare all templates. */
export function TasteChoice({ value, onPick }: TasteChoiceProps) {
  const { gridClassName, tiles } = getTasteTiles(useTemplates().isOff);
  return (
    <ul aria-label="Tastes" className={cn('grid gap-x-3 gap-y-5 sm:gap-x-4', gridClassName)}>
      {tiles.map(({ taste, look, isWide }) => (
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
      ))}
    </ul>
  );
}
