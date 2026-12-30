import type { TemplateId } from '@folix/schema';
import { TEMPLATE_COLLECTIONS, TEMPLATE_LIST } from '@folix/templates';

/** The templates that can be chosen while these are off. */
export function getAvailableTemplates(off: readonly TemplateId[]) {
  const isOff = (id: TemplateId) => off.includes(id);
  return {
    isOff,
    list: TEMPLATE_LIST.filter(({ id }) => !isOff(id)),
    collections: TEMPLATE_COLLECTIONS.map((collection) => ({
      ...collection,
      templates: collection.templates.filter(({ id }) => !isOff(id)),
    })).filter(({ templates }) => templates.length > 0),
  };
}
