'use client';

import type { TemplateId } from '@folix/schema';
import {
  TEMPLATE_COLLECTIONS,
  TEMPLATE_LIST,
  type TemplateCollection,
  type TemplateDefinition,
} from '@folix/templates';
import { createContext, type ReactNode, use, useEffect, useMemo, useState } from 'react';

import { getAvailableTemplates } from '@/lib/available-templates';

type Templates = {
  /** Every template that can be chosen, and the same in their collections. Empty collections are gone. */
  list: readonly TemplateDefinition[];
  collections: readonly TemplateCollection[];
  isOff: (templateId: TemplateId) => boolean;
  /** Tells everything around that the list of those that are off has changed. */
  setOff: (off: readonly TemplateId[]) => void;
};

/** Without a provider everything is on, as in the lab. */
const TemplatesContext = createContext<Templates>({
  list: TEMPLATE_LIST,
  collections: TEMPLATE_COLLECTIONS,
  isOff: () => false,
  setOff: () => undefined,
});

type TemplatesProviderProps = {
  /** Switched off by an admin. Left out where the page is static and hears of it later. */
  off?: readonly TemplateId[];
  children: ReactNode;
};

/** Tells everything inside which templates can be chosen. */
export function TemplatesProvider({ off: initial = [], children }: TemplatesProviderProps) {
  const [told, setTold] = useState<readonly TemplateId[] | null>(null);
  // The server's list by value: a page that refreshes hands over a new but equal one.
  const key = (told ?? initial).join();
  const value = useMemo(
    () => ({ ...getAvailableTemplates(key === '' ? [] : (key.split(',') as TemplateId[])), setOff: setTold }),
    [key],
  );
  return <TemplatesContext value={value}>{children}</TemplatesContext>;
}

export function useTemplates(): Templates {
  return use(TemplatesContext);
}

/** Tells the provider above it. For a static page, where the list arrives after the page. */
export function TellOffTemplates({ off }: { off: readonly TemplateId[] }) {
  const { setOff } = use(TemplatesContext);
  const key = off.join();
  useEffect(() => setOff(key === '' ? [] : (key.split(',') as TemplateId[])), [key, setOff]);
  return null;
}
