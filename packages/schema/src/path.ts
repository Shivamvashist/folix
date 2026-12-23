import type { AiText } from './content';

/**
 * Addressing values inside a content document by path, such as `basics.headline` or
 * `projects.0.highlights.2`. Shared by the editing operations and the lock helpers.
 * Paths come from templates and from code, never from user input.
 */

export type ContentPath = string;

export type PathSegment = string | number;

export function isAiText(value: unknown): value is AiText {
  return (
    typeof value === 'object' && value !== null && 'text' in value && 'source' in value && 'locked' in value
  );
}

export function parsePath(path: ContentPath): PathSegment[] {
  return path.split('.').map((segment) => (/^\d+$/.test(segment) ? Number(segment) : segment));
}

export function getAt(root: unknown, segments: readonly PathSegment[]): unknown {
  let current: unknown = root;
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string | number, unknown>)[segment];
  }
  return current;
}

/** Returns a copy of `root` with the value at `segments` replaced. Throws if the path does not exist. */
export function setAt(root: unknown, segments: readonly PathSegment[], value: unknown): unknown {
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
