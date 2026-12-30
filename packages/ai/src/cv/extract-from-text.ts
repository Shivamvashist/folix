import {
  clip,
  clipWords,
  createEmptyAnswers,
  createEmptyProject,
  type IntakeAnswers,
  LIST_LIMITS,
  TEXT_LIMITS,
  tidy,
} from '@folix/schema';

import { findExperience } from './find-experience';
import { type CvExtraction, toExtraction } from './found-fields';
import {
  BULLET,
  READS_AS_SENTENCE,
  ROLE_WORDS,
  stripBullet,
  toNameCase,
  YEAR_RANGE_PATTERN,
} from './line-patterns';

/**
 * Pulls intake answers out of CV text with plain rules. It only ever copies text that is in
 * the CV: when a rule is not sure, it leaves the answer empty and the person is asked instead.
 * Phone numbers and street addresses are never read.
 *
 * This is what reads a CV when no model is set up, or when the model cannot be reached.
 */

/** What the rules read. The last two only a PDF can tell. */
type CvText = { text: string; links?: readonly string[]; largestText?: string };

type SectionKind = 'contact' | 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'other';

const SECTION_HEADINGS: [SectionKind, RegExp][] = [
  ['contact', /^(contact( details| info| information| me)?|links|personal (details|info|information))$/i],
  ['summary', /^(professional\s+|career\s+|executive\s+)?(summary|profile|about( me)?|objective|overview)$/i],
  [
    'experience',
    /^(work\s+|professional\s+|relevant\s+)?(experience|employment( history)?|work history|career)$/i,
  ],
  ['education', /^(education|academic background|qualifications)$/i],
  [
    'skills',
    /^(technical\s+|core\s+|key\s+|professional\s+)?(skills( and tools| & tools)?|technologies|tech stack|tools|competencies)$/i,
  ],
  ['projects', /^(selected\s+|personal\s+|key\s+|academic\s+|side\s+)?projects$/i],
  [
    'other',
    /^(certifications?|certificates|awards( and honou?rs)?|languages|interests|hobbies|references|publications|volunteering|achievements|courses|activities|extracurricular activities)$/i,
  ],
];

/** The lengths are the longest an address may have. They also keep a hostile file from stalling this. */
const EMAIL_PATTERN = /[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]{1,190}\.[A-Z]{2,24}/i;
const URL_PATTERN =
  /(?<![@\w.-])(?:https?:\/\/)?(?:www\.)?[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63}){1,6}(?:\/[^\s,;)|]*)?/gi;
const PHONE_PATTERN = /\+?\d[\d\s().-]{7,}\d/;
const QUALIFICATION_WORDS =
  /\b(b\.?\s?sc|m\.?\s?sc|b\.?\s?a\b|m\.?\s?a\b|b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|m\.?\s?e\b|bca|mca|mba|phd|bachelor|master|diploma|degree|certificate|a-levels|high school)/i;
const SCHOOL_WORDS = /\b(university|college|institute|school|academy|polytechnic|iit|nit)\b/i;

/** A longer line is not one a person laid out. Some patterns below are slow on very long text. */
const MAX_LINE_LENGTH = 1000;

/** A heading is a short line that matches a known section name, with or without a colon. */
function getSectionKind(line: string): SectionKind | null {
  const candidate = tidy(line)
    .replace(/[:•\-–\u2014]+$/, '')
    .trim();
  if (candidate.length === 0 || candidate.length > 40) return null;
  for (const [kind, pattern] of SECTION_HEADINGS) {
    if (pattern.test(candidate)) return kind;
  }
  return null;
}

function splitIntoSections(lines: string[]): { header: string[]; sections: Map<SectionKind, string[]> } {
  const header: string[] = [];
  const sections = new Map<SectionKind, string[]>();
  let current: SectionKind | null = null;
  for (const line of lines) {
    const kind = getSectionKind(line);
    if (kind) {
      current = kind;
      if (!sections.has(kind)) sections.set(kind, []);
      continue;
    }
    if (current) sections.get(current)?.push(line);
    else header.push(line);
  }
  return { header, sections };
}

function isContactLine(line: string): boolean {
  return (
    EMAIL_PATTERN.test(line) ||
    PHONE_PATTERN.test(line) ||
    /https?:\/\/|www\.|\.com\b|linkedin|github/i.test(line)
  );
}

const NOT_A_NAME = /^(curriculum vitae|resume|r\u00e9sum\u00e9|cv)$/i;

