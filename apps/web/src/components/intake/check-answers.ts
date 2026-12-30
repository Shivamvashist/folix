import { type IntakeAnswers, normalizeWebAddress, splitLines } from '@folix/schema';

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

/** The same for the addresses a CV can hold any number of: other links, and those of projects. */
export function findLinkProblem(answers: IntakeAnswers): string | null {
  const isBroken = (url: string) => url.trim() !== '' && normalizeWebAddress(url) === '';
  const other = splitLines(answers.links.more).find(isBroken);
  if (other) return `“${other}” is not a full web address yet. Fix it, or take the line out.`;
  const at = answers.projects.findIndex((project) => isBroken(project.url));
  if (at === -1) return null;
  const name = answers.projects[at]?.title.trim() || `project ${at + 1}`;
  return `The link of ${name} is not a full web address yet. Fix it, or leave it empty.`;
}
