import 'server-only';

import type { PublishedSnapshot } from '@folix/db';
import {
  DEFAULT_TEMPLATE_ID,
  DEFAULT_THEME,
  parsePortfolioContent,
  templateIdSchema,
  themeSchema,
} from '@folix/schema';

type StoredPortfolio = {
  content: unknown;
  templateId: unknown;
  theme: unknown;
};

/**
 * Reads stored content, template and theme into today's shape. Content saved in an older
 * version is upgraded on the way out. A template or theme that is no longer known falls back
 * to the default, so a page always renders. Returns null only when the content itself cannot
 * be read, which is a bug to surface, never something to render broken.
 */
export function parseStoredPortfolio(stored: StoredPortfolio): PublishedSnapshot | null {
  const content = parsePortfolioContent(stored.content);
  if (!content.ok) return null;
  const templateId = templateIdSchema.safeParse(stored.templateId);
  const theme = themeSchema.safeParse(stored.theme);
  return {
    content: content.content,
    templateId: templateId.success ? templateId.data : DEFAULT_TEMPLATE_ID,
    theme: theme.success ? theme.data : DEFAULT_THEME,
  };
}
