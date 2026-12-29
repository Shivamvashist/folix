'use client';

import {
  addItem,
  canAddItem,
  getFieldLock,
  getTextProblem,
  moveItem,
  readText,
  removeItem,
  setText,
} from '@folix/schema';
import type { AddItemProps, ItemActionsProps, TemplateUi, TextProps } from '@folix/templates';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { type KeyboardEvent, use, useLayoutEffect, useRef } from 'react';

import { EditorStoreContext, useEditorStore } from '@/components/editor/editor-context';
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
function EditableText({ path, value, label, as: Tag = 'span', className, placeholder }: TextProps) {
  const store = use(EditorStoreContext);
  // Null when the field is not AI-writable text (a name, a date): those have no lock.
  const isLocked = useEditorStore((state) => getFieldLock(state.document.content, path));
  const ref = useRef<HTMLElement | null>(null);
  const textBefore = useRef(value);

  // Show the stored value whenever it changes from outside (undo, a list reorder).
  useLayoutEffect(() => {
    const element = ref.current;
    if (element && document.activeElement !== element && element.textContent !== value) {
      element.textContent = value;
    }
  }, [value]);

  function readTyped(): string {
    return ref.current?.textContent ?? '';
  }

  /** Every key is stored, so nothing typed waits for the field to be left. */
  function handleInput() {
    if (!store) return;
    const { document: current, type, setNotice } = store.getState();
    const typed = readTyped();
    // Half an address is not one yet: it is judged when the field is left.
    if (!path.endsWith('.url')) {
      setNotice(getTextProblem(current.content, path, typed));
      type(path, (content) => setText(content, path, typed));
    }
  }

  function handleBlur() {
    if (!store) return;
    const { document: current, type, endTyping, setNotice } = store.getState();
    const typed = readTyped();
    setNotice(getTextProblem(current.content, path, typed));
    type(path, (content) => setText(content, path, typed));
    const stored = readText(store.getState().document.content, path);
    // Typed and taken back is no change, so it must not lock the text.
    endTyping(path, { keep: stored !== textBefore.current });
    // Show what is stored: tidied, and without what did not fit.
    if (ref.current) ref.current.textContent = stored;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    // Enter and Escape belong to the keyboard's suggestions while a word is being composed.
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
    if (event.key === 'Escape') {
      event.currentTarget.textContent = textBefore.current;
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
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder}
      data-field-path={path}
      data-locked={isLocked || undefined}
      title={isLocked ? 'Your wording. It stays exactly as you wrote it.' : undefined}
      className={cn(EDITABLE, LOCKED, className)}
      onFocus={() => {
        textBefore.current = value;
      }}
      onInput={handleInput}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}

/** Leaves the field being typed in first, so its text is stored before the item moves away. */
function finishTyping() {
  if (document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable) {
    document.activeElement.blur();
  }
}

const ACTION_BUTTON =
  'flex size-7 items-center pointer-coarse:size-11 justify-center rounded-md text-white/85 transition-colors outline-none hover:bg-white/15 hover:text-white focus-visible:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent';

/**
 * Move up, move down and remove for one list item. Appears when the item is hovered, or when
 * something in it has the focus, which is how touch reaches it. Hidden, it takes no taps.
 */
function ItemActions({ list, index, label, className }: ItemActionsProps) {
  const update = useEditorStore((state) => state.updateContent);
  const length = useEditorStore((state) => getListLength(state.document.content, list));
  // A caller that passes its own named-group trigger (nested lists) replaces the default one.
  const hasOwnTrigger = className?.includes('group-hover/') ?? false;

  function change(edit: Parameters<typeof update>[0]) {
    finishTyping();
    update(edit);
  }

  return (
    <span
      contentEditable={false}
      // Pressing a control must not close it by taking the focus out of the item.
      onMouseDown={(event) => event.preventDefault()}
      className={cn(
        'absolute -top-3.5 right-0 z-20 flex gap-0.5 rounded-lg bg-black/85 p-0.5 opacity-0 shadow-lg backdrop-blur transition-opacity focus-within:opacity-100 pointer-coarse:pointer-events-none',
        '[:focus-within>&]:pointer-events-auto [:focus-within>&]:opacity-100',
        !hasOwnTrigger &&
          'group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:opacity-100',
        className,
      )}
    >
      <button
        type="button"
        className={ACTION_BUTTON}
        aria-label={`Move ${label} up`}
        disabled={index === 0}
        onClick={() => change((current) => moveItem(current, list, index, -1))}
      >
        <ArrowUp aria-hidden="true" className="size-3.5" />
      </button>
      <button
        type="button"
        className={ACTION_BUTTON}
        aria-label={`Move ${label} down`}
        disabled={index >= length - 1}
        onClick={() => change((current) => moveItem(current, list, index, 1))}
      >
        <ArrowDown aria-hidden="true" className="size-3.5" />
      </button>
      <button
        type="button"
        className={ACTION_BUTTON}
        aria-label={`Remove ${label}`}
        onClick={() => change((current) => removeItem(current, list, index))}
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
      onClick={() => {
        finishTyping();
        update((current) => addItem(current, list));
      }}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-current/35 px-3.5 font-sans text-xs font-medium opacity-70 transition-opacity outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-(--t-accent) pointer-coarse:h-11',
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

/** The `ui` passed to a template inside the editor. The editor adds the message line. */
export const EDITING_UI: Omit<TemplateUi, 'messages'> = {
  isEditing: true,
  Text: EditableText,
  ItemActions,
  AddItem,
};
