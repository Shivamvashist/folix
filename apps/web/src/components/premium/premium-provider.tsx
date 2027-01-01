'use client';

import type { PremiumFeature, PremiumPlace, TemplateId } from '@folix/schema';
import { useQuery } from '@tanstack/react-query';
import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react';

import { PremiumWindow } from '@/components/premium/premium-window';
import { IS_PREMIUM_ON } from '@/config/premium';
import { OVERVIEW_QUERY } from '@/hooks/use-app-data';
import { type Access, FREE_ACCESS } from '@/lib/premium';
import { notePremium } from '@/lib/note-premium';

/** What the window is about. */
export type PremiumQuestion = {
  feature: PremiumFeature;
  place: PremiumPlace;
  templateId?: TemplateId;
  /** A free way to the same end, offered beside the pass. */
  instead?: { label: string; onChoose: () => void };
};

const AskContext = createContext<(question: PremiumQuestion) => void>(() => undefined);
const AccessContext = createContext<Access>(FREE_ACCESS);

/**
 * Holds the one window about premium. It opens when somebody presses something that needs a pass, and never
 * while premium is switched off.
 */
export function PremiumProvider({ children }: { children: ReactNode }) {
  const [asked, setAsked] = useState<{ question: PremiumQuestion; count: number } | null>(null);
  const ask = useCallback((question: PremiumQuestion) => {
    if (!IS_PREMIUM_ON) return;
    setAsked((last) => ({ question, count: (last?.count ?? 0) + 1 }));
    const { feature, place, templateId } = question;
    notePremium({ feature, place, step: 'seen', detail: templateId });
  }, []);
  return (
    <AskContext value={ask}>
      {children}
      {asked ? <PremiumWindow question={asked.question} openedAs={asked.count} /> : null}
    </AskContext>
  );
}

/** What the server said about the account, for a page that does not wait for the data of the tabs. */
export function KnownAccess({ access, children }: { access: Access; children: ReactNode }) {
  return <AccessContext value={access}>{children}</AccessContext>;
}

/**
 * Whether a pass is running, and the way to ask for one. For showing only: the server checks everything
 * again.
 */
export function usePremium(): Access & { ask: (question: PremiumQuestion) => void } {
  const ask = use(AskContext);
  const known = use(AccessContext);
  // Only looks: the data of the tabs is on its way already, and asking for it here would do it twice.
  const { data } = useQuery({
    ...OVERVIEW_QUERY,
    enabled: (query) => query.state.data !== undefined,
  });
  const access = data?.access ?? known;
  return useMemo(() => ({ ...access, ask }), [access, ask]);
}
