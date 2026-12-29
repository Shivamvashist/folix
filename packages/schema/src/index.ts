// Public API of @folix/schema. Other packages import from here, never from files inside.
export { normalizeWebAddress, toImportUrl } from './url';
export { toSafeUrl } from './safe-url';
export { cleanText, clip, splitItems, tidy } from './text';
export {
  aiText,
  CONTENT_VERSION,
  DEFAULT_STACK_LABEL,
  LIST_LIMITS,
  portfolioContentSchema,
  SECTION_IDS,
  TEXT_LIMITS,
  userText,
  type AiText,
  type Education,
  type Experience,
  type Link,
  type PortfolioContent,
  type Project,
  type Section,
  type SectionId,
  type SkillGroup,
  type Subsection,
} from './content';
export { parsePortfolioContent, type ContentParseResult } from './migrate';
export {
  addItem,
  canAddItem,
  moveItem,
  moveSection,
  getTextProblem,
  readText,
  removeItem,
  setSectionVisibility,
  setShowEmail,
  setText,
  type ContentPath,
  type ListKind,
} from './edit';
export {
  buildContentFromAnswers,
  createEmptyAnswers,
  createEmptyEducation,
  createEmptyExperience,
  createEmptyProject,
  getAnswerLimit,
  getMissingRequiredFields,
  intakeAnswersSchema,
  isOutcomeVague,
  REQUIRED_INTAKE_FIELDS,
  type IntakeAnswers,
  type IntakeExperience,
  type IntakeProject,
  type RequiredIntakeField,
} from './intake';
export {
  applyImport,
  countImportable,
  createImportDraft,
  getImportItems,
  getImportKey,
  getMissingBasics,
  hasImportableContent,
  IMPORT_BIO_KEY,
  IMPORT_LISTS,
  readPoints,
  setPoints,
  splitPoints,
  type ImportCounts,
  type ImportDraft,
  type ImportKey,
  type ImportList,
} from './import';
export {
  describeField,
  getFieldLock,
  listAiTextFields,
  listLockedFields,
  setAllFieldLocks,
  setFieldLock,
  type AiTextField,
  type LockedField,
} from './locks';
export { keepLockedFields } from './merge';
export { messageInputSchema, type MessageInput } from './message';
export {
  findMessageErrors,
  MESSAGE_LIMITS,
  MESSAGE_STATUSES,
  MESSAGE_VIEWS,
  type MessageDraft,
  type MessageErrors,
  type MessageField,
  type MessageStatus,
  type MessageView,
} from './message-rules';
export {
  MAX_PORTFOLIOS_PER_USER,
  SLUG_CHANGE_WINDOW_DAYS,
  SLUG_CHANGES_PER_WINDOW,
  SLUG_RELEASES_PER_WINDOW,
  SLUG_HOLD_DAYS,
  SLUG_MAX_LENGTH,
  SLUG_MIN_LENGTH,
} from './limits';
export { toPublicContent, type PublicContent } from './public';
export {
  RESERVED_SLUGS,
  SLUG_PATTERN,
  getSlugIssue,
  isReservedSlug,
  normalizeSlug,
  slugSchema,
  type Slug,
  type SlugIssue,
} from './slug';
export { createDemoContent, createStarterContent } from './starter';
export {
  DEFAULT_THEME,
  fontChoiceSchema,
  reelTimingSchema,
  templateIdSchema,
  themeSchema,
  type FontChoice,
  type ReelTiming,
  type Theme,
} from './theme';
export {
  ACCENT_IDS,
  AVATAR_IDS,
  DEFAULT_AVATAR_ID,
  DEMO_AVATAR_ID,
  DEFAULT_REEL_PACE,
  DEFAULT_TEMPLATE_ID,
  BODY_FONT_IDS,
  HEADING_FONT_IDS,
  REEL_CLIP_SECONDS,
  REEL_PACES,
  TEMPLATE_IDS,
  type AccentId,
  type AvatarId,
  type BodyFontId,
  type HeadingFontId,
  type ReelPace,
  type TemplateId,
} from './theme-options';
