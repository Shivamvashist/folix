import type { IntakeAnswers } from '@folix/schema';

export type ExtractedField =
  | 'name'
  | 'role'
  | 'headline'
  | 'bio'
  | 'email'
  | 'links'
  | 'skills'
  | 'experience'
  | 'education'
  | 'projects';

export type CvExtraction = {
  answers: IntakeAnswers;
  /** What was found, in reading order, for the "found" animation and the review screen. */
  found: ExtractedField[];
};

/** What a CV gave. The email counts only when it is in the CV, and not the one of the account. */
export function toExtraction(answers: IntakeAnswers, hasEmail: boolean): CvExtraction {
  const has: Record<ExtractedField, boolean> = {
    name: answers.name !== '',
    role: answers.role !== '',
    headline: answers.headline !== '',
    bio: answers.bio !== '',
    email: hasEmail,
    links: Object.values(answers.links).some((link) => link !== ''),
    skills: answers.skills !== '',
    experience: answers.experience.length > 0,
    education: answers.education.length > 0,
    projects: answers.projects.length > 0,
  };
  return { answers, found: (Object.keys(has) as ExtractedField[]).filter((field) => has[field]) };
}
