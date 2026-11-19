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

/**
 * What a person tells Folix during intake, in their own words. Every intake path (quick form,
 * CV upload, later the interview) produces these answers, and one function turns them into a
 * portfolio. Nothing here is invented: a value is either something the person gave, or empty.
 */

const short = z.string().max(TEXT_LIMITS.short);
const line = z.string().max(TEXT_LIMITS.line);
const paragraph = z.string().max(TEXT_LIMITS.paragraph);

export const intakeProjectSchema = z.strictObject({
  title: short,
  /** What the person did, one point per line. */
  work: z.string().max(TEXT_LIMITS.paragraph * 2),
  /** What changed because of it. Becomes the last pointer. */
  outcome: line,
  /** Comma separated, as typed. */
  stack: z.string().max(TEXT_LIMITS.line),
});

export const intakeExperienceSchema = z.strictObject({
  company: short,
  role: short,
  period: short,
  highlights: z.array(line).max(8),
});

export const intakeEducationSchema = z.strictObject({
  school: short,
  qualification: short,
  period: short,
});

export const intakeAnswersSchema = z.strictObject({
  name: z.string().max(TEXT_LIMITS.name),
  role: short,
  location: short,
  headline: line,
  bio: paragraph,
  projects: z.array(intakeProjectSchema).max(6),
  experience: z.array(intakeExperienceSchema).max(8),
  education: z.array(intakeEducationSchema).max(4),
  /** Comma separated, as typed. */
  skills: z.string().max(TEXT_LIMITS.paragraph),
  links: z.strictObject({
    github: z.string().max(TEXT_LIMITS.url),
    linkedin: z.string().max(TEXT_LIMITS.url),
    website: z.string().max(TEXT_LIMITS.url),
  }),
  email: short,
});

export type IntakeAnswers = z.infer<typeof intakeAnswersSchema>;
export type IntakeProject = z.infer<typeof intakeProjectSchema>;
export type IntakeExperience = z.infer<typeof intakeExperienceSchema>;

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

/** Required answers that are still empty, in the order they should be asked. */
export function getMissingRequiredFields(answers: IntakeAnswers): RequiredIntakeField[] {
  return REQUIRED_INTAKE_FIELDS.filter((field) => answers[field].trim() === '');
}

/** True when an outcome has no number in it. Specific outcomes make far stronger copy. */
export function isOutcomeVague(outcome: string): boolean {
  return outcome.trim() !== '' && !/\d/.test(outcome);
}

/**
 * Turns a typed address into a safe link: adds https:// when the scheme is missing, and
 * returns an empty string for anything that is not a plain web address.
 */
export function normalizeWebAddress(raw: string): string {
  const value = raw.trim();
  if (value === '') return '';
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value.replace(/^\/+/, '')}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (!url.hostname.includes('.')) return '';
    return url.toString().slice(0, TEXT_LIMITS.url);
  } catch {
    return '';
  }
}

/** Text the person gave during intake: theirs, but not locked, so generation may polish it later. */
function given(text: string, maxLength: number): AiText {
  return { text: tidy(text).slice(0, maxLength), source: 'user', locked: false };
}

function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function splitList(text: string, maxItems: number): string[] {
  return text
    .split(/[,\n]/)
    .map((item) => tidy(item).slice(0, 40))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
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
      stack: splitList(project.stack, LIST_LIMITS.stack),
      highlights: toPointers([...project.work.split(/\r?\n/), project.outcome]),
      subsections: [],
      url: '',
    }));

  const experience = answers.experience
    .filter((job) => tidy(job.company) !== '' || tidy(job.role) !== '')
    .slice(0, 12)
    .map((job, index) => ({
      id: `experience-${index + 1}`,
      company: tidy(job.company).slice(0, TEXT_LIMITS.short),
      role: tidy(job.role).slice(0, TEXT_LIMITS.short),
      period: tidy(job.period).slice(0, TEXT_LIMITS.short),
      stackLabel: DEFAULT_STACK_LABEL,
      stack: [],
      highlights: toPointers(job.highlights),
    }));

  const education = answers.education
    .filter((item) => tidy(item.school) !== '' || tidy(item.qualification) !== '')
    .slice(0, 6)
    .map((item, index) => ({
      id: `education-${index + 1}`,
      school: tidy(item.school).slice(0, TEXT_LIMITS.short),
      qualification: tidy(item.qualification).slice(0, TEXT_LIMITS.short),
      period: tidy(item.period).slice(0, TEXT_LIMITS.short),
    }));

  const skillItems = splitList(answers.skills, 20);
  const skills = skillItems.length > 0 ? [{ id: 'skills-1', group: 'Core skills', items: skillItems }] : [];

  const links: Link[] = (Object.keys(LINK_LABELS) as (keyof typeof LINK_LABELS)[]).flatMap((key) => {
    const url = normalizeWebAddress(answers.links[key]);
    return url ? [{ id: `link-${key}`, label: LINK_LABELS[key], url }] : [];
  });

  const email = tidy(answers.email).slice(0, TEXT_LIMITS.short);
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
      name: tidy(answers.name).slice(0, TEXT_LIMITS.name),
      role: tidy(answers.role).slice(0, TEXT_LIMITS.short),
      headline: given(answers.headline, TEXT_LIMITS.line),
      bio,
      location: tidy(answers.location).slice(0, TEXT_LIMITS.short),
      email,
      availability: 'Open to new work',
      links,
    },
    projects,
    experience,
    skills,
    education,
    contact: {
      showEmail: email !== '',
      invitation: 'Want to work together? I would like to hear from you.',
    },
    sections: SECTION_IDS.map((id) => ({ id, isVisible: hasContent[id] })),
  };
}
