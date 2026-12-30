import type { IntakeAnswers } from '@folix/schema';

export type IntakeField = {
  /** Where the answer is stored, such as `projects.0.title`. */
  path: string;
  label: string;
  placeholder?: string;
  kind?: 'text' | 'textarea' | 'email' | 'url';
  autoComplete?: string;
  /** One-tap answers shown under the field. */
  suggestions?: readonly string[];
  /** Hidden label: the question already says what to type. */
  isLabelHidden?: boolean;
  isRequired?: boolean;
};

export type IntakeStep = {
  id: string;
  /** The part of the form it belongs to, as named in the progress. */
  chapter: 'You' | 'Best work' | 'Background';
  /** Small mono label above the question. */
  eyebrow: string;
  /** The question, written to the person. Gets their answers so far to sound natural. */
  question: (answers: IntakeAnswers) => string;
  /** A line of help under the question. */
  hint?: string;
  fields: readonly IntakeField[];
  /** Whether the question makes sense after the answers so far. Without it, always. */
  isAsked?: (answers: IntakeAnswers) => boolean;
  /** Optional steps show a Skip button. */
  isOptional?: boolean;
  /** A gentle, non-blocking nudge shown when an answer could be stronger. */
  nudge?: (answers: IntakeAnswers) => string | null;
  /** A handwritten note in the margin. */
  note?: string;
};
