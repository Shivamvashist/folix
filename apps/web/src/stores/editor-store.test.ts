import { createDemoContent, setText } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { createEditorStore } from './editor-store';

const createStore = () =>
  createEditorStore({ content: createDemoContent(), templateId: 'folio', theme: { accent: 'lime' } });
const typeName = (store: ReturnType<typeof createStore>, name: string) =>
  store.getState().type('basics.name', (content) => setText(content, 'basics.name', name));
const nameOf = (store: ReturnType<typeof createStore>) => store.getState().document.content.basics.name;

describe('the editor store', () => {
  it('takes back everything typed into a field in one step', () => {
    const store = createStore();
    const before = nameOf(store);
    for (const name of ['S', 'Sh', 'Shiv']) typeName(store, name);
    expect(nameOf(store)).toBe('Shiv');
    store.getState().undo();
    expect(nameOf(store)).toBe(before);
    store.getState().redo();
    expect(nameOf(store)).toBe('Shiv');
  });

  it('starts a new step after a pause in typing', () => {
    const store = createStore();
    typeName(store, 'One');
    store.getState().endTyping('basics.name', { keep: true });
    typeName(store, 'Two');
    store.getState().undo();
    expect(nameOf(store)).toBe('One');
  });

  it('puts back what was there when typing is given up', () => {
    const store = createStore();
    const before = store.getState().document;
    typeName(store, 'Never mind');
    store.getState().endTyping('basics.name', { keep: false });
    expect(store.getState().document).toBe(before);
    expect(store.getState().past).toEqual([]);
  });

  it('does not count the same choice as a change', () => {
    const store = createStore();
    store.getState().setTheme({ accent: 'lime' });
    store.getState().setTemplate('folio');
    expect(store.getState().past).toEqual([]);
  });

  it('leaves no way back to a template that was switched off', () => {
    const store = createStore();
    store.getState().setTemplate('kiln');
    store.getState().setTheme({ accent: 'violet' });
    store.getState().undo();
    store.getState().dropTemplates(['kiln']);
    const ids = () => [...store.getState().past, store.getState().document, ...store.getState().future];
    expect(ids().map((page) => page.templateId)).toEqual(['folio', 'ink', 'ink']);
    const { document } = store.getState();
    store.getState().dropTemplates(['nova']);
    expect(store.getState().document).toBe(document);
  });

  it('knows the live page again when an edit is undone', () => {
    const start = { content: createDemoContent(), templateId: 'folio', theme: { accent: 'lime' } } as const;
    const store = createEditorStore(start, { slug: 'shivam', isUpToDate: true });
    const isLive = () => store.getState().document === store.getState().liveDocument;
    expect(isLive()).toBe(true);
    typeName(store, 'Someone');
    expect(isLive()).toBe(false);
    store.getState().undo();
    expect(isLive()).toBe(true);
    store.getState().redo();
    store.getState().setLive('shivam', store.getState().document);
    expect(isLive()).toBe(true);
  });
});
