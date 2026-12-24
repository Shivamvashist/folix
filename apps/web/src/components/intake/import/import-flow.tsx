'use client';

import {
  applyImport,
  getImportItems,
  getMissingBasics,
  IMPORT_LISTS,
  type PortfolioContent,
  type TemplateId,
} from '@folix/schema';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import type { Route } from 'next';
import { type ReactNode, useEffect, useState } from 'react';
import { useStore } from 'zustand';

import { BAR_ACTION_CLASS, BAR_BACK_CLASS, FloatingActionBar } from '@/components/intake/floating-action-bar';
import { type EditImport, getImportFieldId } from '@/components/intake/import/import-field';
import { ImportRestart } from '@/components/intake/import/import-restart';
import { ImportReview } from '@/components/intake/import/import-review';
import { ImportStaleNotice } from '@/components/intake/import/import-stale-notice';
import { IntakeProgress } from '@/components/intake/intake-progress';
import { TemplateStep } from '@/components/intake/template-step';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight } from '@/components/shared/marks';
import { Button } from '@/components/ui/button';
import { useCreatePortfolio } from '@/hooks/use-create-portfolio';
import { createFromImportAction } from '@/server/intake/create-from-import.action';
import { createImportFlowStore, IMPORT_PHASES, type ImportFlowSource } from '@/stores/import-flow-store';

type ImportFlowProps = {
  /** Keys the saved progress, so two accounts on one browser never share it. */
  userId: string;
  portfolioId: string;
  source: ImportFlowSource;
  /** Back to the ways to start, with the template picked in the gallery if there was one. */
  backHref: Route;
  initialTemplateId?: TemplateId;
  fontClassName: string;
};

const STATUS_ID = 'import-action-status';

const BASICS_PATHS = { name: 'basics.name', role: 'basics.role', headline: 'basics.headline' } as const;

/** How many things a page would hold: every list item, and the bio when it is written. */
function countThings(content: PortfolioContent): number {
  const items = IMPORT_LISTS.reduce((sum, list) => sum + getImportItems(content, list).length, 0);
  return items + (content.basics.bio.text.trim() === '' ? 0 : 1);
}

/**
 * A new portfolio from one the person already has: check and change the details, pick a
 * template, build. The source portfolio is only read, never changed.
 */
export function ImportFlow({
  userId,
  portfolioId,
  source,
  backHref,
  initialTemplateId,
  fontClassName,
}: ImportFlowProps) {
  const [store] = useState(() => createImportFlowStore({ userId, portfolioId, source, initialTemplateId }));
  const [isRestored, setIsRestored] = useState(false);
  /** Counts restarts, so half typed text in the fields goes when the copy is replaced. */
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const state = useStore(store);
  const { phase, content, leftOut, templateId, isTouched } = state;
  const isStale = state.sourceUpdatedAt !== source.updatedAt;
  const { create, isCreating, errorMessage } = useCreatePortfolio<{
    content: PortfolioContent;
    templateId: TemplateId;
  }>({
    action: createFromImportAction,
    onCreated: () => store.persist.clearStorage(),
  });

  // Restore a review interrupted by a refresh, after mount, so the first render matches the server's.
  useEffect(() => {
    void Promise.resolve(store.persist.rehydrate()).then(() => setIsRestored(true));
  }, [store]);

  // The source was edited since this copy was made. With no changes here, just take the new version.
  useEffect(() => {
    if (isRestored && isStale && !isTouched) store.getState().useSource(source);
  }, [store, source, isRestored, isStale, isTouched]);

  const edit: EditImport = (change) => {
    setError(null);
    state.edit(change);
  };

  function restart() {
    state.useSource(source);
    setRevision((current) => current + 1);
    setError(null);
  }

  function continueToTemplates() {
    const [missing] = getMissingBasics(content);
    if (missing) {
      setError('Your name, role and one-line summary are needed.');
      document.getElementById(getImportFieldId(BASICS_PATHS[missing]))?.focus();
      return;
    }
    setError(null);
    state.goTo('template');
  }

  if (!isRestored) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading your details"
        className="h-[28rem] animate-pulse rounded-3xl bg-muted"
      />
    );
  }

  const page = applyImport({ content, leftOut });
  const takenCount = countThings(page);
  const totalCount = countThings(applyImport({ content, leftOut: [] }));

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-5xl">
        <IntakeProgress
          current={IMPORT_PHASES.indexOf(phase)}
          total={IMPORT_PHASES.length}
          label="Import progress"
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ type: 'spring', stiffness: 220, damping: 28 }}
            className="mt-12"
          >
            {phase === 'review' ? (
              <Screen
                eyebrow="Your details"
                title={
                  <>
                    You have told us this <Highlight>once already.</Highlight>
                  </>
                }
                description="Untick what this page does not need, and change anything you like. The portfolio it comes from stays exactly as it is."
              >
                {isStale && isTouched ? (
                  <ImportStaleNotice onUseLatest={restart} onKeep={() => state.keepCopy(source)} />
                ) : null}
                <ImportReview
                  key={revision}
                  content={content}
                  leftOut={leftOut}
                  onEdit={edit}
                  onTakenChange={state.setTaken}
                />
                {isTouched ? <ImportRestart onRestart={restart} /> : null}
                <FloatingActionBar
                  statusId={STATUS_ID}
                  errorMessage={error}
                  status={
                    <>
                      Bringing{' '}
                      <span className="font-medium text-foreground tabular-nums">
                        {takenCount} of {totalCount}
                      </span>{' '}
                      details
                    </>
                  }
                  back={
                    <LinkButton href={backHref} variant="ghost" className={BAR_BACK_CLASS}>
                      <ArrowLeft aria-hidden="true" />
                      Back
                    </LinkButton>
                  }
                  action={
                    <Button
                      variant="brand"
                      onClick={continueToTemplates}
                      aria-describedby={STATUS_ID}
                      className={BAR_ACTION_CLASS}
                    >
                      Choose a template
                      <ArrowRight aria-hidden="true" className="max-sm:hidden" />
                    </Button>
                  }
                />
              </Screen>
            ) : (
              <Screen
                eyebrow="The look"
                title={
                  <>
                    Same you, <Highlight>new clothes.</Highlight>
                  </>
                }
                description="Every one is built from the details you just checked. You can switch any time without losing a word."
              >
                <TemplateStep
                  content={page}
                  value={templateId}
                  onChange={state.setTemplate}
                  fontClassName={fontClassName}
                  isCreating={isCreating}
                  errorMessage={errorMessage}
                  onBack={() => state.goTo('review')}
                  onCreate={(chosenId) => {
                    if (!isCreating) {
                      create({ content: page, templateId: chosenId });
                    }
                  }}
                />
              </Screen>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

type ScreenProps = { eyebrow: string; title: ReactNode; description: string; children: ReactNode };

function Screen({ eyebrow, title, description, children }: ScreenProps) {
  return (
    <section>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lead text-muted-foreground">{description}</p>
      <div className="mt-10">{children}</div>
    </section>
  );
}
