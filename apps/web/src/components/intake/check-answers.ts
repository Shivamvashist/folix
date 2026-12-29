import { type IntakeAnswers, normalizeWebAddress } from '@folix/schema';

import { readAnswer } from '@/components/intake/answers-path';
import type { IntakeField } from '@/components/intake/intake-types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The first answer that cannot be used as typed, in words for the person. Null when all can. */
export function findAnswerProblem(answers: IntakeAnswers, fields: readonly IntakeField[]): string | null {
  for (const field of fields) {
    const value = readAnswer(answers, field.path).trim();
    if (value === '') {
      if (field.isRequired) return `${field.label} is needed to build your page.`;
    } else if (field.kind === 'url' && normalizeWebAddress(value) === '') {
      return `${field.label} is not a full web address yet. Fix it, or leave it empty.`;
    } else if (field.kind === 'email' && !EMAIL_PATTERN.test(value)) {
      return `${field.label} is not a full email address yet. Fix it, or leave it empty.`;
    }
  }
  return null;
}
