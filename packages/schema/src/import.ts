import { aiText, LIST_LIMITS, type PortfolioContent, type SectionId, TEXT_LIMITS, userText } from './content';
import { setText } from './edit';
import { normalizeWebAddress, REQUIRED_INTAKE_FIELDS, type RequiredIntakeField } from './intake';
import { type ContentPath, getAt, isAiText, parsePath, setAt } from './path';

/**
 * Starting a new portfolio from one the person already has. The source is copied in full, as
 * portfolio content, never squeezed through the intake answers: those hold fewer projects, one
 * skill group and three links, and would quietly drop the rest.
 *
 * The person decides what comes along. What they leave out is kept as a list of keys beside the
 * content, so an unticked item can always be ticked again until the portfolio is created.
 */

/** The lists whose items can be taken or left one by one. */
export const IMPORT_LISTS = ['projects', 'experience', 'skills', 'education', 'links'] as const;
export type ImportList = (typeof IMPORT_LISTS)[number];

/** Names one thing that can be left out: the bio, or an item in a list. */
export type ImportKey = 'bio' | `${ImportList}:${string}`;

export const IMPORT_BIO_KEY = 'bio' satisfies ImportKey;

export function getImportKey(list: ImportList, itemId: string): ImportKey {
  return `${list}:${itemId}`;
}

/** The items of an importable list. Links live under basics, the rest at the top level. */
export function getImportItems<TList extends ImportList>(
  content: PortfolioContent,
  list: TList,
): TList extends 'links' ? PortfolioContent['basics']['links'] : PortfolioContent[Exclude<TList, 'links'>];
export function getImportItems(content: PortfolioContent, list: ImportList) {
  return list === 'links' ? content.basics.links : content[list];
}

function isBlank(text: string): boolean {
  return text.trim() === '';
}

/** Drops placeholders that were added in the editor and never filled in. Nothing written is lost. */
function dropBlankItems(content: PortfolioContent): PortfolioContent {
  return {
    ...content,
    basics: { ...content.basics, links: content.basics.links.filter((link) => !isBlank(link.url)) },
    projects: content.projects
      .map((project) => ({
        ...project,
        highlights: project.highlights.filter((point) => !isBlank(point.text)),
        subsections: project.subsections.filter((part) => !isBlank(part.heading) || !isBlank(part.body.text)),
      }))
      .filter(
        (project) =>
          !isBlank(project.title.text) ||
          !isBlank(project.url) ||
          project.stack.length > 0 ||
          project.highlights.length > 0 ||
          project.subsections.length > 0,
      ),
    experience: content.experience
      .map((job) => ({ ...job, highlights: job.highlights.filter((point) => !isBlank(point.text)) }))
      .filter(
        (job) =>
          !isBlank(job.company) || !isBlank(job.role) || job.stack.length > 0 || job.highlights.length > 0,
      ),
    skills: content.skills.filter((group) => group.items.length > 0),
    education: content.education.filter((item) => !isBlank(item.school) || !isBlank(item.qualification)),
  };
}

export type ImportDraft = { content: PortfolioContent; leftOut: ImportKey[] };

/**
 * What the review starts with. Sections the owner hid on the source page start unticked: they
 * hid them for a reason, and a new page must not bring them back without being asked.
 */
export function createImportDraft(source: PortfolioContent): ImportDraft {
  const content = dropBlankItems(source);
  const hidden = new Set(content.sections.filter((section) => !section.isVisible).map(({ id }) => id));
  const leftOut: ImportKey[] = hidden.has('about') ? [IMPORT_BIO_KEY] : [];
  for (const list of IMPORT_LISTS) {
    if (list === 'links' || !hidden.has(list)) continue;
    for (const item of getImportItems(content, list)) leftOut.push(getImportKey(list, item.id));
  }
  return { content, leftOut };
}

/**
 * The content of the new portfolio. Section order carries over, a section shows when something
 * in it came along, and the contact section stays as it was. Wording and locks are untouched.
 * Running it again on its own result changes nothing, so the server can apply it too.
 */
