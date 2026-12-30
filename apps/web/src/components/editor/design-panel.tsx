'use client';

import { ACCENT_IDS } from '@folix/schema';
import { ACCENTS, getTemplate } from '@folix/templates';
import { useEffect, useId, useRef } from 'react';

import { AvatarPicker } from '@/components/editor/avatar-picker';
import { useEditorStore } from '@/components/editor/editor-context';
import { FontPicker } from '@/components/editor/font-picker';
import { ReelTiming } from '@/components/editor/reel-timing';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { SwitchTemplateButton } from '@/components/editor/switch-template-button';
import { TemplatePicker } from '@/components/editor/template-picker';
import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

type DesignPanelProps = {
  /** Whether the list of templates is open. */
  isChoosing: boolean;
  onChoosingChange: (isChoosing: boolean) => void;
};

/**
 * The Design tab: accent, fonts and settings that belong to one template (Cameo's
 * character, Reel's timing), then
 * the way to another template. The list of templates stays away until it is asked for. Every
 * change is an undoable edit that autosaves with the draft.
 */
export function DesignPanel({ isChoosing, onChoosingChange }: DesignPanelProps) {
  const templateId = useEditorStore((state) => state.document.templateId);
  const theme = useEditorStore((state) => state.document.theme);
  const setTheme = useEditorStore((state) => state.setTheme);
  const pickerId = useId();
  const switcherRef = useRef<HTMLDivElement>(null);

  // The list opens below the fold of the panel, so bring it up.
  useEffect(() => {
    if (isChoosing) switcherRef.current?.scrollIntoView({ block: 'nearest' });
  }, [isChoosing]);

  return (
    <div className="space-y-3">
      {templateId === 'cameo' ? <AvatarPicker /> : null}
      <SidebarGroup title="Accent">
        <div
          role="radiogroup"
          onKeyDown={moveInRadioGroup}
          aria-label="Accent colour"
          className="flex flex-wrap gap-2.5"
        >
          {ACCENT_IDS.map((accentId) => {
            const isSelected = accentId === theme.accent;
            return (
              <button
                key={accentId}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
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

      <div ref={switcherRef} className="space-y-3">
        <SwitchTemplateButton
          current={getTemplate(templateId)}
          isOpen={isChoosing}
          onToggle={() => onChoosingChange(!isChoosing)}
          controls={pickerId}
        />
        {isChoosing ? <TemplatePicker id={pickerId} /> : null}
      </div>
    </div>
  );
}
