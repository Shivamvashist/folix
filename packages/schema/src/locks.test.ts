import { describe, expect, it } from 'vitest';

import { aiText, type PortfolioContent, portfolioContentSchema, userText } from './content';
import { setText } from './edit';
import {
  describeField,
  getFieldLock,
  listAiTextFields,
  listLockedFields,
  setAllFieldLocks,
  setFieldLock,
} from './locks';
import { keepLockedFields } from './merge';
import { createDemoContent } from './starter';

const demo = () => createDemoContent();

describe('field locks', () => {
  it('reads the lock of AI text and null for anything else', () => {
    const content = setText(demo(), 'basics.headline', 'Mine now.');
    expect(getFieldLock(content, 'basics.headline')).toBe(true);
    expect(getFieldLock(content, 'basics.bio')).toBe(false);
    expect(getFieldLock(content, 'basics.name')).toBeNull();
  });

  it('unlocks without changing the text or who wrote it', () => {
    const locked = setText(demo(), 'projects.0.highlights.1', 'My own point.');
    const unlocked = setFieldLock(locked, 'projects.0.highlights.1', false);
    expect(unlocked.projects[0]?.highlights[1]).toEqual({
      text: 'My own point.',
      source: 'user',
      locked: false,
    });
    expect(portfolioContentSchema.safeParse(unlocked).success).toBe(true);
  });

  it('returns the same document when nothing changes', () => {
    const content = demo();
    expect(setFieldLock(content, 'basics.headline', false)).toBe(content);
  });

  it('refuses a path that is not AI-writable text', () => {
    expect(() => setFieldLock(demo(), 'basics.name', true)).toThrow();
  });

  it('locks and unlocks every field that has text, and skips empty ones', () => {
    const content: PortfolioContent = { ...demo(), basics: { ...demo().basics, bio: aiText('') } };
    const locked = setAllFieldLocks(content, true);
    expect(getFieldLock(locked, 'basics.bio')).toBe(false);
    expect(listLockedFields(locked).length).toBe(
      listAiTextFields(content).filter((field) => field.value.text.trim() !== '').length,
    );
    expect(listLockedFields(setAllFieldLocks(locked, false))).toEqual([]);
  });

  it('never lists section settings as fields', () => {
    expect(listAiTextFields(demo()).some((field) => field.path.startsWith('sections'))).toBe(false);
  });

  it('describes fields in words', () => {
    const content = demo();
    expect(describeField(content, 'basics.headline')).toMatchObject({
      group: 'Introduction',
      label: 'Headline',
    });
    expect(describeField(content, 'projects.0.highlights.1')).toMatchObject({
      group: 'Project: Rebuilding checkout for speed',
      label: 'Point 2',
    });
    expect(describeField(content, 'experience.1.highlights.0').group).toMatch(/^Role: /);
    expect(describeField(content, 'projects.0.subsections.0.body').label).toBe(
      content.projects[0]?.subsections[0]?.heading,
    );
  });
});

describe('keepLockedFields', () => {
  /** What a generator might return: every AI text rewritten. */
  function rewriteEverything(content: PortfolioContent): PortfolioContent {
    return JSON.parse(
      JSON.stringify(content, (_key, value: unknown) =>
        value && typeof value === 'object' && 'locked' in value ? aiText('NEW') : value,
      ),
    ) as PortfolioContent;
  }

  it('keeps locked fields byte for byte and lets unlocked ones change', () => {
    const previous = setText(demo(), 'basics.headline', 'Written by me.');
    const merged = keepLockedFields(previous, rewriteEverything(previous));
    expect(merged.basics.headline).toEqual(userText('Written by me.'));
    expect(merged.basics.bio.text).toBe('NEW');
  });

  it('matches projects by id, so a reorder cannot move a locked text', () => {
    const previous = setText(demo(), 'projects.1.title', 'My system');
    const next = rewriteEverything(previous);
    next.projects.reverse();
    const merged = keepLockedFields(previous, next);
    const project = merged.projects.find((item) => item.id === previous.projects[1]?.id);
    expect(project?.title).toEqual(userText('My system'));
    expect(merged.projects[0]?.title.text).toBe('NEW');
  });

  it('keeps a project the new content dropped when it holds a lock, and drops one that does not', () => {
    const previous = setText(demo(), 'projects.2.highlights.0', 'Keep this.');
    const next = rewriteEverything(previous);
    next.projects = next.projects.slice(0, 1);
    const merged = keepLockedFields(previous, next);
    expect(merged.projects.map((item) => item.id)).toEqual([
      previous.projects[0]?.id,
      previous.projects[2]?.id,
    ]);
    expect(merged.projects[1]?.highlights[0]).toEqual(userText('Keep this.'));
  });

  it('keeps a locked point even when the new list is shorter', () => {
    const previous = setText(demo(), 'projects.0.highlights.2', 'Third, mine.');
    const next = rewriteEverything(previous);
    const firstProject = next.projects[0];
    if (!firstProject) throw new Error('demo content has projects');
    firstProject.highlights = [aiText('Only one.')];
    const merged = keepLockedFields(previous, next);
    expect(merged.projects[0]?.highlights.map((item) => item.text)).toEqual([
      'Only one.',
      previous.projects[0]?.highlights[1]?.text,
      'Third, mine.',
    ]);
  });

  it('produces valid content', () => {
    const previous = setAllFieldLocks(demo(), true);
    expect(
      portfolioContentSchema.safeParse(keepLockedFields(previous, rewriteEverything(previous))).success,
    ).toBe(true);
  });
});
