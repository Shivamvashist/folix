import { DEFAULT_TEMPLATE_ID, RELEASED_TEMPLATE_IDS, type TemplateId } from '@folix/schema';

import type { TemplateDefinition } from './types';

/**
 * What every template is called and how it feels, by id. None of their code is here, so a page that only
 * lists them stays light. Adding a template is a new folder, a new id in @folix/schema, one entry here,
 * an entry point of its own in package.json, and a line in the app's `live-template.tsx`, which loads
 * the code of one template at a time. The compiler reports whatever is missing.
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
  },
  console: {
    id: 'console',
    name: 'Console',
    description: 'Dark and technical. Reads like a terminal session.',
    tone: 'dark',
    collection: 'dark',
    mark: '>_',
    mood: { energy: 0.32, tech: 0.88 },
  },
  canvas: {
    id: 'canvas',
    name: 'Canvas',
    description: 'A working canvas. Visitors drag, zoom and fly between your frames.',
    tone: 'dark',
    collection: 'touch',
    mark: '+',
    mood: { energy: 0.86, tech: 0.46 },
  },
  index: {
    id: 'index',
    name: 'Index',
    description: 'Minimal and typographic. A catalogue of your work, one entry at a time.',
    tone: 'light',
    collection: 'quiet',
    mark: '01',
    mood: { energy: 0.3, tech: 0.58 },
  },
  reel: {
    id: 'reel',
    name: 'Reel',
    description: 'Your work as a film edit. Scrub the timeline or press play to watch it at reading pace.',
    tone: 'dark',
    collection: 'dark',
    mark: '00:',
    mood: { energy: 0.6, tech: 0.72 },
  },
  deck: {
    id: 'deck',
    name: 'Deck',
    description: 'A stack of paper cards on a table. Throw one aside to see the next, or spread them all.',
    tone: 'light',
    collection: 'touch',
    mark: '\u2660',
    mood: { energy: 0.78, tech: 0.14 },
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
  },
  loupe: {
    id: 'loupe',
    name: 'Loupe',
    description:
      'Your name in solid ink, until a glass passes over it: every letter is printed from your own work. Calm and large below.',
    tone: 'light',
    collection: 'glance',
    mark: '24x',
    mood: { energy: 0.14, tech: 0.76 },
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
  },
  unfold: {
    id: 'unfold',
    name: 'Unfold',
    description:
      'A pop-up book in 3D. Scrolling turns its pages, and every project stands up as a paper scene of its own.',
    tone: 'light',
    collection: 'touch',
    mark: '/\\',
    mood: { energy: 0.8, tech: 0.33 },
  },
  chord: {
    id: 'chord',
    name: 'Chord',
    description:
      'A concert poster you can play. Every tool is a string, every project is a chord, and one button plays your career.',
    tone: 'light',
    collection: 'glance',
    mark: '|||',
    mood: { energy: 0.93, tech: 0.6 },
  },
  kiln: {
    id: 'kiln',
    name: 'Kiln',
    description:
      'A potter\u2019s studio in 3D. Visitors shape a pot on the wheel, and find it glazed and fired further down. Every project is a finished piece.',
    tone: 'light',
    collection: 'worlds',
    mark: '\u222a',
    mood: { energy: 0.66, tech: 0.17 },
  },
  mantle: {
    id: 'mantle',
    name: 'Mantle',
    description:
      'An audience in a castle at night. A masked figure watches the visitor, puts on armour role by role, and shows each project as a forged seal.',
    tone: 'dark',
    collection: 'dark',
    mark: '\u2020',
    mood: { energy: 0.62, tech: 0.44 },
  },
};

/** Every released template. The ones held back are in `HELD_TEMPLATE_IDS` in @folix/schema. */
export const TEMPLATE_LIST: readonly TemplateDefinition[] = RELEASED_TEMPLATE_IDS.map((id) => TEMPLATES[id]);

/** The template for an id, or the default when a stored id is no longer known. */
export function getTemplate(templateId: string): TemplateDefinition {
  return TEMPLATES[templateId as TemplateId] ?? TEMPLATES[DEFAULT_TEMPLATE_ID];
}
