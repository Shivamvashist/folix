'use client';

import { isPremiumTemplate } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { useEditorStore } from '@/components/editor/editor-context';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { PremiumMark } from '@/components/premium/premium-mark';
import { usePremium } from '@/components/premium/premium-provider';
import { useTemplates } from '@/components/templates/templates-context';
import { IS_PREMIUM_ON, isComingSoon } from '@/config/premium';
import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

/** Every template as a small tile, grouped by collection, with the chosen one described below. */
export function TemplatePicker({ id }: { id: string }) {
  const shouldReduceMotion = useReducedMotion();
  const templateId = useEditorStore((state) => state.document.templateId);
  const setTemplate = useEditorStore((state) => state.setTemplate);
  const { isPremium, ask } = usePremium();
  const selected = getTemplate(templateId);
  const { collections: all } = useTemplates();
  // One that is coming soon is only here while the page wears it already.
  const collections = all
    .map((collection) => ({
      ...collection,
      templates: collection.templates.filter(({ id }) => id === templateId || !isComingSoon(id, isPremium)),
    }))
    .filter(({ templates }) => templates.length > 0);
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
                    {IS_PREMIUM_ON && !isPremium && isPremiumTemplate(template.id) ? (
                      <PremiumMark className="ml-auto" />
                    ) : null}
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
      {isComingSoon(templateId, isPremium) ? (
        <p className="mt-3 rounded-2xl bg-muted p-3.5 text-sm leading-snug">
          {selected.name} is coming soon. A page that is live in it stays as it is. To put a new one online,
          pick another template for now.
        </p>
      ) : !isPremium && isPremiumTemplate(templateId) ? (
        <div className="mt-3 flex items-start gap-3 rounded-2xl bg-pass p-3.5 text-sm leading-snug text-pass-foreground">
          <span aria-hidden="true" className="foil foil-light mt-0.5 h-9 w-2 shrink-0 rounded-[3px]" />
          <p>
            Write in it for as long as you like. Putting {selected.name} online needs a pass.{' '}
            <button
              type="button"
              onClick={() => ask({ feature: 'templates', place: 'editor', templateId })}
              className="relative font-medium underline underline-offset-4 outline-none after:absolute after:-inset-2 focus-visible:ring-3 focus-visible:ring-pass-foreground/60"
            >
              What is a pass?
            </button>
          </p>
        </div>
      ) : null}
    </SidebarGroup>
  );
}
