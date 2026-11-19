import type { IntakeAnswers } from '@folix/schema';

/**
 * Reads and writes one answer by path, such as `name`, `links.github` or `projects.0.title`.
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
  return typeof current === 'string' ? current : '';
}

function writeAt(target: unknown, segments: Segment[], value: string): unknown {
  const [head, ...rest] = segments;
  if (head === undefined) return value;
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
