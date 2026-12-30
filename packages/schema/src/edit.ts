import {
  aiText,
  DEFAULT_STACK_LABEL,
  LIST_LIMITS as CONTENT_LIST_LIMITS,
  type PortfolioContent,
  type SectionId,
  TEXT_LIMITS,
  userText,
} from './content';
import { type ContentPath, getAt, isAiText, parsePath, setAt } from './path';
import { clip, splitItems, tidy } from './text';
import { toImportUrl } from './url';

/**
 * Pure editing operations on portfolio content. The editor calls these and saves the result.
 * Each one returns a new document and never mutates its input.
 *
 * A path addresses a value by keys and indexes, such as `basics.headline` or
 * `projects.0.stack`. Paths come from the templates, never from user input.
 */

export type { ContentPath } from './path';

/** The lists the editor can add items to, keyed by the last segment of their path. */
export type ListKind =
  'projects' | 'experience' | 'highlights' | 'subsections' | 'skills' | 'education' | 'links';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** The text shown for the value at a path: plain strings, AI text and comma lists all read as text. */
export function readText(content: PortfolioContent, path: ContentPath): string {
  const value = getAt(content, parsePath(path));
  if (typeof value === 'string') return value;
  if (isAiText(value)) return value.text;
  if (Array.isArray(value)) return value.filter((item) => typeof item === 'string').join(', ');
  return '';
}

/** A comma list as it can be stored: no repeats, and inside the limits. */
function toList(text: string, kind: 'stack' | 'skillItems'): string[] {
  const items = splitItems(text).map((item) => clip(item, TEXT_LIMITS.listItem));
  return [...new Set(items)].slice(0, CONTENT_LIST_LIMITS[kind]);
}

function isUrlPath(path: ContentPath): boolean {
  return path.endsWith('.url');
}

/** What will not be kept of the text as typed, in words for the person typing. Null when all is. */
export function getTextProblem(content: PortfolioContent, path: ContentPath, rawText: string): string | null {
  const text = tidy(rawText);
  const limit = getTextLimit(content, path);
  if (limit !== null) {
    if (text.length > limit) return `This can be ${limit} characters long. The end is not kept.`;
    if (isUrlPath(path) && text !== '' && toImportUrl(text) === '')
      return 'That is not a full web address, so it is not kept.';
    return null;
  }
  const items = splitItems(rawText);
  const most = CONTENT_LIST_LIMITS[path.endsWith('.stack') ? 'stack' : 'skillItems'];
  if (new Set(items).size > most) return `Only the first ${most} are kept.`;
  return items.some((item) => item.length > TEXT_LIMITS.listItem)
    ? `Each one can be ${TEXT_LIMITS.listItem} characters long. Separate them with commas.`
    : null;
}

/** The most characters a text field may hold, or null for a list, which has a length per item. */
function getTextLimit(content: PortfolioContent, path: ContentPath): number | null {
  const segments = parsePath(path);
  const value = getAt(content, segments);
  if (Array.isArray(value)) return null;
  const key = String(segments.at(-1));
  if (key === 'name') return TEXT_LIMITS.name;
  if (key === 'url') return TEXT_LIMITS.url;
  if (key === 'stackLabel') return TEXT_LIMITS.label;
  if (segments.at(-2) === 'highlights') return TEXT_LIMITS.point;
  if (key === 'year') return 20;
  if (key === 'bio' || key === 'body') return TEXT_LIMITS.paragraph;
  if (key === 'title') return TEXT_LIMITS.short;
  return isAiText(value) || key === 'invitation' ? TEXT_LIMITS.line : TEXT_LIMITS.short;
}

/**
 * Sets the text at a path. What is stored depends on what is already there:
 * AI text becomes user text (and is locked), a string list is split on commas, a string stays a
 * string. An address gets its `https://`, or is stored as empty when it is not one. What does not
 * fit is cut, so the result can always be saved: `getTextProblem` says so first.
 *
 * Text unchanged from the current value is a no-op, so focusing a field never locks it.
 */
export function setText(content: PortfolioContent, path: ContentPath, rawText: string): PortfolioContent {
  const segments = parsePath(path);
  const current = getAt(content, segments);
  const text = clip(tidy(rawText), getTextLimit(content, path) ?? Infinity);
  if (text === tidy(readText(content, path))) return content;

  let next: unknown;
  if (isAiText(current)) next = userText(text);
  else if (Array.isArray(current)) next = toList(rawText, path.endsWith('.stack') ? 'stack' : 'skillItems');
  else if (typeof current === 'string') next = isUrlPath(path) ? toImportUrl(text) : text;
  else throw new Error('Content path is not editable text.');

  return setAt(content, segments, next) as PortfolioContent;
}

