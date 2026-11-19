'use client';

import { ACCENT_IDS, moveSection, type SectionId, setSectionVisibility, setShowEmail } from '@folix/schema';
import { ACCENTS, TEMPLATE_LIST } from '@folix/templates';
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Redo2, Undo2 } from 'lucide-react';

import { useEditorStore } from '@/components/editor/editor-context';
import { PublishPanel } from '@/components/editor/publish-panel';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { Button } from '@/components/ui/button';
import type { SaveState } from '@/hooks/use-autosave';
import { cn } from '@/lib/utils';

type EditorSidebarProps = {
  className?: string;
  portfolioId: string;
  initialSlug: string | null;
  isInitiallyPublished: boolean;
  saveState: SaveState;
  saveMessage: string | null;
  onFlush: () => Promise<boolean>;
};

const SAVE_LABELS: Record<SaveState, string> = {
  saved: 'All changes saved',
  unsaved: 'Unsaved changes',
  saving: 'Saving',
  error: 'Not saved',
  conflict: 'Changed elsewhere',
};

const SECTION_LABELS: Record<SectionId, string> = {
  about: 'About',
  projects: 'Projects',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};

const ICON_BUTTON =
  'flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-30 disabled:hover:bg-transparent';

export function EditorSidebar({
  className,
  portfolioId,
  initialSlug,
  isInitiallyPublished,
  saveState,
  saveMessage,
  onFlush,
}: EditorSidebarProps) {
  const content = useEditorStore((state) => state.document.content);
  const templateId = useEditorStore((state) => state.document.templateId);
  const theme = useEditorStore((state) => state.document.theme);
  const canUndo = useEditorStore((state) => state.past.length > 0);
  const canRedo = useEditorStore((state) => state.future.length > 0);
  // Actions never change identity, so selecting them causes no re-renders.
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const setTemplate = useEditorStore((state) => state.setTemplate);
  const setTheme = useEditorStore((state) => state.setTheme);
  const updateContent = useEditorStore((state) => state.updateContent);
  const isTroubled = saveState === 'error' || saveState === 'conflict';

  return (
    <aside aria-label="Portfolio settings" className={cn('space-y-3', className)}>
      {/* Save status and undo */}
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-border bg-card py-2 pr-2 pl-5">
        <p role="status" className={cn('flex items-center gap-2 text-sm', isTroubled && 'text-destructive')}>
          <span
            aria-hidden="true"
            className={cn(
              'size-2 rounded-full',
              saveState === 'saved' && 'bg-success',
              (saveState === 'unsaved' || saveState === 'saving') && 'animate-pulse bg-muted-foreground',
              isTroubled && 'bg-destructive',
            )}
          />
          {SAVE_LABELS[saveState]}
        </p>
        <div className="flex">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 aria-hidden="true" />
          </Button>
        </div>
      </div>
      {isTroubled && saveMessage ? (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {saveMessage}
        </p>
      ) : null}

      <SidebarGroup title="Template">
        <div role="radiogroup" aria-label="Template" className="grid gap-2">
          {TEMPLATE_LIST.map((template) => {
            const isSelected = template.id === templateId;
            return (
              <button
                key={template.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setTemplate(template.id)}
                className={cn(
                  'flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isSelected ? 'border-foreground bg-muted' : 'border-border hover:bg-accent',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                    isSelected ? 'border-foreground bg-foreground text-background' : 'border-input',
                  )}
                >
                  {isSelected ? <Check className="size-3" strokeWidth={3} /> : null}
                </span>
                <span>
                  <span className="block font-display text-base font-semibold tracking-tight">
                    {template.name}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{template.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </SidebarGroup>

      <SidebarGroup title="Accent">
        <div role="radiogroup" aria-label="Accent colour" className="flex gap-2.5">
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

      <SidebarGroup title="Sections">
        <ul className="-mx-2">
          {content.sections.map((section, index) => (
            <li key={section.id} className="flex items-center gap-1 rounded-xl py-0.5 pr-1 pl-2">
              <span
                className={cn(
                  'flex-1 text-sm font-medium',
                  !section.isVisible && 'text-muted-foreground line-through',
                )}
              >
                {SECTION_LABELS[section.id]}
              </span>
              <button
                type="button"
                className={ICON_BUTTON}
                aria-label={`Move ${SECTION_LABELS[section.id]} up`}
                disabled={index === 0}
                onClick={() => updateContent((current) => moveSection(current, section.id, -1))}
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                className={ICON_BUTTON}
                aria-label={`Move ${SECTION_LABELS[section.id]} down`}
                disabled={index === content.sections.length - 1}
                onClick={() => updateContent((current) => moveSection(current, section.id, 1))}
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                className={ICON_BUTTON}
                aria-pressed={section.isVisible}
                aria-label={`Show ${SECTION_LABELS[section.id]}`}
                onClick={() =>
                  updateContent((current) => setSectionVisibility(current, section.id, !section.isVisible))
                }
              >
                {section.isVisible ? (
                  <Eye aria-hidden="true" className="size-4" />
                ) : (
                  <EyeOff aria-hidden="true" className="size-4" />
                )}
              </button>
            </li>
          ))}
        </ul>
        <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 border-t border-border pt-4 text-sm font-medium">
          Show my email on the page
          <input
            type="checkbox"
            className="size-5 accent-foreground"
            checked={content.contact.showEmail}
            onChange={(event) => updateContent((current) => setShowEmail(current, event.target.checked))}
          />
        </label>
      </SidebarGroup>

      <PublishPanel
        portfolioId={portfolioId}
        initialSlug={initialSlug}
        isInitiallyPublished={isInitiallyPublished}
        ownerName={content.basics.name}
        hasUnsavedChanges={saveState !== 'saved'}
        onFlush={onFlush}
      />
    </aside>
  );
}
