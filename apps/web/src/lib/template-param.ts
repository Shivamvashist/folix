import { type TemplateId, templateIdSchema } from '@folix/schema';
import type { Route } from 'next';

/** The search parameter that carries a template picked in the gallery into an intake flow. */
export const TEMPLATE_PARAM = 'template';

/** Reads a template id from a search parameter value. Anything unknown is ignored. */
export function parseTemplateParam(value: string | string[] | undefined): TemplateId | undefined {
  const parsed = templateIdSchema.safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : undefined;
}

/** Carries a picked template on to the next screen. Without one the address stays as it is. */
export function withTemplateParam<TPath extends string>(
  href: Route<TPath>,
  templateId: TemplateId | undefined,
): Route {
  return (templateId ? `${href}?${TEMPLATE_PARAM}=${templateId}` : href) as Route;
}
