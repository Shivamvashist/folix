import {
  clip,
  createEmptyExperience,
  type IntakeAnswers,
  LIST_LIMITS,
  TEXT_LIMITS,
  tidy,
} from '@folix/schema';

import { BULLET, READS_AS_SENTENCE, ROLE_WORDS, stripBullet, YEAR_RANGE_PATTERN } from './line-patterns';

/** The parts of a job's title line: "Engineer at Acme", "Acme | Engineer", "Engineer, Acme". */
function splitTitle(title: string): string[] {
  return title
    .split(/\s+(?:at|@)\s+|\s*[|\u2013\u2014]\s*|,\s+/i)
    .map(tidy)
    .filter((part) => part.length > 1);
}

/** The first part of a line that can name a role or a company: short, no bullet, no dates, no sentence. */
function readTitleLine(rawLine: string | undefined): string {
  const line = tidy(rawLine ?? '');
  const isTitle =
    line.length <= 90 &&
    !BULLET.test(line) &&
    !READS_AS_SENTENCE.test(line) &&
    !YEAR_RANGE_PATTERN.test(line);
  return isTitle ? (splitTitle(line)[0] ?? '') : '';
}

const isRole = (part: string) => ROLE_WORDS.test(part);

/** The line ends in the middle of a sentence, so the next one belongs to it. */
const IS_UNFINISHED = /[,;&]$|\b(?:and|the|of|to|for|with|a|an|in|by|on|from)$/i;

/**
 * Each year range starts a new job. Its line names the role, the company or both. What is missing is on
 * the line under it or over it. The lines after that are what the person did there.
 */
export function findExperience(lines: string[]): IntakeAnswers['experience'] {
  const jobs: IntakeAnswers['experience'] = [];
  /** A line under the dates that named the job, so it is not read again as something done there. */
  let used = -1;

  lines.forEach((rawLine, index) => {
    if (index === used) return;
    const line = tidy(rawLine);
    const range = YEAR_RANGE_PATTERN.exec(line);
    if (!range) {
      const points = jobs.at(-1)?.highlights;
      if (points) addPoint(points, line, YEAR_RANGE_PATTERN.test(lines[index + 1] ?? ''));
      return;
    }
    if (jobs.length >= LIST_LIMITS.experience) return;

    const parts = splitTitle(line.replace(range[0], '').replace(/^[|,()\s]+|[|,()\s\u2013\u2014-]+$/g, ''));
    const above = tidy(lines[index - 1] ?? '');
    // Dates on a line of their own: the title is the whole line over them.
    if (parts.length === 0 && readTitleLine(above)) parts.push(...splitTitle(above));

    let role = parts.find(isRole) ?? '';
    let company = parts.find((part) => part !== role && !isRole(part)) ?? '';
    const below = readTitleLine(lines[index + 1]);
    if (role === '' || company === '') {
      const other = [below, readTitleLine(above)].find(
        (part) => part !== '' && isRole(part) === (role === ''),
      );
      if (other === below && other) used = index + 1;
      if (role === '') role = other ?? '';
      else company = other ?? '';
    }
    // Nothing here reads as a job title we know: trust the order, a title comes first.
    if (role === '') [role = '', company = ''] = parts;
    if (role === '' && company === '') return;
    jobs.push({
      ...createEmptyExperience(),
      role: clip(role, TEXT_LIMITS.short),
      company: clip(company, TEXT_LIMITS.short),
      period: tidy(range[0]).replace(/\s*(-|\u2013|\u2014)\s*/, ' to '),
    });
  });
  return jobs;
}

function addPoint(points: string[], line: string, isBeforeNextJob: boolean): void {
  const point = stripBullet(line);
  const previous = points.at(-1);
  const isMarked = BULLET.test(line);
  // A long point goes on in the next line, which then starts in the middle of the sentence.
  if (previous && !isMarked && (/^\p{Ll}/u.test(line) || IS_UNFINISHED.test(previous))) {
    points[points.length - 1] = clip(`${previous} ${point}`, TEXT_LIMITS.point);
    return;
  }
  const isPoint = isMarked || (!isBeforeNextJob && READS_AS_SENTENCE.test(line));
  if (isPoint && point.length > 12 && points.length < LIST_LIMITS.highlights) {
    points.push(clip(point, TEXT_LIMITS.point));
  }
}
