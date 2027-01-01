import 'server-only';

import type { ReactNode } from 'react';

import { TemplatesProvider } from '@/components/templates/templates-context';
import { getMyAccess } from '@/server/premium/access';
import { listClosedTemplateIds, listOffTemplateIds } from '@/server/templates/template-availability';

/**
 * Around anything that shows templates, so it has only those that are on. Use it after `requireUser()`:
 * the list is not there while the site is built.
 */
export async function LiveTemplates({ children }: { children: ReactNode }) {
  return <TemplatesProvider off={await listOffTemplateIds()}>{children}</TemplatesProvider>;
}

/** The same where a new page picks one: without those that are coming soon. */
export async function ChoosableTemplates({ children }: { children: ReactNode }) {
  const { isPremium } = await getMyAccess();
  return <TemplatesProvider off={await listClosedTemplateIds(isPremium)}>{children}</TemplatesProvider>;
}
