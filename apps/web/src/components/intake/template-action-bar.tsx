'use client';

import type { TemplateDefinition } from '@folix/templates';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { BAR_ACTION_CLASS, BAR_BACK_CLASS, FloatingActionBar } from '@/components/intake/floating-action-bar';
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
          'Pick a template to continue'
        )
      }
      back={
        <Button variant="ghost" onClick={onBack} disabled={isCreating} className={BAR_BACK_CLASS}>
          <ArrowLeft aria-hidden="true" />
          Back
        </Button>
      }
      action={
        <Button
          variant="brand"
          onClick={onCreate}
          disabled={!selected || isCreating}
          aria-describedby={STATUS_ID}
          className={BAR_ACTION_CLASS}
        >
          {isCreating ? 'Building...' : 'Build my portfolio'}
          <ArrowRight aria-hidden="true" className="max-sm:hidden" />
        </Button>
      }
    />
  );
}
