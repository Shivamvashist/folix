'use client';

import { buildContentFromAnswers, DEFAULT_THEME, type IntakeAnswers, type TemplateId } from '@folix/schema';
import { STATIC_UI, TEMPLATE_COLLECTIONS } from '@folix/templates';
import { Check } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';

import { ScaledPreview } from '@/components/templates/scaled-preview';
import { cn } from '@/lib/utils';

type TemplateChoiceProps = {
  answers: IntakeAnswers;
  value: TemplateId;
  onChange: (templateId: TemplateId) => void;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
};

/** Each template rendered with the person's own answers, so they choose by seeing their page. */
export function TemplateChoice({ answers, value, onChange, fontClassName }: TemplateChoiceProps) {
  const content = useMemo(() => buildContentFromAnswers(answers), [answers]);

  return (
    <div role="radiogroup" aria-label="Template" className="space-y-10">
      {TEMPLATE_COLLECTIONS.map((collection) => (
        <div key={collection.id} role="group" aria-label={collection.name}>
          <div aria-hidden="true" className="mb-4 flex flex-wrap items-baseline gap-x-3">
            <p className="font-display text-xl font-semibold tracking-tight">{collection.name}</p>
            <p className="text-sm text-muted-foreground">{collection.description}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {collection.templates.map((template, index) => {
              const isSelected = template.id === value;
              return (
                <motion.div
                  key={template.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 160, damping: 22, delay: 0.1 + index * 0.08 }}
                  whileHover={{ y: -4 }}
                  className={cn(
                    'group relative rounded-3xl border-2 bg-card p-3 text-left transition-colors focus-within:ring-3 focus-within:ring-ring/50',
                    isSelected ? 'border-foreground' : 'border-border hover:border-input',
                  )}
                >
                  {/* The radio is an overlay over the whole card: the preview contains links, which a
                button must not. */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`${template.name}: ${template.description}`}
                    onClick={() => onChange(template.id)}
                    className="absolute inset-0 z-10 rounded-3xl outline-none"
                  />
                  <ScaledPreview
                    fontClassName={fontClassName}
                    placeholder={<span className="font-display text-5xl">{template.mark}</span>}
                  >
                    <template.Component content={content} theme={DEFAULT_THEME} ui={STATIC_UI} />
                  </ScaledPreview>
                  <div className="flex items-start justify-between gap-3 px-2 pt-4 pb-1">
                    <div>
                      <p className="font-display text-xl font-semibold tracking-tight">{template.name}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">{template.description}</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                        isSelected ? 'border-foreground bg-foreground text-background' : 'border-input',
                      )}
                    >
                      {isSelected ? <Check className="size-4" strokeWidth={3} /> : null}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
