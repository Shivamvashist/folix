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
import { clip, clipWords, splitItems, splitLong, textSchema, tidy } from './text';
import { normalizeWebAddress } from './url';

/**
 * What a person tells Folix during intake, in their own words. Every intake path (quick form,
 * CV upload, later the interview) produces these answers, and one function turns them into a
 * portfolio. Nothing here is invented: a value is either something the person gave, or empty.
 */

const short = textSchema(TEXT_LIMITS.short);
const line = textSchema(TEXT_LIMITS.line);
const point = textSchema(TEXT_LIMITS.point);
const paragraph = textSchema(TEXT_LIMITS.paragraph);

/** Room for every point a project may have, and for every skill, as typed. */
const WORK_LENGTH = TEXT_LIMITS.point * LIST_LIMITS.highlights;
const SKILLS_LENGTH = 3000;
const STACK_LENGTH = 600;
const MORE_LINKS_LENGTH = 1200;
const YEAR_LENGTH = 20;

const intakeProjectSchema = z.strictObject({
  title: short,
  /** What the person did, one point per line. */
  work: textSchema(WORK_LENGTH),
  /** What changed because of it. Becomes the last pointer. */
  outcome: line,
  /** Comma separated, as typed. */
  stack: textSchema(STACK_LENGTH),
  // Later additions have a default, so answers saved in a browser before them still open.
  year: textSchema(YEAR_LENGTH).default(''),
  url: textSchema(TEXT_LIMITS.url).default(''),
});

const intakeExperienceSchema = z.strictObject({
  company: short,
  role: short,
  period: short,
  highlights: z.array(point).max(LIST_LIMITS.highlights),
  /** Comma separated, as typed. */
  stack: textSchema(STACK_LENGTH).default(''),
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
  projects: z.array(intakeProjectSchema).max(LIST_LIMITS.projects),
  experience: z.array(intakeExperienceSchema).max(LIST_LIMITS.experience),
  education: z.array(intakeEducationSchema).max(LIST_LIMITS.education),
  /** Comma separated, as typed. A line may start with the name of its group: "Tools: Figma, Git". */
  skills: textSchema(SKILLS_LENGTH),
  links: z.strictObject({
    github: textSchema(TEXT_LIMITS.url),
    linkedin: textSchema(TEXT_LIMITS.url),
    website: textSchema(TEXT_LIMITS.url),
    /** Any others, one address per line. */
    more: textSchema(MORE_LINKS_LENGTH).default(''),
  }),
  email: short,
});

export type IntakeAnswers = z.infer<typeof intakeAnswersSchema>;
export type IntakeProject = z.infer<typeof intakeProjectSchema>;
export type IntakeExperience = z.infer<typeof intakeExperienceSchema>;

/** The most characters an answer may hold, by its path, such as `projects.0.work`. */
export function getAnswerLimit(path: string): number {
  if (path === 'links.more') return MORE_LINKS_LENGTH;
  if (path.startsWith('links.')) return TEXT_LIMITS.url;
  switch (path.split('.').at(-1)) {
    case 'name':
      return TEXT_LIMITS.name;
    case 'headline':
    case 'outcome':
      return TEXT_LIMITS.line;
    case 'stack':
      return STACK_LENGTH;
    case 'bio':
      return TEXT_LIMITS.paragraph;
    case 'skills':
      return SKILLS_LENGTH;
    case 'work':
      return WORK_LENGTH;
    case 'year':
      return YEAR_LENGTH;
    case 'url':
      return TEXT_LIMITS.url;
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
    links: { github: '', linkedin: '', website: '', more: '' },
    email,
  };
}

export function createEmptyProject(): IntakeProject {
  return { title: '', work: '', outcome: '', stack: '', year: '', url: '' };
}

export function createEmptyExperience(): IntakeExperience {
  return { company: '', role: '', period: '', highlights: [], stack: '' };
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
  return { text: clipWords(tidy(text), maxLength), source: 'user', locked: false };
}

function toItems(text: string, maxItems: number): string[] {
  const items = splitItems(text).map((item) => clipWords(item, TEXT_LIMITS.listItem));
  return [...new Set(items)].slice(0, maxItems);
}

export function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map(tidy)
    .filter((item) => item !== '');
}

/** A name for skills that were given without one. */
const PLAIN_SKILLS = 'Core skills';

/** Skills as groups. A line that starts with a short name and a colon is a group of its own. */
export function parseSkills(text: string): { group: string; items: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const line of splitLines(text)) {
    const labelled = /^([^:,]{1,60}):(?:\s+(.*))?$/.exec(line);
    const group = labelled ? tidy(labelled[1] ?? '') : PLAIN_SKILLS;
    const items = splitItems(labelled ? (labelled[2] ?? '') : line);
    groups.set(group, [...(groups.get(group) ?? []), ...items]);
  }
  return [...groups]
    .map(([group, items]) => ({ group, items: toItems(items.join('\n'), LIST_LIMITS.skillItems) }))
    .filter(({ items }) => items.length > 0)
    .slice(0, LIST_LIMITS.skillGroups);
}

