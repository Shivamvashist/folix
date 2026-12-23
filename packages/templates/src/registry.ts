import { DEFAULT_TEMPLATE_ID, TEMPLATE_IDS, type TemplateId } from '@folix/schema';

import { CanvasTemplate } from './canvas/canvas';
import { ConsoleTemplate } from './console/console';
import { DeckTemplate } from './deck/deck';
import { FolioTemplate } from './folio/folio';
import { IndexTemplate } from './index-template/index-template';
import { InkTemplate } from './ink/ink';
import { NovaTemplate } from './nova/nova';
import { ReelTemplate } from './reel/reel';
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
  canvas: {
    id: 'canvas',
    name: 'Canvas',
    description: 'A working canvas. Visitors drag, zoom and fly between your frames.',
    tone: 'dark',
    Component: CanvasTemplate,
  },
  index: {
    id: 'index',
    name: 'Index',
    description: 'Minimal and typographic. A catalogue of your work, one entry at a time.',
    tone: 'light',
    Component: IndexTemplate,
  },
  reel: {
    id: 'reel',
    name: 'Reel',
    description: 'Your work as a film edit. Scrub the timeline or press play to watch it at reading pace.',
    tone: 'dark',
    Component: ReelTemplate,
  },
  deck: {
    id: 'deck',
    name: 'Deck',
    description: 'A stack of paper cards on a table. Throw one aside to see the next, or spread them all.',
    tone: 'light',
    Component: DeckTemplate,
  },
  ink: {
    id: 'ink',
    name: 'Ink',
    description:
      'One quiet page of warm paper. Small touches: an ink cursor, a signed name, a margin to doodle in.',
    tone: 'light',
    Component: InkTemplate,
  },
  nova: {
    id: 'nova',
    name: 'Nova',
    description:
      'A mission console in deep space. Glass HUD panels, a skills radar and holographic project debriefs.',
    tone: 'dark',
    Component: NovaTemplate,
  },
};

export const TEMPLATE_LIST: readonly TemplateDefinition[] = TEMPLATE_IDS.map((id) => TEMPLATES[id]);

/** The template for an id, or the default when a stored id is no longer known. */
export function getTemplate(templateId: string): TemplateDefinition {
  return TEMPLATES[templateId as TemplateId] ?? TEMPLATES[DEFAULT_TEMPLATE_ID];
}