export function applyImport({ content, leftOut }: ImportDraft): PortfolioContent {
  const skipped = new Set<string>(leftOut);
  const isTaken = (list: ImportList) => (item: { id: string }) => !skipped.has(getImportKey(list, item.id));

  const filled = dropBlankItems(content);
  const basics = {
    ...filled.basics,
    bio: skipped.has(IMPORT_BIO_KEY) ? aiText('') : filled.basics.bio,
    links: filled.basics.links.filter(isTaken('links')),
  };
  const projects = filled.projects.filter(isTaken('projects'));
  const experience = filled.experience.filter(isTaken('experience'));
  const skills = filled.skills.filter(isTaken('skills'));
  const education = filled.education.filter(isTaken('education'));

  const hasContent: Record<Exclude<SectionId, 'contact'>, boolean> = {
    about: !isBlank(basics.bio.text),
    projects: projects.length > 0,
    experience: experience.length > 0,
    skills: skills.length > 0,
    education: education.length > 0,
  };

  return {
    ...filled,
    basics,
    projects,
    experience,
    skills,
    education,
    contact: { ...filled.contact, showEmail: filled.contact.showEmail && !isBlank(basics.email) },
    sections: filled.sections.map((section) =>
      section.id === 'contact' ? section : { ...section, isVisible: hasContent[section.id] },
    ),
  };
}

export type ImportCounts = Record<ImportList, number>;

/** How much there is to bring over. Skills are counted one by one, not by group. */
export function countImportable(source: PortfolioContent): ImportCounts {
  const content = dropBlankItems(source);
  return {
    projects: content.projects.length,
    experience: content.experience.length,
    skills: content.skills.reduce((total, group) => total + group.items.length, 0),
    education: content.education.length,
    links: content.basics.links.length,
  };
}

/** Whether a portfolio holds anything worth importing. One emptied in the editor does not. */
export function hasImportableContent(content: PortfolioContent): boolean {
  const { name, role, headline, bio } = content.basics;
  return (
    [name, role, headline.text, bio.text].some((text) => !isBlank(text)) ||
    Object.values(countImportable(content)).some((count) => count > 0)
  );
}

/** What every new page needs and this content does not have, in the order it is asked. */
export function getMissingBasics(content: PortfolioContent): RequiredIntakeField[] {
  const { name, role, headline } = content.basics;
  const values: Record<RequiredIntakeField, string> = { name, role, headline: headline.text };
  return REQUIRED_INTAKE_FIELDS.filter((field) => isBlank(values[field]));
}

function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Splits typed text on commas and new lines, dropping blanks. */
export function splitItems(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map(tidy)
    .filter((item) => item !== '');
}

/** Splits typed text into points, one per line, without the bullets people paste in. */
export function splitPoints(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => tidy(line.replace(/^\s*[-*•]\s+/, '')))
    .filter((line) => line !== '');
}

/**
 * Sets a comma list (a stack line or a skill group), without repeats and kept inside the
 * schema's limits, so the result can always be saved.
 */
export function setItems(
  content: PortfolioContent,
  path: ContentPath,
  text: string,
  maxItems: number,
): PortfolioContent {
  const items = splitItems(text).map((item) => item.slice(0, TEXT_LIMITS.listItem));
  return setAt(content, parsePath(path), [...new Set(items)].slice(0, maxItems)) as PortfolioContent;
}

/** A list of points as text to edit, one point per line. */
export function readPoints(content: PortfolioContent, path: ContentPath): string {
  const points = getAt(content, parsePath(path));
  return Array.isArray(points)
    ? points
        .filter(isAiText)
        .map((point) => point.text)
        .join('\n')
    : '';
}

/**
 * Sets a list of points from text with one point per line. A line that matches a point already
 * there keeps that point as it is, lock included, wherever it moved to. A new or changed line is
 * the person's own wording, so it is locked, as in the editor.
 */
export function setPoints(content: PortfolioContent, path: ContentPath, text: string): PortfolioContent {
  const segments = parsePath(path);
  const current = getAt(content, segments);
  if (!Array.isArray(current)) throw new Error('Content path is not a list of points.');
  const unused = current.filter(isAiText);
  const points = splitPoints(text)
    .slice(0, LIST_LIMITS.highlights)
    .map((line) => {
      const match = unused.findIndex((point) => tidy(point.text) === line);
      if (match === -1) return userText(line.slice(0, TEXT_LIMITS.line));
      return unused.splice(match, 1)[0];
    });
  return setAt(content, segments, points) as PortfolioContent;
}

/** A typed address as a safe link, or an empty string when it is not one. Email links are allowed. */
export function toImportUrl(raw: string): string {
  const value = raw.trim();
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(value)) return value.slice(0, TEXT_LIMITS.url);
  return normalizeWebAddress(value);
}

/** Sets a link. Text that is not an address is stored as empty, never as a broken link. */
export function setUrl(content: PortfolioContent, path: ContentPath, text: string): PortfolioContent {
  return setText(content, path, toImportUrl(text));
}
