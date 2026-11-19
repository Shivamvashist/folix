import { DEFAULT_TEMPLATE_ID, TEMPLATE_IDS, type TemplateId } from '@folix/schema';

import { ConsoleTemplate } from './console/console';
import { FolioTemplate } from './folio/folio';
import type { TemplateDefinition } from './types';

/**
 * Every template, by id. Adding a template is a new folder, a new id in @folix/schema and
 * one entry here. Nothing else changes.
 */
export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  folio: {
    id: 'folio',
    name: 'Folio',
    description: 'Editorial and light. Reads like a magazine feature.',
    tone: 'light',
    Component: FolioTemplate,
  },
  console: {
    id: 'console',
    name: 'Console',
    description: 'Dark and technical. Reads like a terminal session.',
    tone: 'dark',
    Component: ConsoleTemplate,
  },
};

export const TEMPLATE_LIST: readonly TemplateDefinition[] = TEMPLATE_IDS.map((id) => TEMPLATES[id]);

/** The template for an id, or the default when a stored id is no longer known. */
export function getTemplate(templateId: string): TemplateDefinition {
  return TEMPLATES[templateId as TemplateId] ?? TEMPLATES[DEFAULT_TEMPLATE_ID];
}
