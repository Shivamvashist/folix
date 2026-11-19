import { z } from 'zod';

import { type AiText, DEFAULT_STACK_LABEL, type PortfolioContent, portfolioContentSchema } from './content';

/**
 * Brings stored content up to the current shape. Stored documents carry a `version`, so the
 * shape can change without a risky bulk rewrite of the database: old documents are upgraded
 * when they are read, and saved in the new shape the next time they are saved.
 */

const aiTextV1 = z.object({ text: z.string(), source: z.enum(['ai', 'user']), locked: z.boolean() });

/** Version 1: projects had fixed problem, approach and outcome fields, and no pointers. */
const contentV1Schema = z.looseObject({
  version: z.literal(1),
  projects: z.array(
    z.looseObject({
      id: z.string(),
      problem: aiTextV1,
      approach: aiTextV1,
      outcome: aiTextV1,
      stack: z.array(z.string()),
    }),
  ),
  experience: z.array(z.looseObject({ id: z.string(), highlights: z.array(aiTextV1) })),
});

const V1_SUBSECTION_HEADINGS = { problem: 'Problem', approach: 'Approach', outcome: 'Outcome' } as const;

/** Version 1 to 2. Problem, approach and outcome become subsections, so nothing written is lost. */
function migrateV1(raw: z.infer<typeof contentV1Schema>): unknown {
  return {
    ...raw,
    version: 2,
    projects: raw.projects.map((project) => {
      const { problem, approach, outcome, ...rest } = project;
      const fields: Record<keyof typeof V1_SUBSECTION_HEADINGS, AiText> = { problem, approach, outcome };
      const subsections = (Object.keys(V1_SUBSECTION_HEADINGS) as (keyof typeof V1_SUBSECTION_HEADINGS)[])
        .filter((key) => fields[key].text.trim() !== '')
        .map((key) => ({
          id: `${project.id}-${key}`,
          heading: V1_SUBSECTION_HEADINGS[key],
          body: fields[key],
        }));
      return { ...rest, stackLabel: DEFAULT_STACK_LABEL, highlights: [], subsections };
    }),
    experience: raw.experience.map((job) => ({ ...job, stackLabel: DEFAULT_STACK_LABEL, stack: [] })),
  };
}

export type ContentParseResult =
  { ok: true; content: PortfolioContent; wasMigrated: boolean } | { ok: false };

/** Parses stored content of any known version into the current shape. */
export function parsePortfolioContent(raw: unknown): ContentParseResult {
  const current = portfolioContentSchema.safeParse(raw);
  if (current.success) return { ok: true, content: current.data, wasMigrated: false };

  const v1 = contentV1Schema.safeParse(raw);
  if (v1.success) {
    const migrated = portfolioContentSchema.safeParse(migrateV1(v1.data));
    if (migrated.success) return { ok: true, content: migrated.data, wasMigrated: true };
  }
  return { ok: false };
}
