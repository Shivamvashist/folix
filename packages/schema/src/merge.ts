import type { PortfolioContent } from './content';
import { isAiText } from './path';

/**
 * The lock-aware merge. When Folix writes new copy (generation, a template-wide rewrite), the
 * result goes through this before it is saved: every locked field in the previous content
 * comes back byte for byte. Locks are enforced here, in code, never by asking the model
 * (decision 57).
 *
 * Items in lists that have ids (projects, roles, subsections) are matched by id, so a reorder
 * cannot move a locked text onto another project. Lists without ids (points) match by position.
 * An item that holds a locked field is never dropped: if the new content leaves it out, it is
 * kept. The caller validates the result against the content schema before saving it.
 */
export function keepLockedFields(previous: PortfolioContent, next: PortfolioContent): PortfolioContent {
  return mergeValue(previous, next) as PortfolioContent;
}

type Identified = { id: string };

function hasId(value: unknown): value is Identified {
  return typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Whether a value is, or contains, a locked field. */
function holdsLock(value: unknown): boolean {
  if (isAiText(value)) return value.locked;
  if (Array.isArray(value)) return value.some(holdsLock);
  if (isRecord(value)) return Object.values(value).some(holdsLock);
  return false;
}

function mergeValue(previous: unknown, next: unknown): unknown {
  if (isAiText(previous)) return previous.locked ? previous : next;
  if (Array.isArray(previous) && Array.isArray(next)) return mergeList(previous, next);
  if (isRecord(previous) && isRecord(next)) {
    return Object.fromEntries(
      Object.entries(next).map(([key, value]) => [
        key,
        key in previous ? mergeValue(previous[key], value) : value,
      ]),
    );
  }
  return next;
}

function mergeList(previous: unknown[], next: unknown[]): unknown[] {
  if (previous.length > 0 && previous.every(hasId) && next.every(hasId)) {
    const byId = new Map(previous.map((item) => [item.id, item]));
    const merged = next.map((item) => {
      const before = byId.get(item.id);
      return before ? mergeValue(before, item) : item;
    });
    const nextIds = new Set(next.map((item) => item.id));
    const dropped = previous.filter((item) => !nextIds.has(item.id) && holdsLock(item));
    return [...merged, ...dropped];
  }

  // By position. Keep the previous list as long as its last locked entry, so none is lost.
  let lastLocked = -1;
  previous.forEach((item, index) => {
    if (holdsLock(item)) lastLocked = index;
  });
  const length = Math.max(next.length, lastLocked + 1);
  return Array.from({ length }, (_, index) => {
    if (index >= next.length) return previous[index];
    return index < previous.length ? mergeValue(previous[index], next[index]) : next[index];
  });
}
