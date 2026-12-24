import { createDemoContent, setText } from '@folix/schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createImportFlowStore } from './import-flow-store';

const KEY = 'folix:import:user-1:portfolio-1';
const source = { content: createDemoContent(), updatedAt: '2026-12-24T10:00:00.000Z' };
const create = (input = {}) =>
  createImportFlowStore({ userId: 'user-1', portfolioId: 'portfolio-1', source, ...input });

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
});

describe('import flow store', () => {
  it('restores edits, choices and the step after a refresh', async () => {
    const before = create().getState();
    before.edit((content) => setText(content, 'basics.role', 'Designer'));
    before.setTaken(['bio', 'projects:project-checkout'], false);
    before.setTaken(['bio'], true);
    before.setTemplate('pond');
    before.goTo('template');

    const after = create();
    await after.persist.rehydrate();
    expect(after.getState()).toMatchObject({
      phase: 'template',
      templateId: 'pond',
      leftOut: ['projects:project-checkout'],
      isTouched: true,
    });
    expect(after.getState().content.basics.role).toBe('Designer');
  });

  it('starts from the source again when the saved copy is damaged', async () => {
    sessionStorage.setItem(KEY, JSON.stringify({ version: 1, state: { phase: 'template', content: {} } }));
    const store = create();
    await store.persist.rehydrate();
    expect(store.getState()).toMatchObject({ phase: 'review', content: source.content, isTouched: false });
  });

  it('lets a template picked in the gallery win over an earlier pick', async () => {
    create().getState().setTemplate('pond');
    const store = create({ initialTemplateId: 'ink' });
    await store.persist.rehydrate();
    expect(store.getState().templateId).toBe('ink');
  });

  it('reads a newer source only when asked', () => {
    const store = create();
    store.getState().edit((content) => setText(content, 'basics.role', 'Designer'));
    const newer = {
      content: setText(createDemoContent(), 'basics.role', 'Architect'),
      updatedAt: '2026-12-24T11:00:00.000Z',
    };
    store.getState().keepCopy(newer);
    expect(store.getState().content.basics.role).toBe('Designer');
    expect(store.getState().sourceUpdatedAt).toBe(newer.updatedAt);
    store.getState().useSource(newer);
    expect(store.getState().content.basics.role).toBe('Architect');
    expect(store.getState().isTouched).toBe(false);
  });
});
