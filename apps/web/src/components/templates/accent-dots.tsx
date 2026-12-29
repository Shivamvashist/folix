'use client';

import { ACCENT_IDS, type AccentId } from '@folix/schema';
import { ACCENTS } from '@folix/templates';

import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

type AccentDotsProps = {
  value: AccentId;
  onChange: (accent: AccentId) => void;
};

/** The accent colours as a row of dots to try on. */
export function AccentDots({ value, onChange }: AccentDotsProps) {
  return (
    <div
      role="radiogroup"
      onKeyDown={moveInRadioGroup}
      aria-label="Accent colour"
      className="flex gap-1.5 px-2"
    >
      {ACCENT_IDS.map((accentId) => (
        <button
          key={accentId}
          type="button"
          role="radio"
          aria-checked={accentId === value}
          tabIndex={accentId === value ? 0 : -1}
          aria-label={ACCENTS[accentId].name}
          title={ACCENTS[accentId].name}
          onClick={() => onChange(accentId)}
          style={{ backgroundColor: ACCENTS[accentId].solid }}
          className={cn(
            'size-7 rounded-full transition-transform outline-none hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/60',
            accentId === value && 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
          )}
        />
      ))}
    </div>
  );
}
