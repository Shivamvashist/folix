import type { PortfolioContent } from '@folix/schema';

import { toAnchorId } from '../parts';

export type DraftColumn = { href: string; title: string; kind: 'project' | 'role' };
export type DraftRow = { tool: string; marks: readonly boolean[] };
export type Draft = { columns: DraftColumn[]; rows: DraftRow[] };

const MAX_ROWS = 12;

const toKey = (tool: string) => tool.trim().toLowerCase();

/**
 * Which tool was used where, read from the stack lines of projects and roles and nothing else.
 * The most used tools come first. Null when there is too little to compare.
 */
export function buildDraft(
  content: PortfolioContent,
  show: { projects: boolean; experience: boolean },
): Draft | null {
  const pieces = [
    ...(show.projects ? content.projects : []).map((project) => ({
      href: `#${toAnchorId('work', project.id)}`,
      title: project.title.text.trim() || 'Untitled project',
      kind: 'project' as const,
      stack: project.stack,
    })),
    ...(show.experience ? content.experience : []).map((job) => ({
      href: `#${toAnchorId('role', job.id)}`,
      title: [job.role, job.company].filter((part) => part.trim() !== '').join(', ') || 'Untitled role',
      kind: 'role' as const,
      stack: job.stack,
    })),
  ].filter(({ stack }) => stack.some((tool) => tool.trim() !== ''));

  const names = new Map<string, string>();
  for (const { stack } of pieces) {
    for (const tool of stack)
      if (tool.trim() !== '' && !names.has(toKey(tool))) names.set(toKey(tool), tool.trim());
  }
  if (pieces.length < 2 || names.size < 2) return null;

  const rows = [...names].map(([key, tool]) => ({
    tool,
    marks: pieces.map(({ stack }) => stack.some((other) => toKey(other) === key)),
  }));
  const count = ({ marks }: DraftRow) => marks.filter(Boolean).length;
  return {
    columns: pieces.map(({ href, title, kind }) => ({ href, title, kind })),
    rows: rows.sort((one, other) => count(other) - count(one)).slice(0, MAX_ROWS),
  };
}
