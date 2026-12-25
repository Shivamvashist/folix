import { TEMPLATE_LIST } from './registry';
import type { CollectionId, TemplateDefinition } from './types';

export type TemplateCollection = {
  id: CollectionId;
  name: string;
  /** One line under the name in the gallery. */
  description: string;
  templates: readonly TemplateDefinition[];
};

const DETAILS: Record<CollectionId, Omit<TemplateCollection, 'id' | 'templates'>> = {
  quiet: { name: 'Quiet pages', description: 'Paper, type and space. Your words do the work.' },
  glance: { name: 'At a glance', description: 'Everything in one view. Look closer where you like.' },
  touch: { name: 'Made to touch', description: 'Things to drag, throw and open. Visitors tend to stay.' },
  worlds: { name: 'Small worlds', description: 'Soft, deep and a little bit alive.' },
  dark: { name: 'After dark', description: 'Darker, more cinematic, a little technical.' },
};

const ORDER: readonly CollectionId[] = ['quiet', 'glance', 'touch', 'worlds', 'dark'];

/** Every template, grouped. Each one is in exactly one collection. */
export const TEMPLATE_COLLECTIONS: readonly TemplateCollection[] = ORDER.map((id) => ({
  id,
  ...DETAILS[id],
  templates: TEMPLATE_LIST.filter((template) => template.collection === id),
}));
