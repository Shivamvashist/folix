'use client';

import { ACCENT_IDS } from '@folix/schema';
import { ACCENTS, getTemplate, TEMPLATE_LIST } from '@folix/templates';
import { Check } from 'lucide-react';

import { useEditorStore } from '@/components/editor/editor-context';
import { ReelTiming } from '@/components/editor/reel-timing';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { cn } from '@/lib/utils';

/** A tiny mark for each template tile, so similar names (Index, Ink) never look alike. */
const TEMPLATE_MARKS: Record<string, string> = {
  folio: 'Aa',
  console: '>_',
  canvas: '+',
  index: '01',
  reel: '00:',
  deck: '\u2660',
  ink: 'i.',
  nova: '\u2726',
};

/**
 * The Design tab: which template, which accent, and settings that belong to one template
 * (Reel's timing). Every change is an undoable edit that autosaves with the draft.
 */
export function DesignPanel() {
  const templateId = useEditorStore((state) => state.document.templateId);
  const theme = useEditorStore((state) => state.document.theme);
  const setTemplate = useEditorStore((state) => state.setTemplate);
  const setTheme = useEditorStore((state) => state.setTheme);
  const selected = getTemplate(templateId);

  return (
    <div className="space-y-3">
      <SidebarGroup title="Template">
        <div role="radiogroup" aria-label="Template" className="grid grid-cols-2 gap-2">
          {TEMPLATE_LIST.map((template) => {
            const isSelected = template.id === templateId;
            return (
              <button
                key={template.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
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
                  {isSelected ? (
                    <Check className="size-3.5" strokeWidth={3} />
                  ) : (
                    (TEMPLATE_MARKS[template.id] ?? template.name.slice(0, 2))
                  )}
                </span>
                <span className="truncate font-display text-sm font-semibold tracking-tight">
                  {template.name}
                </span>
              </button>
            );
          })}
        </div>
        <p id="template-description" className="mt-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{selected.name}.</span> {selected.description}
        </p>
      </SidebarGroup>

      <SidebarGroup title="Accent">
        <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-2.5">
          {ACCENT_IDS.map((accentId) => {
            const isSelected = accentId === theme.accent;
            return (
              <button
                key={accentId}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={ACCENTS[accentId].name}
                title={ACCENTS[accentId].name}
                onClick={() => setTheme({ ...theme, accent: accentId })}
                style={{ backgroundColor: ACCENTS[accentId].solid }}
                className={cn(
                  'size-9 rounded-full transition-transform outline-none hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/60',
                  isSelected && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
                )}
              />
            );
          })}
        </div>
      </SidebarGroup>

      {templateId === 'reel' ? <ReelTiming /> : null}
    </div>
  );
}
