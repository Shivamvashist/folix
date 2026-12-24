'use client';

import type { PortfolioContent, TemplateId } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { useEffect } from 'react';

import { TemplateActionBar } from '@/components/intake/template-action-bar';
import { TemplateChoice } from '@/components/intake/template-choice';

type TemplateStepProps = {
  /** The page to be built, shown in every template. */
  content: PortfolioContent;
  /** Null until the person picks one: nothing is chosen for them. */
  value: TemplateId | null;
  onChange: (templateId: TemplateId) => void;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
  isCreating: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onCreate: (templateId: TemplateId) => void;
};

/** The last step of every intake path: pick a template, then build. */
export function TemplateStep({
  content,
  value,
  onChange,
  fontClassName,
  isCreating,
  errorMessage,
  onBack,
  onCreate,
}: TemplateStepProps) {
  // The step before can be long, and its scroll position would land people halfway down the list.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div>
      <TemplateChoice content={content} value={value} onChange={onChange} fontClassName={fontClassName} />
      <TemplateActionBar
        selected={value ? getTemplate(value) : null}
        isCreating={isCreating}
        errorMessage={errorMessage}
        onBack={onBack}
        onCreate={() => {
          if (value) onCreate(value);
        }}
      />
    </div>
  );
}
