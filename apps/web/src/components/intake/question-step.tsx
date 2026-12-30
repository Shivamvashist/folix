'use client';

import { getAnswerLimit, type IntakeAnswers } from '@folix/schema';
import { CornerDownLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { type KeyboardEvent, useEffect, useId, useRef } from 'react';

import { readAnswer } from '@/components/intake/answers-path';
import type { IntakeField, IntakeStep } from '@/components/intake/intake-types';
import { Note } from '@/components/shared/marks';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type QuestionStepProps = {
  step: IntakeStep;
  answers: IntakeAnswers;
  onChange: (path: string, value: string) => void;
  /** Called on Enter (or Ctrl+Enter in a long answer). */
  onSubmit: () => void;
  error: string | null;
};

const WORD_SPRING = { type: 'spring', stiffness: 260, damping: 26 } as const;

/**
 * One question of the conversation. The question types itself in word by word, the first
 * field takes focus, and Enter moves on. Everything here respects reduced motion through the
 * MotionConfig set by the parent.
 */
export function QuestionStep({ step, answers, onChange, onSubmit, error }: QuestionStepProps) {
  const titleId = useId();
  const errorId = useId();
  const firstFieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const question = step.question(answers);
  const nudge = step.nudge?.(answers) ?? null;

  // Focus the first field soon after the question arrives, so typing can go on without the mouse.
  useEffect(() => {
    const timer = setTimeout(() => firstFieldRef.current?.focus({ preventScroll: true }), 120);
    return () => clearTimeout(timer);
  }, [step.id]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>, field: IntakeField) {
    // While a word is being composed, Enter picks a suggestion.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    const isLongAnswer = field.kind === 'textarea';
    if (isLongAnswer && !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    onSubmit();
  }

  return (
    <section aria-labelledby={titleId}>
      <p className="eyebrow">{step.eyebrow}</p>

      <h1
        id={titleId}
        className="mt-4 font-display text-4xl leading-[1.05] font-semibold tracking-tight wrap-anywhere sm:text-5xl"
      >
        <span className="sr-only">{question}</span>
        <span aria-hidden="true">
          {question.split(' ').map((word, index) => (
            <motion.span
              key={`${word}-${index}`}
              className="inline-block"
              initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ ...WORD_SPRING, delay: 0.05 + index * 0.035 }}
            >
              {word}&nbsp;
            </motion.span>
          ))}
        </span>
      </h1>

      {step.hint ? <p className="mt-4 max-w-xl text-lead text-muted-foreground">{step.hint}</p> : null}
      {step.note ? <Note className="mt-3 -rotate-2">{step.note}</Note> : null}

      <motion.div
        className="mt-8 space-y-5"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 24, delay: 0.18 }}
      >
        {step.fields.map((field, index) => (
          <FieldInput
            key={field.path}
            field={field}
            value={readAnswer(answers, field.path)}
            inputRef={index === 0 ? firstFieldRef : undefined}
            errorId={error ? errorId : undefined}
            onChange={(value) => onChange(field.path, value)}
            onKeyDown={(event) => handleKeyDown(event, field)}
          />
        ))}
      </motion.div>

      <div className="mt-4 min-h-6 text-sm">
        {error ? (
          <p id={errorId} role="alert" className="text-destructive">
            {error}
          </p>
        ) : nudge ? (
          <motion.p
            role="status"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-brand-text"
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
            {nudge}
          </motion.p>
        ) : (
          <p className="hidden items-center gap-1.5 text-muted-foreground sm:flex">
            Press <CornerDownLeft aria-hidden="true" className="size-3.5" />
            <span className="sr-only">Enter</span> to continue
          </p>
        )}
      </div>
    </section>
  );
}

type FieldInputProps = {
  field: IntakeField;
  value: string;
  inputRef?: React.Ref<HTMLInputElement & HTMLTextAreaElement>;
  errorId?: string;
  onChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
};

const BIG_FIELD = 'h-14 rounded-2xl px-5 text-lg md:text-lg placeholder:text-muted-foreground/60';

function FieldInput({ field, value, inputRef, errorId, onChange, onKeyDown }: FieldInputProps) {
  const id = useId();
  const limit = getAnswerLimit(field.path);
  const left = limit - value.length;
  const isInvalid = Boolean(errorId) && field.isRequired === true && value.trim() === '';

  return (
    <div>
      <label
        htmlFor={id}
        className={cn(
          'mb-2 block text-sm font-medium text-muted-foreground',
          field.isLabelHidden && 'sr-only',
        )}
      >
        {field.label}
        {field.isRequired ? null : <span className="font-normal"> (optional)</span>}
      </label>

      {field.kind === 'textarea' ? (
        <textarea
          id={id}
          ref={inputRef}
          value={value}
          rows={3}
          maxLength={limit}
          placeholder={field.placeholder}
          aria-invalid={isInvalid || undefined}
          aria-describedby={errorId}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          className="w-full resize-none rounded-2xl border border-input bg-card px-5 py-4 text-lg leading-relaxed transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive"
        />
      ) : (
        <Input
          id={id}
          ref={inputRef}
          type={field.kind === 'email' ? 'email' : 'text'}
          inputMode={field.kind === 'url' ? 'url' : field.kind === 'email' ? 'email' : undefined}
          autoComplete={field.autoComplete ?? 'off'}
          autoCapitalize={field.kind === 'url' || field.kind === 'email' ? 'none' : undefined}
          spellCheck={field.kind === 'url' || field.kind === 'email' ? false : undefined}
          value={value}
          maxLength={limit}
          placeholder={field.placeholder}
          aria-invalid={isInvalid || undefined}
          aria-describedby={errorId}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          className={BIG_FIELD}
        />
      )}

      {left <= limit / 10 ? (
        <p role="status" className="mt-2 text-sm text-muted-foreground tabular-nums">
          {left === 0 ? `That is the most it holds: ${limit} characters.` : `${left} characters left`}
        </p>
      ) : null}

      {field.suggestions && field.suggestions.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Suggestions for ${field.label}`}>
          {field.suggestions.map((suggestion, index) => (
            <motion.li
              key={suggestion}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.3 + index * 0.04 }}
            >
              <button
                type="button"
                onClick={() => onChange(suggestion)}
                aria-pressed={value === suggestion}
                className={cn(
                  'rounded-full border px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  value === suggestion
                    ? 'border-transparent bg-foreground text-background'
                    : 'border-border bg-card hover:bg-accent',
                )}
              >
                {suggestion}
              </button>
            </motion.li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