function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

const ITEM_FACTORIES: Record<ListKind, () => Json> = {
  projects: () => ({
    id: createId('project'),
    title: aiText(''),
    role: '',
    year: '',
    stackLabel: DEFAULT_STACK_LABEL,
    stack: [],
    highlights: [aiText('')],
    subsections: [],
    url: '',
  }),
  experience: () => ({
    id: createId('experience'),
    company: '',
    role: '',
    period: '',
    stackLabel: DEFAULT_STACK_LABEL,
    stack: [],
    highlights: [aiText('')],
  }),
  subsections: () => ({
    id: createId('subsection'),
    heading: '',
    body: aiText(''),
  }),
  highlights: () => aiText(''),
  skills: () => ({ id: createId('skills'), group: '', items: [] }),
  education: () => ({
    id: createId('education'),
    school: '',
    qualification: '',
    period: '',
  }),
  links: () => ({ id: createId('link'), label: '', url: '' }),
};

/** Largest size each list may reach. Mirrors the limits in the content schema. */
const LIST_LIMITS: Record<ListKind, number> = {
  projects: CONTENT_LIST_LIMITS.projects,
  experience: CONTENT_LIST_LIMITS.experience,
  highlights: CONTENT_LIST_LIMITS.highlights,
  subsections: CONTENT_LIST_LIMITS.subsections,
  skills: CONTENT_LIST_LIMITS.skillGroups,
  education: CONTENT_LIST_LIMITS.education,
  links: CONTENT_LIST_LIMITS.links,
};

function getListKind(listPath: ContentPath): ListKind {
  const kind = listPath.split('.').pop();
  if (kind && kind in ITEM_FACTORIES) return kind as ListKind;
  throw new Error('Content path is not an editable list.');
}

function getList(content: PortfolioContent, listPath: ContentPath): unknown[] {
  const list = getAt(content, parsePath(listPath));
  if (!Array.isArray(list)) throw new Error('Content path is not a list.');
  return list;
}

export function canAddItem(content: PortfolioContent, listPath: ContentPath): boolean {
  return getList(content, listPath).length < LIST_LIMITS[getListKind(listPath)];
}

/** Appends a new placeholder item to a list. A full list is returned unchanged. */
export function addItem(content: PortfolioContent, listPath: ContentPath): PortfolioContent {
  if (!canAddItem(content, listPath)) return content;
  const list = getList(content, listPath);
  const item = ITEM_FACTORIES[getListKind(listPath)]();
  return setAt(content, parsePath(listPath), [...list, item]) as PortfolioContent;
}

export function removeItem(
  content: PortfolioContent,
  listPath: ContentPath,
  index: number,
): PortfolioContent {
  const list = getList(content, listPath);
  if (index < 0 || index >= list.length) return content;
  return setAt(
    content,
    parsePath(listPath),
    list.filter((_, itemIndex) => itemIndex !== index),
  ) as PortfolioContent;
}

/** Moves an item one place up (-1) or down (1). A move past either end is a no-op. */
export function moveItem(
  content: PortfolioContent,
  listPath: ContentPath,
  index: number,
  direction: -1 | 1,
): PortfolioContent {
  const list = getList(content, listPath);
  const target = index + direction;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return content;
  const copy = [...list];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return setAt(content, parsePath(listPath), copy) as PortfolioContent;
}

export function setSectionVisibility(
  content: PortfolioContent,
  sectionId: SectionId,
  isVisible: boolean,
): PortfolioContent {
  return {
    ...content,
    sections: content.sections.map((section) =>
      section.id === sectionId ? { ...section, isVisible } : section,
    ),
  };
}

export function moveSection(
  content: PortfolioContent,
  sectionId: SectionId,
  direction: -1 | 1,
): PortfolioContent {
  const index = content.sections.findIndex((section) => section.id === sectionId);
  return moveItem(content, 'sections', index, direction);
}

export function setShowEmail(content: PortfolioContent, showEmail: boolean): PortfolioContent {
  return { ...content, contact: { ...content.contact, showEmail } };
}
