import { type TemplateId, templateIdSchema } from '@folix/schema';

/** The search parameter that carries a template picked in the gallery into an intake flow. */
export const TEMPLATE_PARAM = 'template';

/** Reads a template id from a search parameter value. Anything unknown is ignored. */
export function parseTemplateParam(value: string | string[] | undefined): TemplateId | undefined {
  const parsed = templateIdSchema.safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : undefined;
}
