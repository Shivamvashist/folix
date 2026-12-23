import type { AiText, PortfolioContent } from './content';
import { type ContentPath, getAt, isAiText, parsePath, type PathSegment, setAt } from './path';

/**
 * Field locks. Every AI-writable text carries `locked`. A locked field is the owner's wording:
 * generation and rewrites never change it (docs/rules/05-ai.md). Editing a field locks it; the
 * owner can unlock a field to let Folix write it again, or lock one to keep it as it is.
 */

export type AiTextField = { path: ContentPath; value: AiText };

/** A locked field, described for the editor's list. */
export type LockedField = {
  path: ContentPath;
  /** What the field belongs to: "Introduction", "Project: Ledger", "Role: Engineer at Acme". */
  group: string;
  /** Which field it is: "Headline", "Point 2". */
  label: string;
  text: string;
};

/** Every AI-writable field in display order, with its path. Section settings are skipped. */
export function listAiTextFields(content: PortfolioContent): AiTextField[] {
  const fields: AiTextField[] = [];
  function walk(value: unknown, segments: PathSegment[]) {
    if (isAiText(value)) {
      fields.push({ path: segments.join('.'), value });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, [...segments, index]));
      return;
    }
    if (value !== null && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (segments.length === 0 && key === 'sections') continue;
        walk(child, [...segments, key]);
      }
    }
  }
  walk(content, []);
  return fields;
}

/** Whether the field at a path is locked, or null when the path is not AI-writable text. */
export function getFieldLock(content: PortfolioContent, path: ContentPath): boolean | null {
  const value = getAt(content, parsePath(path));
  return isAiText(value) ? value.locked : null;
}

/** Locks or unlocks one field. The text and who wrote it stay as they are. */
export function setFieldLock(
  content: PortfolioContent,
  path: ContentPath,
  locked: boolean,
): PortfolioContent {
  const segments = parsePath(path);
  const value = getAt(content, segments);
  if (!isAiText(value)) throw new Error('Content path is not AI-writable text.');
  if (value.locked === locked) return content;
  return setAt(content, segments, { ...value, locked }) as PortfolioContent;
}

/** Locks or unlocks every field that has text. Empty fields are left alone: there is nothing to keep. */
export function setAllFieldLocks(content: PortfolioContent, locked: boolean): PortfolioContent {
  let next = content;
  for (const field of listAiTextFields(content)) {
    if (field.value.text.trim() === '' || field.value.locked === locked) continue;
    next = setFieldLock(next, field.path, locked);
  }
  return next;
}

function numbered(noun: string, index: number): string {
  return `${noun} ${index + 1}`;
}

/** A readable name for a field, so a list of locked fields makes sense without the page. */
export function describeField(content: PortfolioContent, path: ContentPath): Omit<LockedField, 'text'> {
  const [area, index, field, subIndex, subField] = parsePath(path);

  if (area === 'basics') {
    return { path, group: 'Introduction', label: field === 'bio' ? 'About you' : 'Headline' };
  }
  if (area === 'projects' && typeof index === 'number') {
    const project = content.projects[index];
    const group = `Project: ${project?.title.text.trim() || numbered('Project', index)}`;
    if (field === 'title') return { path, group, label: 'Title' };
    if (field === 'highlights' && typeof subIndex === 'number') {
      return { path, group, label: numbered('Point', subIndex) };
    }
    if (field === 'subsections' && typeof subIndex === 'number' && subField === 'body') {
      const heading = project?.subsections[subIndex]?.heading.trim();
      return { path, group, label: heading || numbered('Subsection', subIndex) };
    }
    return { path, group, label: 'Text' };
  }
  if (area === 'experience' && typeof index === 'number') {
    const job = content.experience[index];
    const role = job?.role.trim() || numbered('Role', index);
    const company = job?.company.trim();
    const group = `Role: ${company ? `${role} at ${company}` : role}`;
    if (field === 'highlights' && typeof subIndex === 'number') {
      return { path, group, label: numbered('Point', subIndex) };
    }
    return { path, group, label: 'Text' };
  }
  return { path, group: 'Other', label: 'Text' };
}

/** Every locked field with text, described for the editor. */
export function listLockedFields(content: PortfolioContent): LockedField[] {
  return listAiTextFields(content)
    .filter((field) => field.value.locked && field.value.text.trim() !== '')
    .map((field) => ({ ...describeField(content, field.path), text: field.value.text }));
}
