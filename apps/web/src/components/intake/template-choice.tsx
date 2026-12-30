'use client';

import type { PortfolioContent, TemplateId } from '@folix/schema';

import { TemplateTile } from '@/components/intake/template-tile';
import { useTemplates } from '@/components/templates/templates-context';
import { moveInRadioGroup } from '@/lib/radio-keys';

type TemplateChoiceProps = {
  content: PortfolioContent;
  value: TemplateId | null;
  onChange: (templateId: TemplateId) => void;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
};

/** Each template rendered with the person's own details, so they choose by seeing their page. */
export function TemplateChoice({ content, value, onChange, fontClassName }: TemplateChoiceProps) {
  const { collections } = useTemplates();
  return (
    <div role="radiogroup" onKeyDown={moveInRadioGroup} aria-label="Template" className="space-y-10">
      {collections.map((collection) => (
        <div key={collection.id} role="group" aria-label={collection.name}>
          <div aria-hidden="true" className="mb-4 flex flex-wrap items-baseline gap-x-3">
            <p className="font-display text-xl font-semibold tracking-tight">{collection.name}</p>
            <p className="text-sm text-muted-foreground">{collection.description}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {collection.templates.map((template) => (
              <TemplateTile
                key={template.id}
                template={template}
                content={content}
                isSelected={template.id === value}
                onSelect={() => onChange(template.id)}
                fontClassName={fontClassName}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
