import { type ImportList, LIST_LIMITS, type PortfolioContent, TEXT_LIMITS } from '@folix/schema';

import type { ImportFieldSpec } from '@/components/intake/import/import-field';

/** How one entry reads in the review, and which of its fields can be changed there. */
export type EntryDescription = { title: string; detail: string; fields: ImportFieldSpec[] };

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Points with something in them, in words. A new entry starts with one blank point. */
function countPoints(points: readonly { text: string }[]): string {
  const filled = points.filter((point) => point.text.trim() !== '').length;
  return filled > 0 ? plural(filled, 'point') : '';
}

function join(parts: readonly string[]): string {
  return parts.filter((part) => part.trim() !== '').join(' · ');
}

const describers: Record<
  ImportList,
  (content: PortfolioContent, index: number, path: string) => EntryDescription | null
> = {
  projects: (content, index, path) => {
    const project = content.projects[index];
    if (!project) return null;
    return {
      title: project.title.text.trim() || 'Untitled project',
      detail: join([
        project.year,
        countPoints(project.highlights),
        project.subsections.length > 0 ? plural(project.subsections.length, 'story part') : '',
        project.stack.join(', '),
      ]),
      fields: [
        { path: `${path}.title`, label: 'Project name' },
        { path: `${path}.role`, label: 'Your role' },
        { path: `${path}.year`, label: 'Year', limit: 20 },
        { path: `${path}.url`, label: 'Link', kind: 'url' },
        {
          path: `${path}.stack`,
          label: `${project.stackLabel || 'Stack'}, separated by commas`,
          kind: 'items',
          limit: LIST_LIMITS.stack,
        },
        { path: `${path}.highlights`, label: 'What you did, one point per line', kind: 'points' },
        ...project.subsections.flatMap((part, partIndex): ImportFieldSpec[] => [
          {
            path: `${path}.subsections.${partIndex}.body`,
            label: part.heading.trim() || `Story part ${partIndex + 1}`,
            kind: 'long',
            limit: TEXT_LIMITS.paragraph,
          },
        ]),
      ],
    };
  },
  experience: (content, index, path) => {
    const job = content.experience[index];
    if (!job) return null;
    return {
      title: join([job.role, job.company]) || 'Untitled role',
      detail: join([job.period, countPoints(job.highlights), job.stack.join(', ')]),
      fields: [
        { path: `${path}.role`, label: 'Role' },
        { path: `${path}.company`, label: 'Company' },
        { path: `${path}.period`, label: 'When' },
        {
          path: `${path}.stack`,
          label: `${job.stackLabel || 'Stack'}, separated by commas`,
          kind: 'items',
          limit: LIST_LIMITS.stack,
        },
        { path: `${path}.highlights`, label: 'What you did, one point per line', kind: 'points' },
      ],
    };
  },
  skills: (content, index, path) => {
    const group = content.skills[index];
    if (!group) return null;
    return {
      title: group.group.trim() || 'Skills',
      detail: group.items.join(', ') || 'Add a skill to bring this group along',
      fields: [
        { path: `${path}.group`, label: 'Group name' },
        {
          path: `${path}.items`,
          label: 'Skills, separated by commas',
          kind: 'items',
          limit: LIST_LIMITS.skillItems,
        },
      ],
    };
  },
  education: (content, index, path) => {
    const item = content.education[index];
    if (!item) return null;
    return {
      title: join([item.qualification, item.school]) || 'Untitled',
      detail: item.period,
      fields: [
        { path: `${path}.qualification`, label: 'Qualification' },
        { path: `${path}.school`, label: 'School' },
        { path: `${path}.period`, label: 'When' },
      ],
    };
  },
  links: (content, index, path) => {
    const link = content.basics.links[index];
    if (!link) return null;
    return {
      title: link.label.trim() || 'Link',
      detail:
        link.url.replace(/^(https?:\/\/(www\.)?|mailto:)/, '').replace(/\/$/, '') ||
        'Add an address to bring this link along',
      fields: [
        { path: `${path}.label`, label: 'Name' },
        { path: `${path}.url`, label: 'Address', kind: 'url' },
      ],
    };
  },
};

/** The path of a list inside the content. */
export function getListPath(list: ImportList): string {
  return list === 'links' ? 'basics.links' : list;
}

export function describeEntry(
  content: PortfolioContent,
  list: ImportList,
  index: number,
): EntryDescription | null {
  return describers[list](content, index, `${getListPath(list)}.${index}`);
}
