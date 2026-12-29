import { z } from 'zod';

import { SAFE_URL_PATTERN } from './safe-url';
import { textSchema } from './text';

/**
 * The shape of a portfolio's content. One document, stored as JSONB, read and written by
 * the editor, the templates and (from Milestone 3) the AI. Every string has a maximum
 * length so one runaway field cannot break a template.
 */

export const CONTENT_VERSION = 2;

export const TEXT_LIMITS = {
  name: 80,
  short: 120,
  line: 240,
  paragraph: 900,
  url: 400,
  /** One skill or one tool in a stack line. */
  listItem: 40,
} as const;

/**
 * Every AI-writable text field. A user edit sets `source: 'user'` and `locked: true`, and a
 * locked field is never changed by regeneration (docs/rules/05-ai.md).
 */
export function aiTextSchema(maxLength: number) {
  return z.strictObject({
    text: textSchema(maxLength),
    source: z.enum(['ai', 'user']),
    locked: z.boolean(),
  });
}

export type AiText = { text: string; source: 'ai' | 'user'; locked: boolean };

/** A link target. Only http, https and mailto are allowed, or empty while the user is still typing. */
const urlSchema = z
  .string()
  .max(TEXT_LIMITS.url)
  .refine((value) => value === '' || SAFE_URL_PATTERN.test(value), 'Use a link starting with https://');

const idSchema = z.string().min(1).max(40);

const linkSchema = z.strictObject({
  id: idSchema,
  label: textSchema(TEXT_LIMITS.short),
  url: urlSchema,
});

/** The default name of the stack line. The owner can rename it ("Tools", "Built with"). */
export const DEFAULT_STACK_LABEL = 'Stack';

export const LIST_LIMITS = {
  highlights: 8,
  subsections: 6,
  stack: 12,
  skillItems: 20,
} as const;

/** The tools line that sits under a project or role title. Its label is editable. */
const stackFields = {
  stackLabel: textSchema(40),
  stack: z.array(textSchema(TEXT_LIMITS.listItem)).max(LIST_LIMITS.stack),
};

const experienceSchema = z.strictObject({
  id: idSchema,
  company: textSchema(TEXT_LIMITS.short),
  role: textSchema(TEXT_LIMITS.short),
  /** Free text, such as "2022 to now". */
  period: textSchema(TEXT_LIMITS.short),
  ...stackFields,
  highlights: z.array(aiTextSchema(TEXT_LIMITS.line)).max(LIST_LIMITS.highlights),
});

/** A section the owner adds to a project and names themselves, such as "The problem" or "What I learned". */
const subsectionSchema = z.strictObject({
  id: idSchema,
  heading: textSchema(TEXT_LIMITS.short),
  body: aiTextSchema(TEXT_LIMITS.paragraph),
});

/**
 * A project: a title, the stack line under it, then pointers. Subsections are optional, for
 * a project that deserves the longer story.
 */
const projectSchema = z.strictObject({
  id: idSchema,
  title: aiTextSchema(TEXT_LIMITS.short),
  role: textSchema(TEXT_LIMITS.short),
  year: textSchema(20),
  ...stackFields,
  highlights: z.array(aiTextSchema(TEXT_LIMITS.line)).max(LIST_LIMITS.highlights),
  subsections: z.array(subsectionSchema).max(LIST_LIMITS.subsections),
  url: urlSchema,
});

const skillGroupSchema = z.strictObject({
  id: idSchema,
  group: textSchema(TEXT_LIMITS.short),
  items: z.array(textSchema(TEXT_LIMITS.listItem)).max(LIST_LIMITS.skillItems),
});

const educationSchema = z.strictObject({
  id: idSchema,
  school: textSchema(TEXT_LIMITS.short),
  qualification: textSchema(TEXT_LIMITS.short),
  period: textSchema(TEXT_LIMITS.short),
});

export const SECTION_IDS = ['about', 'projects', 'experience', 'skills', 'education', 'contact'] as const;
export type SectionId = (typeof SECTION_IDS)[number];

const sectionSchema = z.strictObject({
  id: z.enum(SECTION_IDS),
  isVisible: z.boolean(),
});

export const portfolioContentSchema = z.strictObject({
  version: z.literal(CONTENT_VERSION),
  basics: z.strictObject({
    name: textSchema(TEXT_LIMITS.name),
    role: textSchema(TEXT_LIMITS.short),
    headline: aiTextSchema(TEXT_LIMITS.line),
    bio: aiTextSchema(TEXT_LIMITS.paragraph),
    location: textSchema(TEXT_LIMITS.short),
    /** Shown only when `contact.showEmail` is on. */
    email: textSchema(TEXT_LIMITS.short),
    availability: textSchema(TEXT_LIMITS.short),
    links: z.array(linkSchema).max(8),
  }),
  projects: z.array(projectSchema).max(12),
  experience: z.array(experienceSchema).max(12),
  skills: z.array(skillGroupSchema).max(8),
  education: z.array(educationSchema).max(6),
  contact: z.strictObject({
    showEmail: z.boolean(),
    invitation: textSchema(TEXT_LIMITS.line),
  }),
  /** Array order is display order. Every section id appears exactly once. */
  sections: z
    .array(sectionSchema)
    .length(SECTION_IDS.length)
    .refine((sections) => new Set(sections.map((section) => section.id)).size === SECTION_IDS.length, {
      message: 'Each section must appear exactly once.',
    }),
});

export type PortfolioContent = z.infer<typeof portfolioContentSchema>;
export type Link = z.infer<typeof linkSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Subsection = z.infer<typeof subsectionSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Section = z.infer<typeof sectionSchema>;

/** Text written by Folix (example copy now, generated copy later). Not locked. */
export function aiText(text: string): AiText {
  return { text, source: 'ai', locked: false };
}

/** Text the user wrote. Locked, so regeneration never replaces it. */
export function userText(text: string): AiText {
  return { text, source: 'user', locked: true };
}
