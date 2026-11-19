// Public API of @folix/schema. Other packages import from here, never from files inside.
export {
  aiText,
  CONTENT_VERSION,
  DEFAULT_STACK_LABEL,
  LIST_LIMITS,
  portfolioContentSchema,
  SECTION_IDS,
  TEXT_LIMITS,
  toSafeUrl,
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
  createEmptyExperience,
  createEmptyProject,
  getMissingRequiredFields,
  intakeAnswersSchema,
  isOutcomeVague,
  normalizeWebAddress,
  REQUIRED_INTAKE_FIELDS,
  type IntakeAnswers,
  type IntakeExperience,
  type IntakeProject,
  type RequiredIntakeField,
} from './intake';
export { MAX_PORTFOLIOS_PER_USER, SLUG_HOLD_DAYS, SLUG_MAX_LENGTH, SLUG_MIN_LENGTH } from './limits';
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
  ACCENT_IDS,
  DEFAULT_TEMPLATE_ID,
  DEFAULT_THEME,
  TEMPLATE_IDS,
  templateIdSchema,
  themeSchema,
  type AccentId,
  type TemplateId,
  type Theme,
} from './theme';
