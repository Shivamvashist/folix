'use client';

import type { ReportReason } from '@folix/db';
import { useId } from 'react';

import { REASONS_BY_HARM, REPORT_REASON_LABELS } from '@/lib/report-reasons';

type ReasonPickerProps = {
  value: ReportReason;
  onChange: (reason: ReportReason) => void;
};

/** Why a page is taken down, as a row of choices. The owner is told the reason. */
export function ReasonPicker({ value, onChange }: ReasonPickerProps) {
  const name = useId();
  return (
    <fieldset>
      <legend className="text-sm font-medium">Reason (the owner will see it)</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {REASONS_BY_HARM.map((reason) => (
          <label
            key={reason}
            className="flex h-11 cursor-pointer items-center rounded-full border border-input bg-background px-4 text-sm font-medium transition-colors hover:bg-accent has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={reason}
              checked={value === reason}
              onChange={() => onChange(reason)}
              className="sr-only"
            />
            {REPORT_REASON_LABELS[reason]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
