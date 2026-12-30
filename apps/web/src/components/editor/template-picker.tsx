'use client';

import { getTemplate } from '@folix/templates';
import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { useEditorStore } from '@/components/editor/editor-context';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { useTemplates } from '@/components/templates/templates-context';
import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

/** Every template as a small tile, grouped by collection, with the chosen one described below. */
export function TemplatePicker({ id }: { id: string }) {
  const shouldReduceMotion = useReducedMotion();
  const templateId = useEditorStore((state) => state.document.templateId);
  const setTemplate = useEditorStore((state) => state.setTemplate);
  const selected = getTemplate(templateId);
  const { collections } = useTemplates();
  /** The place of each template in the whole list, so the tiles are dealt one after another. */
  const order = collections.flatMap((collection) => collection.templates.map((template) => template.id));

  return (
    <SidebarGroup title="Template" id={id}>
      <div role="radiogroup" onKeyDown={moveInRadioGroup} aria-label="Template" className="space-y-4">
        {collections.map((collection) => (
          <div key={collection.id} role="group" aria-label={collection.name}>
            <p aria-hidden="true" className="mb-2 text-xs text-muted-foreground">
              {collection.name}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {collection.templates.map((template) => {
                const isSelected = template.id === templateId;
                return (
                  <motion.button
                    initial={shouldReduceMotion ? false : { opacity: 0, y: -18, rotate: -4 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 22,
                      delay: order.indexOf(template.id) * 0.035,
                    }}
                    key={template.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    aria-describedby={isSelected ? 'template-description' : undefined}
                    title={template.description}
                    onClick={() => setTemplate(template.id)}
                    className={cn(
                      'group flex items-center gap-2.5 rounded-2xl border p-2 pr-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      isSelected ? 'border-foreground bg-muted' : 'border-border hover:bg-accent',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-xl border text-xs font-semibold transition-transform group-hover:scale-105',
                        template.tone === 'dark'
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border bg-background text-foreground',
                      )}
                    >
                      {isSelected ? <Check className="size-3.5" strokeWidth={3} /> : template.mark}
                    </span>
                    <span className="truncate font-display text-sm font-semibold tracking-tight">
                      {template.name}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p id="template-description" className="mt-4 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{selected.name}.</span> {selected.description}
      </p>
    </SidebarGroup>
  );
}
