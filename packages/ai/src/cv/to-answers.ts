import {
  clip,
  clipWords,
  createEmptyAnswers,
  type IntakeAnswers,
  intakeAnswersSchema,
  LIST_LIMITS,
  splitLong,
  TEXT_LIMITS,
  tidy,
} from '@folix/schema';

import type { CvReply } from './cv-reply';
import { toNameCase } from './line-patterns';

const short = (text: string) => clipWords(tidy(text), TEXT_LIMITS.short);

/** Digits as people write a phone number: nine or more, with only signs between them. */
const PHONE = /\+?\(?\d(?:[\s().-]*\d){8,}/g;
const withoutPhone = (text: string) => tidy(text.replace(PHONE, ' '));

/** A year with another date right behind it, as when the two stand on lines of their own. */
const TWO_DATES =
  /((?:19|20)\d{2})\s+(?=(?:(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}|present|now|current|today)\b)/i;

/** "Jan 2023 – Present" as Folix writes it. */
function toPeriod(text: string): string {
  const joined = tidy(text).replace(/\s*(?:[–\u2014]|\s-\s|(?<=\d{4})-)\s*/g, ' to ');
  return short(joined.replace(TWO_DATES, '$1 to '));
}

const toPoint = (text: string) => tidy(text).replace(/^[•\-*▪◦●]\s*/, '');

function toPoints(points: readonly string[]): string[] {
  return points
    .map(toPoint)
    .filter((point) => point !== '')
    .flatMap((point) => splitLong(point, TEXT_LIMITS.point))
    .slice(0, LIST_LIMITS.highlights);
}

function toList(items: readonly string[], most: number): string {
  const names = items.map((item) => clipWords(tidy(item), TEXT_LIMITS.listItem)).filter(Boolean);
  return [...new Set(names)].slice(0, most).join(', ');
}

/** One group per line, as a person would type them. */
function toSkills(groups: CvReply['skills']): string {
  return groups
    .flatMap(({ group, items }) => {
      const list = toList(items, LIST_LIMITS.skillItems);
      const name = clip(tidy(group.replace(/[:,]/g, ' ')), 60);
      return list === '' ? [] : [name === '' ? list : `${name}: ${list}`];
    })
    .slice(0, LIST_LIMITS.skillGroups)
    .join('\n');
}

const GITHUB_PROFILE = /github\.com\/[\w-]+\/?$/i;
const LINKEDIN_PROFILE = /linkedin\.com\/in\/[^\s/]+/i;
const OWN_SITE = /website|portfolio|site|web|blog|home/i;

/** Sorts the person's links into the places the form has for them. */
function toLinks(links: CvReply['links']): IntakeAnswers['links'] {
  const sorted = { github: '', linkedin: '', website: '', more: '' };
  const rest: { label: string; url: string }[] = [];
  for (const { label, url: raw } of links) {
    const url = raw.trim();
    if (url === '' || /\s/.test(url) || url.length > TEXT_LIMITS.url || /^(?:mailto|tel):/i.test(url))
      continue;
    if (!sorted.github && GITHUB_PROFILE.test(url)) sorted.github = url;
    else if (!sorted.linkedin && LINKEDIN_PROFILE.test(url)) sorted.linkedin = url;
    else rest.push({ label, url });
  }
  // An address with nothing after the name is somebody's own site. One with a path rarely is.
  const own =
    rest.find(({ label }) => OWN_SITE.test(label)) ??
    rest.find(({ url }) => /^(?:https?:\/\/)?[^/]+\/?$/.test(url));
  sorted.website = own?.url ?? '';
  const more = rest.filter((link) => link !== own).map((link) => link.url);
  sorted.more = [...new Set(more)].slice(0, LIST_LIMITS.links - 3).join('\n');
  return sorted;
}

/** The model's reply as intake answers: sorted, and cut only where a field truly ends. */
export function toAnswers(reply: CvReply, accountEmail: string): IntakeAnswers {
  const bio = withoutPhone(reply.bio);
  const answers: IntakeAnswers = {
    ...createEmptyAnswers(short(reply.email) || accountEmail),
    name: clipWords(toNameCase(tidy(reply.name)), TEXT_LIMITS.name),
    role: short(reply.role),
    location: short(withoutPhone(reply.location)),
    headline: clipWords(withoutPhone(reply.headline), TEXT_LIMITS.line),
    bio: clipWords(bio, TEXT_LIMITS.paragraph),
    links: toLinks(reply.links),
    skills: toSkills(reply.skills),
    experience: reply.experience
      .map((job) => ({
        role: short(job.role),
        company: short(job.company),
        period: toPeriod(job.period),
        stack: toList(job.tools, LIST_LIMITS.stack),
        highlights: toPoints(job.points),
      }))
      .filter((job) => job.role !== '' || job.company !== '')
      .slice(0, LIST_LIMITS.experience),
    projects: reply.projects
      .map((project) => ({
        title: short(project.title),
        work: toPoints(project.points).join('\n'),
        outcome: '',
        stack: toList(project.tools, LIST_LIMITS.stack),
        year: clip(toPeriod(project.year), 20),
        url:
          project.url.length <= TEXT_LIMITS.url && !/\s/.test(project.url.trim()) ? project.url.trim() : '',
      }))
      .filter((project) => project.title !== '')
      .slice(0, LIST_LIMITS.projects),
    education: reply.education
      .map((item) => ({
        qualification: short(item.qualification),
        school: short(item.school),
        period: toPeriod(item.period),
      }))
      .filter((item) => item.qualification !== '' || item.school !== '')
      .slice(0, LIST_LIMITS.education),
  };
  return intakeAnswersSchema.parse(answers);
}
