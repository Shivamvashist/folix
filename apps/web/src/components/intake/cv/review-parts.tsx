'use client';

import { getAnswerLimit, type IntakeAnswers } from '@folix/schema';
import { Trash2 } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import { readAnswer } from '@/components/intake/answers-path';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

/** One job, project or school on the review screen, with a way to take it out. */
export function ReviewEntry({
  label,
  onRemove,
  children,
}: {
  label: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4 rounded-2xl bg-muted/60 p-4">
      <div className="flex items-center justify-between">
        <p className="eyebrow">{label}</p>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Remove ${label.toLowerCase()}`}
          onClick={onRemove}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      {children}
    </div>
  );
}

/** Said in place of a list that has nothing in it. */
export function ReviewEmpty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

type ReviewFieldProps = {
  label: string;
  path: string;
  answers: IntakeAnswers;
  onChange: (path: string, value: string) => void;
  kind?: 'text' | 'email';
  /** Room for several lines. It grows with what is in it. */
  isLong?: boolean;
  hint?: string;
  isRequired?: boolean;
};

/** One answer to check, found by its path. */
export function ReviewField({
  label,
  path,
  answers,
  onChange,
  kind = 'text',
  isLong = false,
  hint,
  isRequired = false,
}: ReviewFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const value = readAnswer(answers, path);
  const isMissing = isRequired && value.trim() === '';

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>
        {label}
        {isRequired ? <span className="text-destructive"> *</span> : null}
      </Label>
      {isLong ? (
        <Textarea
          id={id}
          aria-describedby={hint ? hintId : undefined}
          value={value}
          rows={3}
          className="field-sizing-content max-h-96 min-h-24"
          maxLength={path.endsWith('.highlights') ? undefined : getAnswerLimit(path)}
          onChange={(event) => onChange(path, event.target.value)}
        />
      ) : (
        <Input
          id={id}
          aria-describedby={hint ? hintId : undefined}
          type={kind}
          maxLength={getAnswerLimit(path)}
          value={value}
          aria-invalid={isMissing || undefined}
          onChange={(event) => onChange(path, event.target.value)}
        />
      )}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
