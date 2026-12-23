'use client';

import { moveSection, type SectionId, setSectionVisibility, setShowEmail } from '@folix/schema';
import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';

import { useEditorStore } from '@/components/editor/editor-context';
import { LockedFields } from '@/components/editor/locked-fields';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { cn } from '@/lib/utils';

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

/** The Content tab: section order and visibility, the email switch, and locked wording. */
export function ContentPanel() {
  const content = useEditorStore((state) => state.document.content);
  const updateContent = useEditorStore((state) => state.updateContent);

  return (
    <div className="space-y-3">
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

      <LockedFields />
    </div>
  );
}
