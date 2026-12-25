// Public API of @folix/templates: portfolio templates, accents and the registry.
export { ACCENTS } from './accents';
export { AVATAR_NAMES, getAvatarUrl } from './cameo/avatars';
export { TEMPLATE_COLLECTIONS, type TemplateCollection } from './collections';
export { BODY_FONTS, HEADING_FONTS } from './fonts';
export { getTemplate, TEMPLATE_LIST, TEMPLATES } from './registry';
export {
  type ClipPlan as ReelClipPlan,
  planReel,
  WORDS_PER_SECOND as REEL_WORDS_PER_SECOND,
} from './reel/plan';
export { STATIC_UI } from './static-ui';
export type {
  AddItemProps,
  CollectionId,
  ItemActionsProps,
  TemplateDefinition,
  TemplateProps,
  TemplateUi,
  TextProps,
  TextTag,
} from './types';
