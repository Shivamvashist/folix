import {
  clip,
  createEmptyAnswers,
  createEmptyExperience,
  createEmptyProject,
  type IntakeAnswers,
  LIST_LIMITS,
  TEXT_LIMITS,
  tidy,
} from '@folix/schema';

/**
 * Pulls intake answers out of CV text with plain rules. It only ever copies text that is in
 * the CV: when a rule is not sure, it leaves the answer empty and the person is asked instead.
 * Phone numbers and street addresses are never read.
 *
 * This is the stand-in until AI extraction (Milestone 6). It returns the same shape, so the
 * screens around it do not change when the model takes over.
 */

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

type SectionKind = 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'other';

const SECTION_HEADINGS: [SectionKind, RegExp][] = [
  ['summary', /^(professional\s+)?(summary|profile|about( me)?|objective|overview)$/i],
  ['experience', /^(work\s+|professional\s+)?(experience|employment( history)?|work history|career)$/i],
  ['education', /^(education|academic background|qualifications)$/i],
  ['skills', /^(technical\s+|core\s+|key\s+)?(skills|technologies|tech stack|tools|competencies)$/i],
  ['projects', /^(selected\s+|personal\s+|key\s+)?projects$/i],
  [
    'other',
    /^(certifications?|awards|languages|interests|hobbies|references|publications|volunteering|achievements)$/i,
  ],
];

/** The lengths are the longest an address may have. They also keep a hostile file from stalling this. */
const EMAIL_PATTERN = /[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]{1,190}\.[A-Z]{2,24}/i;
const URL_PATTERN =
  /(?<![@\w.-])(?:https?:\/\/)?(?:www\.)?[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63}){1,6}(?:\/[^\s,;)|]*)?/gi;
const PHONE_PATTERN = /\+?\d[\d\s().-]{7,}\d/;
const YEAR_RANGE_PATTERN =
  /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2}\s*(?:-|–|\u2014|to|until)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?((19|20)\d{2}|present|now|current|today)/i;
const ROLE_WORDS =
  /\b(engineer|developer|designer|manager|analyst|scientist|architect|consultant|lead|intern|student|researcher|writer|marketer|founder|director|specialist|administrator|devops|programmer)\b/i;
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

