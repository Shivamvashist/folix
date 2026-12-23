'use client';

import { addItem, canAddItem, getFieldLock, moveItem, removeItem, setText } from '@folix/schema';
import type { AddItemProps, ItemActionsProps, TemplateUi, TextProps } from '@folix/templates';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { type KeyboardEvent, useLayoutEffect, useRef } from 'react';

import { useEditorStore } from '@/components/editor/editor-context';
import { cn } from '@/lib/utils';

/**
 * The editing versions of the three pieces a template renders. The template's own markup and
 * classes are kept, so the editor shows the real page, and every text on it can be typed into.
 */

const EDITABLE =
  'cursor-text rounded-[0.2em] outline-none transition-[background-color,box-shadow] duration-150 hover:bg-(--t-accent)/15 focus:bg-(--t-accent)/20 focus:shadow-[0_0_0_2px_var(--t-accent)] empty:inline-block empty:min-w-12 empty:before:opacity-40 empty:before:content-[attr(data-placeholder)]';

/** Locked text, outlined only while the owner has asked to see locks (the frame carries `data-show-locks`). */
const LOCKED =
  'in-data-show-locks:data-locked:bg-(--t-accent)/12 in-data-show-locks:data-locked:outline-2 in-data-show-locks:data-locked:outline-offset-2 in-data-show-locks:data-locked:outline-(--t-accent) in-data-show-locks:data-locked:outline-dashed';

/**
 * A text field edited in place. The browser owns the text while the user types. React never
 * renders it as a child, because the browser replaces text nodes during editing and React
 * would then be updating a node that is no longer on the page.
 */
function EditableText({
  path,
  value,
  label,
  as: Tag = 'span',
  className,
  placeholder,
  isMultiline,
}: TextProps) {
  const update = useEditorStore((state) => state.updateContent);
  // Null when the field is not AI-writable text (a name, a date): those have no lock.
  const isLocked = useEditorStore((state) => getFieldLock(state.document.content, path));
  const ref = useRef<HTMLElement | null>(null);

  // Show the stored value whenever it changes from outside (undo, a list reorder).
  useLayoutEffect(() => {
    const element = ref.current;
    if (element && document.activeElement !== element && element.textContent !== value) {
      element.textContent = value;
    }
  }, [value]);

  function handleBlur() {
    const element = ref.current;
    if (!element) return;
    const typed = element.textContent ?? '';
    update((content) => setText(content, path, typed));
    // Show the tidied text even when it equals the stored value and nothing re-renders.
    element.textContent = typed.replace(/\s+/g, ' ').trim();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
    if (event.key === 'Escape') {
      event.currentTarget.textContent = value;
      event.currentTarget.blur();
    }
  }

  return (
    <Tag
      ref={(element: HTMLElement | null) => {
        ref.current = element;
      }}
      role="textbox"
      tabIndex={0}
      aria-label={label}
      aria-multiline={isMultiline || undefined}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder}
      data-field-path={path}
      data-locked={isLocked || undefined}
      title={isLocked ? 'Your wording. Locked, so AI rewrites leave it alone.' : undefined}
      className={cn(EDITABLE, LOCKED, className)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}

const ACTION_BUTTON =
  'flex size-7 items-center justify-center rounded-md text-white/85 transition-colors outline-none hover:bg-white/15 hover:text-white focus-visible:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent';

/** Move up, move down and remove for one list item. Appears when the item is hovered or focused. */
function ItemActions({ list, index, label, className }: ItemActionsProps) {
  const update = useEditorStore((state) => state.updateContent);
  const length = useEditorStore((state) => getListLength(state.document.content, list));
  // A caller that passes its own named-group trigger (nested lists) replaces the default one.
  const hasOwnTrigger = className?.includes('group-hover/') ?? false;

  return (
    <span
      contentEditable={false}
      className={cn(
        'absolute -top-3.5 right-0 z-20 flex gap-0.5 rounded-lg bg-black/85 p-0.5 opacity-0 shadow-lg backdrop-blur transition-opacity focus-within:opacity-100',
        !hasOwnTrigger && 'group-hover:opacity-100',
        className,
      )}
    >
      <button
        type="button"
        className={ACTION_BUTTON}
        aria-label={`Move ${label} up`}
        disabled={index === 0}
        onClick={() => update((current) => moveItem(current, list, index, -1))}
      >
        <ArrowUp aria-hidden="true" className="size-3.5" />
      </button>
      <button
        type="button"
        className={ACTION_BUTTON}
        aria-label={`Move ${label} down`}
        disabled={index >= length - 1}
        onClick={() => update((current) => moveItem(current, list, index, 1))}
      >
        <ArrowDown aria-hidden="true" className="size-3.5" />
      </button>
      <button
        type="button"
        className={ACTION_BUTTON}
        aria-label={`Remove ${label}`}
        onClick={() => update((current) => removeItem(current, list, index))}
      >
        <Trash2 aria-hidden="true" className="size-3.5" />
      </button>
    </span>
  );
}

function AddItem({ list, label, className }: AddItemProps) {
  const update = useEditorStore((state) => state.updateContent);
  const canAdd = useEditorStore((state) => canAddItem(state.document.content, list));
  if (!canAdd) return null;

  return (
    <button
      type="button"
      contentEditable={false}
      onClick={() => update((current) => addItem(current, list))}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-current/35 px-3.5 font-sans text-xs font-medium opacity-70 transition-opacity outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-(--t-accent)',
        className,
      )}
    >
      <Plus aria-hidden="true" className="size-3.5" />
      {label}
    </button>
  );
}

function getListLength(content: unknown, listPath: string): number {
  let current: unknown = content;
  for (const segment of listPath.split('.')) {
    if (current === null || typeof current !== 'object') return 0;
    current = (current as Record<string, unknown>)[segment];
  }
  return Array.isArray(current) ? current.length : 0;
}

/** The `ui` passed to a template inside the editor. */
export const EDITING_UI: TemplateUi = {
  isEditing: true,
  Text: EditableText,
  ItemActions,
  AddItem,
};
