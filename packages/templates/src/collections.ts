import type { TemplateId } from '@folix/schema';

import { TEMPLATE_LIST } from './registry';
import type { CollectionId, TemplateDefinition } from './types';

export type TemplateCollection = {
  id: CollectionId;
  name: string;
  /** One line under the name in the gallery. */
  description: string;
  templates: readonly TemplateDefinition[];
};

type Details = Omit<TemplateCollection, 'id' | 'templates'> & {
  /** Shown first, and larger in the gallery. */
  lead: TemplateId;
};

const DETAILS: Record<CollectionId, Details> = {
  quiet: { name: 'Quiet pages', description: 'Paper, type and space. Your words do the work.', lead: 'ink' },
  glance: {
    name: 'At a glance',
    description: 'Everything in one view. Look closer where you like.',
    lead: 'loupe',
  },
  touch: {
    name: 'Made to touch',
    description: 'Things to drag, throw and open. Visitors tend to stay.',
    lead: 'canvas',
  },
  worlds: { name: 'Small worlds', description: 'Soft, deep and a little bit alive.', lead: 'alcove' },
  dark: { name: 'After dark', description: 'Darker, more cinematic, a little technical.', lead: 'nova' },
};

const ORDER: readonly CollectionId[] = ['quiet', 'glance', 'touch', 'worlds', 'dark'];

/** Every released template, grouped. Each one is in exactly one collection. */
export const TEMPLATE_COLLECTIONS: readonly TemplateCollection[] = ORDER.map((id) => {
  const { lead, ...details } = DETAILS[id];
  const templates = TEMPLATE_LIST.filter((template) => template.collection === id);
  return {
    id,
    ...details,
    templates: [
      ...templates.filter((template) => template.id === lead),
      ...templates.filter((template) => template.id !== lead),
    ],
  };
});
