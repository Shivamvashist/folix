import type { PortfolioContent, SectionId } from '@folix/schema';

import { getVisibleSections, toAnchorId } from '../parts';
import { readYears } from '../years';

/** What is printed on the two pages a scene stands on. */
export type Ground = 'meadow' | 'paved' | 'water' | 'sky';

export type Tower = { name: string; years: number };

/** What stands on two pages. Plain data: it is cut from paper in the browser, by `scenes.ts`. */
export type Subject =
  | { kind: 'name'; name: string }
  | { kind: 'project'; index: number; title: string; points: number }
  | { kind: 'street'; towers: Tower[] }
  | { kind: 'garden'; groups: string[][] }
  | { kind: 'school'; count: number }
  | { kind: 'letter' };

/** Two facing pages of the book. */
export type Spread = {
  /** The id of the element in the text that goes with these pages. */
  id: string;
  ground: Ground;
  subject: Subject;
};

/** The grounds of the scenes of projects, in the order the scenes come in. */
const PROJECT_GROUNDS: readonly Ground[] = ['paved', 'meadow', 'sky', 'meadow', 'water'];

/** The id of the opening, where the name stands. */
export const OPENING = 'top';

export type Chapter = Exclude<SectionId, 'about'>;

/** The text of the book in the order it is read. About is part of the opening, so it has no pages of its own. */
export const getChapters = (content: PortfolioContent): Chapter[] =>
  getVisibleSections(content).filter((id) => id !== 'about');

/** The pages of the book: the opening, one spread for every project, and one for every other section. */
export function getSpreads(content: PortfolioContent): Spread[] {
  const name = content.basics.name.trim() || 'Hello';
  const chapters = getChapters(content).flatMap((chapter): Spread[] => {
    switch (chapter) {
      case 'projects':
        return content.projects.map((project, index) => ({
          id: toAnchorId('work', project.id),
          ground: PROJECT_GROUNDS[index % PROJECT_GROUNDS.length] ?? 'paved',
          subject: {
            kind: 'project',
            index,
            title: project.title.text.trim(),
            points: project.highlights.length,
          },
        }));
      case 'experience':
        return [{ id: chapter, ground: 'paved', subject: { kind: 'street', towers: getTowers(content) } }];
      case 'skills': {
        const groups = content.skills.map(({ items }) => items.filter((item) => item.trim() !== ''));
        return [{ id: chapter, ground: 'meadow', subject: { kind: 'garden', groups } }];
      }
      case 'education':
        return [
          { id: chapter, ground: 'meadow', subject: { kind: 'school', count: content.education.length } },
        ];
      case 'contact':
        return [{ id: chapter, ground: 'sky', subject: { kind: 'letter' } }];
    }
  });
  return [{ id: OPENING, ground: 'meadow', subject: { kind: 'name', name } }, ...chapters];
}

/** A house for each role, as many floors high as the years it lasted. One floor where no years are given. */
function getTowers(content: PortfolioContent): Tower[] {
  const spans = readYears(content)?.spans ?? [];
  return content.experience.map((role) => {
    const span = spans.find(({ targetId }) => targetId === toAnchorId('role', role.id));
    return { name: role.company.trim() || role.role.trim(), years: span ? span.end - span.start : 1 };
  });
}
