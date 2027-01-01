import { HELD_TEMPLATE_IDS, isPremiumTemplate, RELEASED_TEMPLATE_IDS, type TemplateId } from '@folix/schema';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@folix/db', () => ({ listOffTemplates: vi.fn() }));
vi.mock('@/server/db', () => ({ db: {} }));

const { toPublishable } = await import('./template-availability');
const publish = (templateId: TemplateId, off: TemplateId[], isPremium = false) =>
  toPublishable({ templateId }, off, isPremium).templateId;

describe('toPublishable', () => {
  it('never puts a premium template that is off live without a pass, where it would show up later', () => {
    expect(publish('nova', ['nova'])).toBe('ink');
    expect(publish('nova', ['nova'], true)).toBe('nova');
  });

  it('does the same for a template that nobody can pick yet', () => {
    for (const id of HELD_TEMPLATE_IDS) expect(publish(id, [id])).toBe('ink');
  });

  it('keeps a free choice while it is off, and a premium one that is on for the check of the pass', () => {
    const free = RELEASED_TEMPLATE_IDS.filter((id) => id !== 'ink' && !isPremiumTemplate(id));
    expect(free.length).toBeGreaterThan(0);
    for (const id of free) expect(publish(id, [id])).toBe(id);
    expect(publish('nova', [])).toBe('nova');
  });
});