function isName(text: string, minWords: number): boolean {
  const words = tidy(text).split(' ');
  return (
    words.length >= minWords &&
    words.length <= 4 &&
    words.every((word) => /^\p{Lu}[\p{L}'\u2019.-]*$/u.test(word)) &&
    !isContactLine(text) &&
    !NOT_A_NAME.test(tidy(text)) &&
    !ROLE_WORDS.test(text) &&
    getSectionKind(text) === null
  );
}

/**
 * A name is up to 4 capitalised words of letters only, near the top. One word alone is trusted only
 * when it is the first thing on the page, or the largest.
 */
function findName(header: string[], largestText: string): string {
  const name = isName(largestText, 1)
    ? largestText
    : (header.slice(0, 8).find((line) => isName(line, 2)) ??
      header.slice(0, 1).find((line) => isName(line, 1)));
  return toNameCase(tidy(name ?? ''));
}

function findRole(headerLines: string[], name: string): string {
  for (const line of headerLines.slice(0, 12)) {
    const text = tidy(line);
    if (text.toLowerCase() === name.toLowerCase() || isContactLine(text)) continue;
    if (ROLE_WORDS.test(text) && text.split(' ').length <= 8 && text.length <= 80) {
      return text.replace(/[|•·].*$/, '').trim();
    }
  }
  return '';
}

/** "Delhi, India" on its own among the contact details. A street has a number, so it never counts. */
function findLocation(parts: string[], name: string): string {
  const place = parts.find(
    (part) =>
      /^\p{Lu}[\p{L} .'-]+,\s*\p{Lu}[\p{L} .'-]+$/u.test(part) &&
      part.length <= 60 &&
      part !== name &&
      !ROLE_WORDS.test(part) &&
      !READS_AS_SENTENCE.test(part),
  );
  return place ?? '';
}

/**
 * Links by what they point to. A plain `name.com` counts as the person's website only at the top
 * of the CV: further down it is as likely a client, or a tool such as Socket.io.
 */
function findLinks(text: string, header: string): IntakeAnswers['links'] {
  const links = { github: '', linkedin: '', website: '', more: '' };
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(/[.)]+$/, '');
    if (/github\.com\/[\w-]+/i.test(url) && !links.github) links.github = url;
    else if (/linkedin\.com\/in\/[\w-]+/i.test(url) && !links.linkedin) links.linkedin = url;
    else if (
      !links.website &&
      (/^(https?:|www\.)|\//i.test(url) || header.includes(url)) &&
      /\.(dev|io|me|com|net|org|app|co|in|xyz|site|page)(\/|$)/i.test(url) &&
      !/linkedin|github|gmail|google|outlook|yahoo/i.test(url)
    ) {
      links.website = url;
    }
  }
  return links;
}

/** The skills, with a line for each group that has a name. The others share the first line. */
function splitSkillItems(lines: string[]): string {
  const groups = new Map<string, Set<string>>([['', new Set()]]);
  for (const line of lines) {
    const [, name = '', rest = line] = /^([^:,|]{1,40}):\s*(.*)$/.exec(stripBullet(line)) ?? [];
    const group = groups.get(name) ?? new Set<string>();
    groups.set(name, group);
    for (const part of rest.split(/[•|;·]|\s{2,}|,(?![^()]*\))/)) {
      const item = tidy(part).replace(/^[-*]\s*|[.]$/g, '');
      if (item.length > 0 && item.length <= TEXT_LIMITS.listItem && item.split(' ').length <= 5)
        group.add(item);
    }
  }
  return [...groups]
    .filter(([, items]) => items.size > 0)
    .slice(0, LIST_LIMITS.skillGroups)
    .map(([name, items]) => {
      const list = [...items].slice(0, LIST_LIMITS.skillItems).join(', ');
      return name === '' ? list : `${name}: ${list}`;
    })
    .join('\n');
}

/** Schools and what was learned there, in either order, on one line or on two. */
function findEducation(lines: string[]): IntakeAnswers['education'] {
  const entries: IntakeAnswers['education'] = [];
  for (const rawLine of lines) {
    const line = stripBullet(rawLine);
    const range = YEAR_RANGE_PATTERN.exec(line) ?? /\b(19|20)\d{2}\b/.exec(line);
    const period = range ? tidy(range[0]) : '';
    const text = tidy(line.replace(range?.[0] ?? '', '').replace(/^[|,()\s]+|[|,()\s–\u2014-]+$/g, ''));
    const parts = text.split(/\s*[|]\s*|,\s+/);
    const school = parts.find((part) => SCHOOL_WORDS.test(part)) ?? '';
    const isDegree = QUALIFICATION_WORDS.test(text);
    // A line with both is cut in two. One with only a degree keeps its commas: "B.Sc., Physics".
    const qualification = !isDegree
      ? ''
      : school === ''
        ? text
        : parts.filter((part) => part !== school).join(', ');
    if (school === '' && qualification === '' && period === '') continue;

    const last = entries.at(-1);
    const fits =
      last && !(school && last.school) && !(qualification && last.qualification) && !(period && last.period);
    const entry = fits ? last : { school: '', qualification: '', period: '' };
    entry.school ||= clip(isDegree ? school : school && text, TEXT_LIMITS.short);
    entry.qualification ||= clip(qualification, TEXT_LIMITS.short);
    entry.period ||= period;
    if (fits) continue;
    if (entries.length >= LIST_LIMITS.education) break;
    entries.push(entry);
  }
  return entries.filter((entry) => entry.school !== '' || entry.qualification !== '');
}

