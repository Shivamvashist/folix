import { clip, type IntakeAnswers, LIST_LIMITS, TEXT_LIMITS } from '@folix/schema';

/**
 * Reads and writes one answer by path, such as `name`, `links.github` or `projects.0.title`.
 * A list of points reads as text with one point per line.
 * Paths come from the step definitions in code, never from user input.
 */

type Segment = string | number;

function toSegments(path: string): Segment[] {
  return path.split('.').map((segment) => (/^\d+$/.test(segment) ? Number(segment) : segment));
}

export function readAnswer(answers: IntakeAnswers, path: string): string {
  let current: unknown = answers;
  for (const segment of toSegments(path)) {
    if (current === null || typeof current !== 'object') return '';
    current = (current as Record<Segment, unknown>)[segment];
  }
  if (Array.isArray(current)) return current.filter((line) => typeof line === 'string').join('\n');
  return typeof current === 'string' ? current : '';
}

/** Points as typed, one per line, inside what an answer may hold. */
function toPoints(text: string): string[] {
  return text
    .split('\n')
    .slice(0, LIST_LIMITS.highlights)
    .map((line) => clip(line, TEXT_LIMITS.point));
}

function writeAt(target: unknown, segments: Segment[], value: string): unknown {
  const [head, ...rest] = segments;
  if (head === undefined) return Array.isArray(target) ? toPoints(value) : value;
  if (Array.isArray(target) && typeof head === 'number') {
    const copy = [...target];
    copy[head] = writeAt(target[head], rest, value);
    return copy;
  }
  if (target !== null && typeof target === 'object' && typeof head === 'string') {
    const record = target as Record<string, unknown>;
    return { ...record, [head]: writeAt(record[head], rest, value) };
  }
  throw new Error(`Cannot write intake answer at "${segments.join('.')}".`);
}

/** Returns new answers with one value changed. Never mutates the input. */
export function writeAnswer(answers: IntakeAnswers, path: string, value: string): IntakeAnswers {
  return writeAt(answers, toSegments(path), value) as IntakeAnswers;
}

/** The first word of a name, for a friendlier tone. */
export function getFirstName(answers: IntakeAnswers): string {
  return answers.name.trim().split(/\s+/)[0] ?? '';
}
