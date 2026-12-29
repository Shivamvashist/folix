'use client';

import { BODY_FONT_IDS, type FontChoice, HEADING_FONT_IDS } from '@folix/schema';
import { BODY_FONTS, HEADING_FONTS } from '@folix/templates';

import { useEditorStore } from '@/components/editor/editor-context';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

type FontRowProps<TId extends string> = {
  label: string;
  ids: readonly TId[];
  fonts: Record<TId, { name: string; family: string }>;
  value: TId | undefined;
  onChange: (next: TId | undefined) => void;
};

/** One row of fonts, each shown in its own letters. The first choice is the template's own. */
function FontRow<TId extends string>({ label, ids, fonts, value, onChange }: FontRowProps<TId>) {
  const options = [
    { id: undefined, name: 'Template default', family: undefined },
    ...ids.map((id) => ({ id, ...fonts[id] })),
  ];
  const selected = options.find((option) => option.id === value);

  return (
    <div>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="truncate text-muted-foreground">{selected?.name}</span>
      </p>
      <div
        role="radiogroup"
        onKeyDown={moveInRadioGroup}
        aria-label={label}
        className="mt-2 grid grid-cols-5 gap-1.5"
      >
        {options.map((option) => {
          const isSelected = option.id === value;
          return (
            <button
              key={option.id ?? 'default'}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              aria-label={option.name}
              title={option.name}
              onClick={() => onChange(option.id)}
              style={option.family ? { fontFamily: option.family } : undefined}
              className={cn(
                'flex h-11 items-center justify-center rounded-xl border text-lg transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                option.id === undefined && 'text-xs text-muted-foreground',
                isSelected ? 'border-foreground bg-muted text-foreground' : 'border-border hover:bg-accent',
              )}
            >
              {option.id === undefined ? 'Auto' : 'Aa'}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Fonts for headings and for text. Each template comes with its own; a choice here replaces
 * it and follows the owner when they switch template. An undoable edit, saved with the draft.
 */
export function FontPicker() {
  const theme = useEditorStore((state) => state.document.theme);
  const setTheme = useEditorStore((state) => state.setTheme);

  function choose(change: FontChoice) {
    const { heading, body } = { ...theme.fonts, ...change };
    const fonts = { ...(heading ? { heading } : {}), ...(body ? { body } : {}) };
    const { fonts: _previous, ...rest } = theme;
    setTheme(Object.keys(fonts).length > 0 ? { ...rest, fonts } : rest);
  }

  return (
    <SidebarGroup title="Fonts">
      <div className="space-y-5">
        <FontRow
          label="Headings"
          ids={HEADING_FONT_IDS}
          fonts={HEADING_FONTS}
          value={theme.fonts?.heading}
          onChange={(heading) => choose({ heading })}
        />
        <FontRow
          label="Text"
          ids={BODY_FONT_IDS}
          fonts={BODY_FONTS}
          value={theme.fonts?.body}
          onChange={(body) => choose({ body })}
        />
      </div>
    </SidebarGroup>
  );
}