/** At most this many lines of description are kept per project: each becomes a pointer. */
const MAX_PROJECT_POINTS = LIST_LIMITS.highlights;

/**
 * A project starts at a short line that is neither a bullet nor a sentence. Tools after its name are its
 * stack. The lines under it are its points: the first always is, because PDFs often lose bullets.
 */
function findProjects(lines: string[]): IntakeAnswers['projects'] {
  const projects: IntakeAnswers['projects'] = [];
  for (const rawLine of lines) {
    const line = tidy(rawLine);
    const current = projects.at(-1);
    const isTitle =
      !BULLET.test(line) &&
      !READS_AS_SENTENCE.test(line) &&
      line.split(' ').length <= 12 &&
      line.length <= 110 &&
      (!current || current.work !== '') &&
      projects.length < LIST_LIMITS.projects;
    if (isTitle) {
      const range = YEAR_RANGE_PATTERN.exec(line) ?? /\b(19|20)\d{2}\b/.exec(line);
      const [title = '', stack = ''] = tidy(line.replace(range?.[0] ?? '', '')).split(/\s*[|–\u2014]\s*/);
      const project = createEmptyProject();
      project.title = clip(title, TEXT_LIMITS.short);
      project.stack = stack.includes(',') ? stack : '';
      project.year = clip(tidy(range?.[0] ?? ''), 20);
      projects.push(project);
    } else if (current) {
      const points = current.work === '' ? [] : current.work.split('\n');
      const point = stripBullet(line);
      const last = points.at(-1);
      if (last && !BULLET.test(line) && /^\p{Ll}/u.test(line)) {
        points[points.length - 1] = clip(`${last} ${point}`, TEXT_LIMITS.point);
      } else if (points.length < MAX_PROJECT_POINTS) points.push(clip(point, TEXT_LIMITS.point));
      current.work = points.join('\n');
    }
  }
  return projects.filter((project) => project.title !== '');
}

/** The first sentence of a summary is a headline when it is short enough to read as one. */
function splitSummary(lines: string[]): { headline: string; bio: string } {
  const bio = clipWords(tidy(lines.join(' ')), TEXT_LIMITS.paragraph);
  const firstSentence = /^(.{20,200}?[.!])(\s|$)/.exec(bio)?.[1] ?? '';
  return { headline: firstSentence, bio };
}

export function extractFromCvText(
  { text, links = [], largestText = '' }: CvText,
  accountEmail = '',
): CvExtraction {
  const lines = text
    .split(/\r?\n/)
    .map((line) => clip(line, MAX_LINE_LENGTH).trim())
    .filter((line) => line.length > 0);
  const whole = lines.join('\n');
  const { header, sections } = splitIntoSections(lines);
  // With a column down the side, the name is not at the top of the text. What follows it is the header.
  const nameAt = largestText === '' ? -1 : lines.indexOf(largestText);
  const afterName = nameAt > 0 ? lines.slice(nameAt, nameAt + 4) : [];
  // The name, the title and the contact details often share a line, with a sign between them.
  const headerParts = [...afterName, ...header]
    .flatMap((line) => line.split(/\s*[|•·]\s*|\s{3,}/))
    .flatMap((part) => (EMAIL_PATTERN.test(part) ? part.split(/,\s*/) : part))
    .filter(Boolean);
  const cvEmail = EMAIL_PATTERN.exec(whole)?.[0] ?? '';

  const answers = createEmptyAnswers(cvEmail || accountEmail);
  answers.name = findName(headerParts, largestText);
  answers.role = findRole(headerParts, answers.name);
  Object.assign(answers, splitSummary(sections.get('summary') ?? []));
  // Only profiles are taken from behind words: another address may be a client or a project.
  const profiles = links.filter((link) => /github\.com|linkedin\.com\/in/i.test(link));
  answers.links = findLinks([whole, ...profiles].join('\n'), header.join('\n'));
  answers.skills = splitSkillItems(sections.get('skills') ?? []);
  answers.experience = findExperience(sections.get('experience') ?? []);
  // The latest job says what someone does when the top of the page does not.
  answers.role ||= answers.experience[0]?.role ?? '';
  answers.location = findLocation([...headerParts, ...(sections.get('contact') ?? [])], answers.name);
  answers.education = findEducation(sections.get('education') ?? []);
  answers.projects = findProjects(sections.get('projects') ?? []);

  return toExtraction(answers, cvEmail !== '');
}
