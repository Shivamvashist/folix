'use client';

import { useState } from 'react';

import { ChoicePills } from '@/components/shared/choice-pills';

/** `ChoicePills` with something to choose, for the style guide. */
export function ChoicePillsDemo() {
  const [value, setValue] = useState(30);
  return (
    <ChoicePills
      label="How far back"
      options={[7, 30, 90].map((days) => ({ value: days, label: `${days} days` }))}
      value={value}
      onChange={setValue}
      className="w-fit"
    />
  );
}