/**
 * Lines of text become pointers: bullets stripped, empty lines dropped, capped at the list limit.
 * One that is too long becomes two, so its end is not lost.
 */
function toPointers(lines: readonly string[]): AiText[] {
  return lines
    .map((item) => tidy(item).replace(/^[-*•]\s*/, ''))
    .flatMap((item) => splitLong(item, TEXT_LIMITS.point))
    .slice(0, LIST_LIMITS.highlights)
    .map((item) => given(item, TEXT_LIMITS.point));
}

const LINK_LABELS = { github: 'GitHub', linkedin: 'LinkedIn', website: 'Website' } as const;

/** Places people often link to, by the end of their address. */
const KNOWN_PLACES: Record<string, string> = {
  'behance.net': 'Behance',
  'dev.to': 'DEV',
  'dribbble.com': 'Dribbble',
  'gitlab.com': 'GitLab',
  'hackerrank.com': 'HackerRank',
  'hashnode.dev': 'Hashnode',
  'instagram.com': 'Instagram',
  'kaggle.com': 'Kaggle',
  'leetcode.com': 'LeetCode',
  'medium.com': 'Medium',
  'stackoverflow.com': 'Stack Overflow',
  'twitter.com': 'X',
  'x.com': 'X',
  'youtube.com': 'YouTube',
};

/** What to call a link: the name of the place, or its address without the rest. */
function labelLink(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, '');
  const place = Object.keys(KNOWN_PLACES).find((known) => host === known || host.endsWith(`.${known}`));
  return place ? (KNOWN_PLACES[place] ?? host) : clip(host, TEXT_LIMITS.short);
}

/**
 * Builds a portfolio from intake answers. Sections with nothing in them start hidden, so a
 * thin profile still produces a page with no empty headings.
 */
export function buildContentFromAnswers(answers: IntakeAnswers): PortfolioContent {
  const projects = answers.projects
    .filter((project) => tidy(project.title) !== '')
    .slice(0, LIST_LIMITS.projects)
    .map((project, index) => ({
      id: `project-${index + 1}`,
      title: given(project.title, TEXT_LIMITS.short),
      role: '',
      year: clip(tidy(project.year), YEAR_LENGTH),
      stackLabel: DEFAULT_STACK_LABEL,
      stack: toItems(project.stack, LIST_LIMITS.stack),
      highlights: toPointers([...project.work.split(/\r?\n/), project.outcome]),
      subsections: [],
      url: normalizeWebAddress(project.url),
    }));

  const experience = answers.experience
    .filter((job) => tidy(job.company) !== '' || tidy(job.role) !== '')
    .slice(0, LIST_LIMITS.experience)
    .map((job, index) => ({
      id: `experience-${index + 1}`,
      company: clip(tidy(job.company), TEXT_LIMITS.short),
      role: clip(tidy(job.role), TEXT_LIMITS.short),
      period: clip(tidy(job.period), TEXT_LIMITS.short),
      stackLabel: DEFAULT_STACK_LABEL,
      stack: toItems(job.stack, LIST_LIMITS.stack),
      highlights: toPointers(job.highlights),
    }));

  const education = answers.education
    .filter((item) => tidy(item.school) !== '' || tidy(item.qualification) !== '')
    .slice(0, LIST_LIMITS.education)
    .map((item, index) => ({
      id: `education-${index + 1}`,
      school: clip(tidy(item.school), TEXT_LIMITS.short),
      qualification: clip(tidy(item.qualification), TEXT_LIMITS.short),
      period: clip(tidy(item.period), TEXT_LIMITS.short),
    }));

  const skills = parseSkills(answers.skills).map((group, index) => ({ id: `skills-${index + 1}`, ...group }));

  const known: Link[] = (Object.keys(LINK_LABELS) as (keyof typeof LINK_LABELS)[]).flatMap((key) => {
    const url = normalizeWebAddress(answers.links[key]);
    return url ? [{ id: `link-${key}`, label: LINK_LABELS[key], url }] : [];
  });

  const more = splitLines(answers.links.more).flatMap((line, index) => {
    const url = normalizeWebAddress(line);
    const isRepeat = known.some((link) => link.url === url);
    return url && !isRepeat ? [{ id: `link-more-${index + 1}`, label: labelLink(url), url }] : [];
  });
  const links = [...known, ...more].slice(0, LIST_LIMITS.links);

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
