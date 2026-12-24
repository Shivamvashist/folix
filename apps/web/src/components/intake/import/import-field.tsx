'use client';

import {
  LIST_LIMITS,
  type PortfolioContent,
  readPoints,
  readText,
  setItems,
  setPoints,
  setText,
  setUrl,
  splitItems,
  splitPoints,
  TEXT_LIMITS,
  toImportUrl,
} from '@folix/schema';
import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

/** Changes the reviewed copy. Edits are functions, so two in a row never undo each other. */
export type EditImport = (change: (content: PortfolioContent) => PortfolioContent) => void;

export type ImportFieldSpec = {
  /** Where the text lives, such as `projects.0.title`. Paths come from code, never from input. */
  path: string;
  label: string;
  /** `points` is one point per line, `items` a comma list. */
  kind?: 'line' | 'long' | 'points' | 'items' | 'url' | 'email';
  /** Longest text, or for `items` the most items. */
  limit?: number;
  isRequired?: boolean;
};

type ImportFieldProps = ImportFieldSpec & { content: PortfolioContent; onEdit: EditImport };

/** The id of a field's input, so the flow can put the cursor in one that needs attention. */
export function getImportFieldId(path: string): string {
  return `import-${path.replaceAll('.', '-')}`;
}

function read({ content, path, kind }: ImportFieldProps): string {
  return kind === 'points' ? readPoints(content, path) : readText(content, path);
}

/** What will not be kept as typed, said before it is lost. Null when all of it fits. */
function getNotice({ kind, limit = LIST_LIMITS.stack }: ImportFieldProps, typed: string): string | null {
  if (kind === 'url' && typed.trim() !== '' && toImportUrl(typed) === '') {
    return 'This is not a full web address yet, so it will be left off.';
  }
  if (kind === 'points') {
    const lines = splitPoints(typed);
    if (lines.length > LIST_LIMITS.highlights)
      return `Only the first ${LIST_LIMITS.highlights} points are kept.`;
    if (lines.some((line) => line.length > TEXT_LIMITS.line)) {
      return `A point can be ${TEXT_LIMITS.line} characters long. The rest of the longer one is cut.`;
    }
  }
  if (kind === 'items') {
    const items = splitItems(typed);
    if (items.length > limit) return `Only the first ${limit} are kept.`;
    if (items.some((item) => item.length > TEXT_LIMITS.listItem)) {
      return `Each one can be ${TEXT_LIMITS.listItem} characters long. Separate them with commas.`;
    }
  }
  return null;
}

function write({ path, kind, limit = LIST_LIMITS.stack }: ImportFieldProps, typed: string) {
  return (content: PortfolioContent): PortfolioContent => {
    if (kind === 'points') return setPoints(content, path, typed);
    if (kind === 'items') return setItems(content, path, typed, limit);
    if (kind === 'url') return setUrl(content, path, typed);
    return setText(content, path, typed);
  };
}

/**
 * One editable detail. The copy is updated on every keystroke, so nothing is lost by leaving
 * mid-word. What was typed stays on screen until the field is left, because the stored text is
 * tidied and would eat the space someone has just typed.
 */
export function ImportField(props: ImportFieldProps) {
  const { path, label, kind = 'line', limit = TEXT_LIMITS.short, isRequired = false, onEdit } = props;
  const [typed, setTyped] = useState<string | null>(null);
  const value = typed ?? read(props);
  const notice = typed === null ? null : getNotice(props, typed);
  const isMissing = isRequired && value.trim() === '';
  const id = getImportFieldId(path);
  const noteId = `${id}-note`;
  const note = isMissing ? 'Every page needs this.' : notice;

  const shared = {
    id,
    value,
    'aria-invalid': isMissing || (kind === 'url' && notice !== null) || undefined,
    'aria-required': isRequired || undefined,
    'aria-describedby': note ? noteId : undefined,
    onChange: (event: { target: { value: string } }) => {
      setTyped(event.target.value);
      onEdit(write(props, event.target.value));
    },
    // Text that does not fit stays as typed, next to the reason, until it is fixed.
    onBlur: () => {
      if (!notice) setTyped(null);
    },
  };

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>
        <span>
          {label}
          {isRequired ? <span className="text-destructive"> *</span> : null}
        </span>
      </Label>
      {kind === 'long' ? <Textarea {...shared} rows={4} maxLength={limit} /> : null}
      {kind === 'points' ? <Textarea {...shared} rows={4} /> : null}
      {kind === 'line' || kind === 'email' ? (
        <Input {...shared} type={kind === 'email' ? 'email' : 'text'} maxLength={limit} autoComplete="off" />
      ) : null}
      {kind === 'items' ? <Input {...shared} autoComplete="off" /> : null}
      {kind === 'url' ? (
        <Input
          {...shared}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={TEXT_LIMITS.url}
        />
      ) : null}
      {note ? (
        <p id={noteId} role="status" className="text-sm text-muted-foreground">
          {note}
        </p>
      ) : null}
    </div>
  );
}
