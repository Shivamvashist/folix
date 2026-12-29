import { z } from 'zod';

import {
  type AiText,
  CONTENT_VERSION,
  DEFAULT_STACK_LABEL,
  type Link,
  LIST_LIMITS,
  type PortfolioContent,
  SECTION_IDS,
  type SectionId,
  TEXT_LIMITS,
} from './content';
import { clip, splitItems, textSchema, tidy } from './text';
import { normalizeWebAddress } from './url';

/**
 * What a person tells Folix during intake, in their own words. Every intake path (quick form,
 * CV upload, later the interview) produces these answers, and one function turns them into a
 * portfolio. Nothing here is invented: a value is either something the person gave, or empty.
 */

const short = textSchema(TEXT_LIMITS.short);
const line = textSchema(TEXT_LIMITS.line);
const paragraph = textSchema(TEXT_LIMITS.paragraph);

const intakeProjectSchema = z.strictObject({
  title: short,
  /** What the person did, one point per line. */
  work: textSchema(TEXT_LIMITS.paragraph * 2),
  /** What changed because of it. Becomes the last pointer. */
  outcome: line,
  /** Comma separated, as typed. */
  stack: textSchema(TEXT_LIMITS.line),
});

const intakeExperienceSchema = z.strictObject({
  company: short,
  role: short,
  period: short,
  highlights: z.array(line).max(8),
});

const intakeEducationSchema = z.strictObject({
  school: short,
  qualification: short,
  period: short,
});

export const intakeAnswersSchema = z.strictObject({
  name: textSchema(TEXT_LIMITS.name),
  role: short,
  location: short,
  headline: line,
  bio: paragraph,
  projects: z.array(intakeProjectSchema).max(6),
  experience: z.array(intakeExperienceSchema).max(8),
  education: z.array(intakeEducationSchema).max(4),
  /** Comma separated, as typed. */
  skills: textSchema(TEXT_LIMITS.paragraph),
  links: z.strictObject({
    github: textSchema(TEXT_LIMITS.url),
    linkedin: textSchema(TEXT_LIMITS.url),
    website: textSchema(TEXT_LIMITS.url),
  }),
  email: short,
});

export type IntakeAnswers = z.infer<typeof intakeAnswersSchema>;
export type IntakeProject = z.infer<typeof intakeProjectSchema>;
export type IntakeExperience = z.infer<typeof intakeExperienceSchema>;

/** The most characters an answer may hold, by its path, such as `projects.0.work`. */
export function getAnswerLimit(path: string): number {
  if (path.startsWith('links.')) return TEXT_LIMITS.url;
  switch (path.split('.').at(-1)) {
    case 'name':
      return TEXT_LIMITS.name;
    case 'headline':
    case 'outcome':
    case 'stack':
      return TEXT_LIMITS.line;
    case 'bio':
    case 'skills':
      return TEXT_LIMITS.paragraph;
    case 'work':
      return TEXT_LIMITS.paragraph * 2;
    default:
      return TEXT_LIMITS.short;
  }
}

/** The answers a portfolio cannot be built without. Everything else can be skipped. */
export const REQUIRED_INTAKE_FIELDS = ['name', 'role', 'headline'] as const;
export type RequiredIntakeField = (typeof REQUIRED_INTAKE_FIELDS)[number];

export function createEmptyAnswers(email = ''): IntakeAnswers {
  return {
    name: '',
    role: '',
    location: '',
    headline: '',
    bio: '',
    projects: [],
    experience: [],
    education: [],
    skills: '',
    links: { github: '', linkedin: '', website: '' },
    email,
  };
}

export function createEmptyProject(): IntakeProject {
  return { title: '', work: '', outcome: '', stack: '' };
}

export function createEmptyExperience(): IntakeExperience {
  return { company: '', role: '', period: '', highlights: [] };
}

export function createEmptyEducation(): IntakeAnswers['education'][number] {
  return { school: '', qualification: '', period: '' };
}

/** Required answers that are still empty, in the order they should be asked. */
export function getMissingRequiredFields(answers: IntakeAnswers): RequiredIntakeField[] {
  return REQUIRED_INTAKE_FIELDS.filter((field) => answers[field].trim() === '');
}

/** True when an outcome has no number in it. Specific outcomes make far stronger copy. */
export function isOutcomeVague(outcome: string): boolean {
  return outcome.trim() !== '' && !/\d/.test(outcome);
}

