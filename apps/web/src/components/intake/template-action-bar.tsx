'use client';

import type { TemplateDefinition } from '@folix/templates';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { BAR_BACK_CLASS, BAR_KEY, FloatingActionBar } from '@/components/intake/floating-action-bar';
import { KeyButton } from '@/components/shared/key-button';
import { Button } from '@/components/ui/button';

type TemplateActionBarProps = {
  /** The chosen template, or null while nothing is chosen yet. */
  selected: TemplateDefinition | null;
  isCreating: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onCreate: () => void;
};

const STATUS_ID = 'template-action-status';

/** Back and build, always in reach under the list of templates. */
export function TemplateActionBar({
  selected,
  isCreating,
  errorMessage,
  onBack,
  onCreate,
}: TemplateActionBarProps) {
  return (
    <FloatingActionBar
      statusId={STATUS_ID}
      errorMessage={errorMessage}
      status={
        selected ? (
          <>
            Wearing <span className="font-medium text-foreground">{selected.name}</span>
          </>
        ) : (
          'Pick a look to continue'
        )
      }
      back={
        <Button variant="ghost" onClick={onBack} disabled={isCreating} className={BAR_BACK_CLASS}>
          <ArrowLeft aria-hidden="true" />
          Back
        </Button>
      }
      action={
        <KeyButton
          tone="brand"
          onClick={onCreate}
          disabled={!selected || isCreating}
          isDown={isCreating}
          aria-describedby={STATUS_ID}
          {...BAR_KEY}
        >
          {isCreating ? 'Building...' : 'Build my portfolio'}
          <ArrowRight aria-hidden="true" className="group-hover/key:translate-x-1 max-sm:hidden" />
        </KeyButton>
      }
    />
  );
}
