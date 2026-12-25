import { DEFAULT_TEMPLATE_ID, TEMPLATE_IDS, type TemplateId } from '@folix/schema';

import { AlcoveTemplate } from './alcove/alcove';
import { CameoTemplate } from './cameo/cameo';
import { CanvasTemplate } from './canvas/canvas';
import { ConsoleTemplate } from './console/console';
import { DeckTemplate } from './deck/deck';
import { FolioTemplate } from './folio/folio';
import { IndexTemplate } from './index-template/index-template';
import { InkTemplate } from './ink/ink';
import { LoupeTemplate } from './loupe/loupe';
import { NovaTemplate } from './nova/nova';
import { PondTemplate } from './pond/pond';
import { ReelTemplate } from './reel/reel';
import type { TemplateDefinition } from './types';
import { WeftTemplate } from './weft/weft';

/**
 * Every template, by id. Adding a template is a new folder, a new id in @folix/schema, one entry
 * here, and an entry point of its own in package.json, which the app's `public-template.tsx`
 * loads so that a visitor downloads one template and not all of them. The compiler reports
 * whatever is missing.
 */
export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  folio: {
    id: 'folio',
    name: 'Folio',
    description: 'Editorial and light. Reads like a magazine feature.',
    tone: 'light',
    collection: 'quiet',
    mark: 'Aa',
    mood: { energy: 0.1, tech: 0.3 },
    Component: FolioTemplate,
  },
  console: {
    id: 'console',
    name: 'Console',
    description: 'Dark and technical. Reads like a terminal session.',
    tone: 'dark',
    collection: 'dark',
    mark: '>_',
    mood: { energy: 0.32, tech: 0.88 },
    Component: ConsoleTemplate,
  },
  canvas: {
    id: 'canvas',
    name: 'Canvas',
    description: 'A working canvas. Visitors drag, zoom and fly between your frames.',
    tone: 'dark',
    collection: 'touch',
    mark: '+',
    mood: { energy: 0.86, tech: 0.46 },
    Component: CanvasTemplate,
  },
  index: {
    id: 'index',
    name: 'Index',
    description: 'Minimal and typographic. A catalogue of your work, one entry at a time.',
    tone: 'light',
    collection: 'quiet',
    mark: '01',
    mood: { energy: 0.3, tech: 0.58 },
    Component: IndexTemplate,
  },
  reel: {
    id: 'reel',
    name: 'Reel',
    description: 'Your work as a film edit. Scrub the timeline or press play to watch it at reading pace.',
    tone: 'dark',
    collection: 'dark',
    mark: '00:',
    mood: { energy: 0.6, tech: 0.72 },
    Component: ReelTemplate,
  },
  deck: {
    id: 'deck',
    name: 'Deck',
    description: 'A stack of paper cards on a table. Throw one aside to see the next, or spread them all.',
    tone: 'light',
    collection: 'touch',
    mark: '\u2660',
    mood: { energy: 0.78, tech: 0.14 },
    Component: DeckTemplate,
  },
  ink: {
    id: 'ink',
    name: 'Ink',
    description:
      'One quiet page of warm paper. Small touches: an ink cursor, a signed name, a margin to doodle in.',
    tone: 'light',
    collection: 'quiet',
    mark: 'i.',
    mood: { energy: 0.36, tech: 0.12 },
    Component: InkTemplate,
  },
  nova: {
    id: 'nova',
    name: 'Nova',
    description:
      'Your career as a long exposure of the night sky: a line for every role and project, turning around one star. It ends at dawn.',
    tone: 'dark',
    collection: 'dark',
    mark: '\u2726',
    mood: { energy: 0.45, tech: 0.52 },
    Component: NovaTemplate,
  },
  alcove: {
    id: 'alcove',
    name: 'Alcove',
    description:
      'A chalk wall in daylight. Projects sit in carved niches, visitors can move the sun, and a pebble named Pip keeps watch.',
    tone: 'light',
    collection: 'worlds',
    mark: '\u2229',
    mood: { energy: 0.58, tech: 0.38 },
    Component: AlcoveTemplate,
  },
  pond: {
    id: 'pond',
    name: 'Pond',
    description:
      'Words afloat on still water, with koi underneath to feed. Projects are lily pads, roles are stepping stones.',
    tone: 'light',
    collection: 'worlds',
    mark: '~',
    mood: { energy: 0.57, tech: 0.06 },
    Component: PondTemplate,
  },
  loupe: {
    id: 'loupe',
    name: 'Loupe',
    description:
      'Everything you have done on one sheet of microfilm, with a glass to read it by. The full text runs alongside.',
    tone: 'light',
    collection: 'glance',
    mark: '24x',
    mood: { energy: 0.14, tech: 0.76 },
    Component: LoupeTemplate,
  },
  weft: {
    id: 'weft',
    name: 'Weft',
    description:
      'Your name woven into cloth that gives under a hand. Every project is a fabric made from its own tools.',
    tone: 'light',
    collection: 'glance',
    mark: '#',
    mood: { energy: 0.44, tech: 0.27 },
    Component: WeftTemplate,
  },
  cameo: {
    id: 'cameo',
    name: 'Cameo',
    description:
      'A character you choose says hello for you, then turns up all over the page. Bold type, stacked projects, small doodles.',
    tone: 'dark',
    collection: 'worlds',
    mark: 'Hi',
    mood: { energy: 0.72, tech: 0.3 },
    Component: CameoTemplate,
  },
};

export const TEMPLATE_LIST: readonly TemplateDefinition[] = TEMPLATE_IDS.map((id) => TEMPLATES[id]);

/** The template for an id, or the default when a stored id is no longer known. */
export function getTemplate(templateId: string): TemplateDefinition {
  return TEMPLATES[templateId as TemplateId] ?? TEMPLATES[DEFAULT_TEMPLATE_ID];
}
