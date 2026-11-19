import {
  aiText,
  type AiText,
  DEFAULT_STACK_LABEL,
  LIST_LIMITS as CONTENT_LIST_LIMITS,
  type PortfolioContent,
  type SectionId,
  userText,
} from './content';

/**
 * Pure editing operations on portfolio content. The editor calls these and saves the result.
 * Each one returns a new document and never mutates its input.
 *
 * A path addresses a value by keys and indexes, such as `basics.headline` or
 * `projects.0.stack`. Paths come from the templates, never from user input.
 */

export type ContentPath = string;

/** The lists the editor can add items to, keyed by the last segment of their path. */
export type ListKind =
  'projects' | 'experience' | 'highlights' | 'subsections' | 'skills' | 'education' | 'links';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function isAiText(value: unknown): value is AiText {
  return (
    typeof value === 'object' && value !== null && 'text' in value && 'source' in value && 'locked' in value
  );
}

function parsePath(path: ContentPath): (string | number)[] {
  return path.split('.').map((segment) => (/^\d+$/.test(segment) ? Number(segment) : segment));
}

function getAt(root: unknown, segments: (string | number)[]): unknown {
  let current: unknown = root;
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string | number, unknown>)[segment];
  }
  return current;
}

/** Returns a copy of `root` with the value at `segments` replaced. Throws if the path does not exist. */
function setAt(root: unknown, segments: (string | number)[], value: unknown): unknown {
  const [head, ...rest] = segments;
  if (head === undefined) return value;
  if (root === null || typeof root !== 'object') throw new Error('Content path does not exist.');

  if (Array.isArray(root)) {
    if (typeof head !== 'number' || head < 0 || head >= root.length) {
      throw new Error('Content path does not exist.');
    }
    const copy = [...root];
    copy[head] = setAt(root[head], rest, value);
    return copy;
  }

  const record = root as Record<string, unknown>;
  if (typeof head !== 'string' || !(head in record)) throw new Error('Content path does not exist.');
  return { ...record, [head]: setAt(record[head], rest, value) };
}

function splitList(text: string): string[] {
  return text
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/** Collapses whitespace the way a single-line field should read. */
function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The text shown for the value at a path: plain strings, AI text and comma lists all read as text. */
export function readText(content: PortfolioContent, path: ContentPath): string {
  const value = getAt(content, parsePath(path));
  if (typeof value === 'string') return value;
  if (isAiText(value)) return value.text;
  if (Array.isArray(value)) return value.filter((item) => typeof item === 'string').join(', ');
  return '';
}

/**
 * Sets the text at a path. What is stored depends on what is already there:
 * AI text becomes user text (and is locked), a string list is split on commas, a string stays a string.
 * Text unchanged from the current value is a no-op, so focusing a field never locks it.
 */
export function setText(content: PortfolioContent, path: ContentPath, rawText: string): PortfolioContent {
  const segments = parsePath(path);
  const current = getAt(content, segments);
  const text = tidy(rawText);
  if (text === tidy(readText(content, path))) return content;

  let next: unknown;
  if (isAiText(current)) next = userText(text);
  else if (Array.isArray(current)) next = splitList(text);
  else if (typeof current === 'string') next = text;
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
  projects: 12,
  experience: 12,
  highlights: CONTENT_LIST_LIMITS.highlights,
  subsections: CONTENT_LIST_LIMITS.subsections,
  skills: 8,
  education: 6,
  links: 8,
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