/** A name is 2 to 4 capitalised words of letters only, near the top. */
function findName(headerLines: string[]): string {
  for (const line of headerLines.slice(0, 5)) {
    const words = tidy(line).split(' ');
    const isName =
      words.length >= 2 &&
      words.length <= 4 &&
      words.every((word) => /^[\p{Lu}][\p{L}'.-]*$/u.test(word) || /^[\p{Lu}]+$/u.test(word)) &&
      !isContactLine(line) &&
      !ROLE_WORDS.test(line);
    if (isName) return tidy(line);
  }
  return '';
}

function findRole(headerLines: string[], name: string): string {
  for (const line of headerLines.slice(0, 8)) {
    const text = tidy(line);
    if (text === name || isContactLine(text)) continue;
    if (ROLE_WORDS.test(text) && text.split(' ').length <= 8 && text.length <= 80) {
      return text.replace(/[|•·].*$/, '').trim();
    }
  }
  return '';
}

/**
 * Links by what they point to. A plain `name.com` counts as the person's website only at the top
 * of the CV: further down it is as likely a client, or a tool such as Socket.io.
 */
function findLinks(text: string, header: string): IntakeAnswers['links'] {
  const links = { github: '', linkedin: '', website: '' };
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

function splitSkillItems(lines: string[]): string {
  const items = lines
    .flatMap((line) => line.replace(/^[^:]{1,30}:\s*/, '').split(/[,•|;·]|\s{2,}/))
    .map((item) => tidy(item).replace(/^[-*]\s*/, ''))
    .filter((item) => item.length > 1 && item.length <= TEXT_LIMITS.listItem && item.split(' ').length <= 4);
  return [...new Set(items)].slice(0, LIST_LIMITS.skillItems).join(', ');
}

const BULLET = /^[•\-*▪◦●]/;
/** Words in a row without a capital: a sentence, not a company and its city. PDFs often lose bullets. */
const READS_AS_SENTENCE = /(?:\s\p{Ll}+){2}/u;

function stripBullet(line: string): string {
  return tidy(line).replace(/^[•\-*▪◦●]\s*/, '');
}

/** Each year range starts a new job. The text on its line, or the line above, names the role and company. */
function findExperience(lines: string[]): IntakeAnswers['experience'] {
  const jobs: IntakeAnswers['experience'] = [];
  lines.forEach((rawLine, index) => {
    const line = tidy(rawLine);
    const range = YEAR_RANGE_PATTERN.exec(line);
    if (!range) {
      const points = jobs.at(-1)?.highlights;
      if (!points) return;
      const point = stripBullet(line);
      const previous = points.at(-1);
      // A long point goes on in the next line, which then starts in the middle of the sentence.
      if (previous && /^\p{Ll}/u.test(line)) {
        points[points.length - 1] = clip(`${previous} ${point}`, TEXT_LIMITS.line);
        return;
      }
      const isBeforeNextRole = YEAR_RANGE_PATTERN.test(lines[index + 1] ?? '');
      const isPoint = BULLET.test(line) || (!isBeforeNextRole && READS_AS_SENTENCE.test(line));
      if (isPoint && point.length > 12 && points.length < 4) points.push(clip(point, TEXT_LIMITS.line));
      return;
    }
    if (jobs.length >= 6) return;
    const rest = tidy(line.replace(range[0], '').replace(/[|,–\u2014-]\s*$/, ''));
    const title = rest.length > 3 ? rest : tidy(lines[index - 1] ?? '');
    const [first = '', second = ''] = title.split(/\s+(?:at|@)\s+|\s*[|,–\u2014]\s*/i).map(tidy);
    const job = createEmptyExperience();
    const isFirstRole = ROLE_WORDS.test(first) || !ROLE_WORDS.test(second);
    job.role = clip(isFirstRole ? first : second, TEXT_LIMITS.short);
    job.company = clip(isFirstRole ? second : first, TEXT_LIMITS.short);
    job.period = tidy(range[0]).replace(/\s*(-|–|\u2014)\s*/, ' to ');
    if (job.role || job.company) jobs.push(job);
  });
  return jobs;
}

function findEducation(lines: string[]): IntakeAnswers['education'] {
  const entries: IntakeAnswers['education'] = [];
  for (const rawLine of lines) {
    const line = stripBullet(rawLine);
    if (entries.length >= 3) break;
    const range = YEAR_RANGE_PATTERN.exec(line) ?? /\b(19|20)\d{2}\b/.exec(line);
    const text = tidy(line.replace(range?.[0] ?? '', '').replace(/[|,–\u2014-]\s*$/, ''));
    if (QUALIFICATION_WORDS.test(text)) {
      entries.push({
        qualification: clip(text, TEXT_LIMITS.short),
        school: '',
        period: range ? tidy(range[0]) : '',
      });
    } else if (SCHOOL_WORDS.test(text)) {
      const last = entries.at(-1);
      if (last && !last.school) last.school = clip(text, TEXT_LIMITS.short);
      else
        entries.push({
          qualification: '',
          school: clip(text, TEXT_LIMITS.short),
          period: range ? tidy(range[0]) : '',
        });
    }
  }
  return entries;
}

/** At most this many lines of description are kept per project: each becomes a pointer. */
const MAX_PROJECT_POINTS = 6;

/** A project starts at a short line that is not a bullet; the lines under it become its pointers. */
function findProjects(lines: string[]): IntakeAnswers['projects'] {
  const projects: IntakeAnswers['projects'] = [];
  for (const rawLine of lines) {
    const line = tidy(rawLine);
    if (line === '') continue;
    const isBullet = BULLET.test(line);
    const current = projects.at(-1);
    if (!isBullet && line.split(' ').length <= 9 && line.length <= 90 && projects.length < 3) {
      const project = createEmptyProject();
      project.title = clip(line.split(/\s*[|–\u2014]\s*/)[0] ?? '', TEXT_LIMITS.short);
      projects.push(project);
    } else if (current) {
      const points = current.work === '' ? [] : current.work.split('\n');
      if (points.length < MAX_PROJECT_POINTS) {
        current.work = [...points, clip(stripBullet(line), TEXT_LIMITS.line)].join('\n');
      }
    }
  }
  return projects.filter((project) => project.title !== '');
}

/** The first sentence of a summary is a headline when it is short enough to read as one. */
function splitSummary(lines: string[]): { headline: string; bio: string } {
  const bio = clip(tidy(lines.join(' ')), TEXT_LIMITS.paragraph);
  const firstSentence = /^(.{20,200}?[.!])(\s|$)/.exec(bio)?.[1] ?? '';
  return { headline: firstSentence, bio };
}

export function extractFromCvText(text: string, accountEmail = ''): CvExtraction {
  const lines = text
    .split(/\r?\n/)
    .map((line) => clip(line, MAX_LINE_LENGTH).trim())
    .filter((line) => line.length > 0);
  const whole = lines.join('\n');
  const { header, sections } = splitIntoSections(lines);

  const answers = createEmptyAnswers(accountEmail);
  const found: ExtractedField[] = [];

  answers.name = findName(header);
  if (answers.name) found.push('name');

  answers.role = findRole(header, answers.name);
  if (answers.role) found.push('role');

  const summary = splitSummary(sections.get('summary') ?? []);
  if (summary.headline) {
    answers.headline = summary.headline;
    found.push('headline');
  }
  if (summary.bio) {
    answers.bio = summary.bio;
    found.push('bio');
  }

  const cvEmail = EMAIL_PATTERN.exec(whole)?.[0] ?? '';
  if (cvEmail) {
    answers.email = cvEmail;
    found.push('email');
  }

  answers.links = findLinks(whole, header.join('\n'));
  if (answers.links.github || answers.links.linkedin || answers.links.website) found.push('links');

  answers.skills = splitSkillItems(sections.get('skills') ?? []);
  if (answers.skills) found.push('skills');

  answers.experience = findExperience(sections.get('experience') ?? []);
  if (answers.experience.length > 0) found.push('experience');

  answers.education = findEducation(sections.get('education') ?? []);
  if (answers.education.length > 0) found.push('education');

  answers.projects = findProjects(sections.get('projects') ?? []);
  if (answers.projects.length > 0) found.push('projects');

  return { answers, found };
}
