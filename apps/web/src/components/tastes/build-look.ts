import type { TemplateId } from '@folix/schema';
import { getTemplate } from '@folix/templates';

import { type BuildLook, PLAIN, TASTE_LOOKS } from '@/components/tastes/looks';

/**
 * Where the build animation ends for any template. Only the five tastes have a drawing of their own.
 * Apart from `looks.ts`, which the public tour uses: it needs the names of all templates.
 */
export function getBuildLook(templateId: TemplateId): BuildLook {
  const own = TASTE_LOOKS.find((look) => look.templateId === templateId);
  if (own) return own;
  return { tone: getTemplate(templateId).collection === 'dark' ? 'night' : 'paper', arrangement: PLAIN };
}
