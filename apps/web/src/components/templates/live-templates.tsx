import 'server-only';

import type { ReactNode } from 'react';

import { TemplatesProvider } from '@/components/templates/templates-context';
import { listOffTemplateIds } from '@/server/templates/template-availability';

/**
 * Around anything that lets a person choose a template, so it offers only those that are on. Use it
 * after `requireUser()`: the list is not there while the site is built.
 */
export async function LiveTemplates({ children }: { children: ReactNode }) {
  return <TemplatesProvider off={await listOffTemplateIds()}>{children}</TemplatesProvider>;
}
