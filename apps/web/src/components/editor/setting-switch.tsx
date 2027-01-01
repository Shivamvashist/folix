'use client';

import { useMutation } from '@tanstack/react-query';
import { type ReactNode, useId } from 'react';

import { Switch } from '@/components/ui/switch';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import type { ActionResult } from '@/lib/action-result';

type SettingSwitchProps = {
  label: ReactNode;
  /** What it means as it stands now. */
  hint: ReactNode;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** Asked before anything moves. False leaves the switch as it is. */
  canChange?: (isOn: boolean) => boolean;
  /** Stores the choice. */
  save: (isOn: boolean) => Promise<ActionResult>;
};

/** A setting of the page that is saved by itself. It moves at once, and back again if saving fails. */
export function SettingSwitch({ label, hint, isOn, onChange, canChange, save }: SettingSwitchProps) {
  const hintId = useId();
  const mutation = useMutation({
    mutationFn: async (next: boolean) => {
      const result = await save(next);
      if (!result.ok) throw new ActionFailure(result.error.message, result.error.code);
    },
    retry: retryUnlessActionFailure,
    onMutate: (next) => onChange(next),
    onError: (_error, next) => onChange(!next),
  });

  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-medium">
        {label}
        <Switch
          checked={isOn}
          disabled={mutation.isPending}
          aria-describedby={hintId}
          onChange={(event) => {
            const next = event.target.checked;
            if (canChange?.(next) ?? true) mutation.mutate(next);
          }}
        />
      </label>
      <p id={hintId} className="text-sm text-muted-foreground">
        {hint}
      </p>
      {mutation.isError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {toFailureMessage(mutation.error)}
        </p>
      ) : null}
    </div>
  );
}
