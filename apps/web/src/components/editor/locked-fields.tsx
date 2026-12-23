'use client';

import { listAiTextFields, listLockedFields, setAllFieldLocks, setFieldLock } from '@folix/schema';
import { Lock, LockOpen } from 'lucide-react';

import { useEditorStore } from '@/components/editor/editor-context';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { Button } from '@/components/ui/button';

/** Moves focus to a field on the page, so the owner sees which text a list entry means. */
function focusField(path: string) {
  const field = document.querySelector<HTMLElement>(`[data-field-path="${CSS.escape(path)}"]`);
  if (!field) return;
  field.scrollIntoView({ block: 'center', behavior: 'smooth' });
  field.focus({ preventScroll: true });
}

/**
 * "Your wording": which texts are locked, and the controls to unlock or lock them. Locked
 * text is never changed when Folix writes or rewrites copy. Every change here is a normal
 * edit, so it autosaves and can be undone.
 */
export function LockedFields() {
  const content = useEditorStore((state) => state.document.content);
  const isShowingLocks = useEditorStore((state) => state.isShowingLocks);
  const setShowingLocks = useEditorStore((state) => state.setShowingLocks);
  const updateContent = useEditorStore((state) => state.updateContent);

  const locked = listLockedFields(content);
  const unlockedCount = listAiTextFields(content).filter(
    (field) => !field.value.locked && field.value.text.trim() !== '',
  ).length;

  return (
    <SidebarGroup title="Your wording">
      <p className="text-sm text-muted-foreground">
        Text you edit is locked. When Folix writes or rewrites copy, locked text stays exactly as you wrote
        it.
      </p>

      <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
        Outline locked text on the page
        <input
          type="checkbox"
          className="size-5 accent-foreground"
          checked={isShowingLocks}
          onChange={(event) => setShowingLocks(event.target.checked)}
        />
      </label>

      {locked.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-muted px-3.5 py-3 text-sm text-muted-foreground">
          <LockOpen aria-hidden="true" className="size-4 shrink-0" />
          Nothing is locked yet.
        </p>
      ) : (
        <>
          <p className="mt-4 text-sm font-medium">
            {locked.length} locked {locked.length === 1 ? 'text' : 'texts'}
          </p>
          <ul className="-mx-2 mt-2 max-h-72 space-y-0.5 overflow-y-auto">
            {locked.map((field) => (
              <li
                key={field.path}
                className="flex items-start gap-1 rounded-2xl py-1.5 pr-1 pl-2 hover:bg-accent"
              >
                <button
                  type="button"
                  onClick={() => focusField(field.path)}
                  className="min-w-0 flex-1 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="block truncate text-xs text-muted-foreground">{field.group}</span>
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Lock aria-hidden="true" className="size-3 shrink-0" />
                    {field.label}
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">{field.text}</span>
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Unlock ${field.label}, ${field.group}`}
                  title="Unlock: let Folix rewrite this"
                  onClick={() => updateContent((current) => setFieldLock(current, field.path, false))}
                >
                  <LockOpen aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-4">
        <Button
          variant="outline"
          size="sm"
          disabled={unlockedCount === 0}
          onClick={() => updateContent((current) => setAllFieldLocks(current, true))}
        >
          <Lock aria-hidden="true" />
          Lock all
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={locked.length === 0}
          onClick={() => updateContent((current) => setAllFieldLocks(current, false))}
        >
          <LockOpen aria-hidden="true" />
          Unlock all
        </Button>
      </div>
    </SidebarGroup>
  );
}