/** Text the person gave during intake: theirs, but not locked, so generation may polish it later. */
function given(text: string, maxLength: number): AiText {
  return { text: clip(tidy(text), maxLength), source: 'user', locked: false };
}

function toItems(text: string, maxItems: number): string[] {
  const items = splitItems(text).map((item) => clip(item, TEXT_LIMITS.listItem));
  return [...new Set(items)].slice(0, maxItems);
}

/** Lines of text become pointers: bullets stripped, empty lines dropped, capped at the list limit. */
function toPointers(lines: readonly string[]): AiText[] {
  return lines
    .map((item) => tidy(item).replace(/^[-*•]\s*/, ''))
    .filter((item) => item !== '')
    .slice(0, LIST_LIMITS.highlights)
    .map((item) => given(item, TEXT_LIMITS.line));
}

const LINK_LABELS = { github: 'GitHub', linkedin: 'LinkedIn', website: 'Website' } as const;

/**
 * Builds a portfolio from intake answers. Sections with nothing in them start hidden, so a
 * thin profile still produces a page with no empty headings.
 */
export function buildContentFromAnswers(answers: IntakeAnswers): PortfolioContent {
  const projects = answers.projects
    .filter((project) => tidy(project.title) !== '')
    .slice(0, 12)
    .map((project, index) => ({
      id: `project-${index + 1}`,
      title: given(project.title, TEXT_LIMITS.short),
      role: '',
      year: '',
      stackLabel: DEFAULT_STACK_LABEL,
      stack: toItems(project.stack, LIST_LIMITS.stack),
      highlights: toPointers([...project.work.split(/\r?\n/), project.outcome]),
      subsections: [],
      url: '',
    }));

  const experience = answers.experience
    .filter((job) => tidy(job.company) !== '' || tidy(job.role) !== '')
    .slice(0, 12)
    .map((job, index) => ({
      id: `experience-${index + 1}`,
      company: clip(tidy(job.company), TEXT_LIMITS.short),
      role: clip(tidy(job.role), TEXT_LIMITS.short),
      period: clip(tidy(job.period), TEXT_LIMITS.short),
      stackLabel: DEFAULT_STACK_LABEL,
      stack: [],
      highlights: toPointers(job.highlights),
    }));

  const education = answers.education
    .filter((item) => tidy(item.school) !== '' || tidy(item.qualification) !== '')
    .slice(0, 6)
    .map((item, index) => ({
      id: `education-${index + 1}`,
      school: clip(tidy(item.school), TEXT_LIMITS.short),
      qualification: clip(tidy(item.qualification), TEXT_LIMITS.short),
      period: clip(tidy(item.period), TEXT_LIMITS.short),
    }));

  const skillItems = toItems(answers.skills, LIST_LIMITS.skillItems);
  const skills = skillItems.length > 0 ? [{ id: 'skills-1', group: 'Core skills', items: skillItems }] : [];

  const links: Link[] = (Object.keys(LINK_LABELS) as (keyof typeof LINK_LABELS)[]).flatMap((key) => {
    const url = normalizeWebAddress(answers.links[key]);
    return url ? [{ id: `link-${key}`, label: LINK_LABELS[key], url }] : [];
  });

  const email = clip(tidy(answers.email), TEXT_LIMITS.short);
  const bio = given(answers.bio, TEXT_LIMITS.paragraph);

  const hasContent: Record<SectionId, boolean> = {
    about: bio.text !== '',
    projects: projects.length > 0,
    experience: experience.length > 0,
    skills: skills.length > 0,
    education: education.length > 0,
    contact: true,
  };

  return {
    version: CONTENT_VERSION,
    basics: {
      name: clip(tidy(answers.name), TEXT_LIMITS.name),
      role: clip(tidy(answers.role), TEXT_LIMITS.short),
      headline: given(answers.headline, TEXT_LIMITS.line),
      bio,
      location: clip(tidy(answers.location), TEXT_LIMITS.short),
      email,
      availability: 'Open to new work',
      links,
    },
    projects,
    experience,
    skills,
    education,
    contact: {
      // Off until the owner turns it on: the page has a message box, which gives no address away.
      showEmail: false,
      invitation: 'Want to work together? I would like to hear from you.',
    },
    sections: SECTION_IDS.map((id) => ({ id, isVisible: hasContent[id] })),
  };
}
