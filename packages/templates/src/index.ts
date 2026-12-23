// Public API of @folix/templates: portfolio templates, accents and the registry.
export { ACCENTS } from './accents';
export { getTemplate, TEMPLATE_LIST, TEMPLATES } from './registry';
export {
  type ClipPlan as ReelClipPlan,
  planReel,
  WORDS_PER_SECOND as REEL_WORDS_PER_SECOND,
} from './reel/plan';
export { STATIC_UI } from './static-ui';
export type {
  AddItemProps,
  ItemActionsProps,
  TemplateDefinition,
  TemplateProps,
  TemplateUi,
  TextProps,
  TextTag,
} from './types';
