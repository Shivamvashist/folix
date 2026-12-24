'use client';

import { ACCENT_IDS } from '@folix/schema';
import { ACCENTS } from '@folix/templates';

import { useEditorStore } from '@/components/editor/editor-context';
import { FontPicker } from '@/components/editor/font-picker';
import { ReelTiming } from '@/components/editor/reel-timing';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { TemplatePicker } from '@/components/editor/template-picker';
import { cn } from '@/lib/utils';

/**
 * The Design tab: which template, which accent and fonts, and settings that belong to one template
 * (Reel's timing). Every change is an undoable edit that autosaves with the draft.
 */
export function DesignPanel() {
  const templateId = useEditorStore((state) => state.document.templateId);
  const theme = useEditorStore((state) => state.document.theme);
  const setTheme = useEditorStore((state) => state.setTheme);

  return (
    <div className="space-y-3">
      <TemplatePicker />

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

      <FontPicker />

      {templateId === 'reel' ? <ReelTiming /> : null}
    </div>
  );
}
