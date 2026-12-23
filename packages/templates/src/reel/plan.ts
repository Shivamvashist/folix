import { DEFAULT_REEL_PACE, type PortfolioContent, type ReelPace, type Theme } from '@folix/schema';

import { getVisibleSections, toAnchorId, toIndexLabel } from '../parts';
import { toWave, type TrackId } from './clips';

/**
 * Which clips a portfolio becomes, in the owner's section order, and how long each lasts.
 *
 * A clip on automatic timing lasts as long as its text takes to read at the chosen pace, plus
 * two seconds to take in the layout, kept between 4 and 24 seconds. The owner can instead set
 * any clip to a fixed length (3 to 60 seconds). The editor's timing panel reads the same plan,
 * so what it shows is exactly what plays.
 */

export type ClipSource =
  | { kind: 'intro' }
  | { kind: 'project'; index: number }
  | { kind: 'role'; index: number }
  | { kind: 'skills' }
  | { kind: 'education' }
  | { kind: 'contact' };

export type ClipPlan = {
  id: string;
  track: TrackId;
  label: string;
  kind: string;
  source: ClipSource;
  wave: number[];
  /** What automatic timing gives this clip at the current pace. */
  autoSeconds: number;
  /** What it actually plays for. */
  duration: number;
  isCustom: boolean;
};

/** Reading speed for each pace, in words a second (natural is about 200 words a minute). */
export const WORDS_PER_SECOND: Record<ReelPace, number> = { relaxed: 2.6, natural: 3.4, brisk: 4.6 };
const SETTLE_SECONDS = 2;
const AUTO_MIN = 4;
const AUTO_MAX = 24;

export function readingSeconds(pace: ReelPace, texts: string[]): number {
  const words = texts.join(' ').split(/\s+/).filter(Boolean).length;
  const seconds = Math.round(words / WORDS_PER_SECOND[pace]) + SETTLE_SECONDS;
  return Math.min(AUTO_MAX, Math.max(AUTO_MIN, seconds));
}

type Draft = Omit<ClipPlan, 'autoSeconds' | 'duration' | 'isCustom'> & { texts: string[] };

function isVisible(content: PortfolioContent, id: string): boolean {
  return content.sections.some((section) => section.id === id && section.isVisible);
}

function draftClips(content: PortfolioContent): Draft[] {
  const { basics } = content;
  const drafts: Draft[] = [
    {
      id: 'intro',
      track: 'story',
      label: 'Title card',
      kind: 'Title card',
      source: { kind: 'intro' },
      wave: [],
      texts: [basics.headline.text, isVisible(content, 'about') ? basics.bio.text : ''],
    },
  ];
  for (const sectionId of getVisibleSections(content)) {
    if (sectionId === 'projects') {
      content.projects.forEach((project, index) => {
        drafts.push({
          id: toAnchorId('work', project.id),
          track: 'work',
          label: project.title.text.trim() || 'Untitled project',
          kind: `Project ${toIndexLabel(index)}`,
          source: { kind: 'project', index },
          wave: [],
          texts: [
            project.title.text,
            ...project.highlights.map((point) => point.text),
            ...project.subsections.map((sub) => `${sub.heading} ${sub.body.text}`),
          ],
        });
      });
    } else if (sectionId === 'experience') {
      content.experience.forEach((job, index) => {
        drafts.push({
          id: toAnchorId('role', job.id),
          track: 'roles',
          label: [job.role.trim() || 'Role', job.company.trim()].filter(Boolean).join(', '),
          kind: `Role ${toIndexLabel(index)}`,
          source: { kind: 'role', index },
          wave: [],
          texts: [job.role, job.company, ...job.highlights.map((point) => point.text)],
        });
      });
    } else if (sectionId === 'skills') {
      const items = content.skills.flatMap((group) => [group.group, ...group.items]);
      drafts.push({
        id: 'skills',
        track: 'skills',
        label: 'Skills',
        kind: 'The mix',
        source: { kind: 'skills' },
        wave: toWave(items.length > 0 ? items.slice(0, 64) : ['skills']),
        texts: items,
      });
    } else if (sectionId === 'education') {
      drafts.push({
        id: 'education',
        track: 'story',
        label: 'Education',
        kind: 'Training',
        source: { kind: 'education' },
        wave: [],
        texts: content.education.map((item) => `${item.qualification} ${item.school}`),
      });
    } else if (sectionId === 'contact') {
      drafts.push({
        id: 'contact',
        track: 'story',
        label: 'Contact',
        kind: 'End card',
        source: { kind: 'contact' },
        wave: [],
        texts: [content.contact.invitation],
      });
    }
  }
  return drafts;
}

export function planReel(content: PortfolioContent, theme: Theme): ClipPlan[] {
  const pace = theme.reel?.pace ?? DEFAULT_REEL_PACE;
  const custom = theme.reel?.seconds ?? {};
  return draftClips(content).map(({ texts, ...clip }) => {
    const autoSeconds = readingSeconds(pace, texts);
    const own = custom[clip.id];
    return { ...clip, autoSeconds, duration: own ?? autoSeconds, isCustom: own !== undefined };
  });
}
