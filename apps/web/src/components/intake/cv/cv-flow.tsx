'use client';

import {
  createEmptyProject,
  getMissingRequiredFields,
  type IntakeAnswers,
  intakeAnswersSchema,
  type TemplateId,
} from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import Link from 'next/link';
import { type ReactNode, useEffect, useState } from 'react';
import { z } from 'zod';
import { useStore } from 'zustand';

import { readAnswer, writeAnswer } from '@/components/intake/answers-path';
import { CvDropzone, getCvFileProblem } from '@/components/intake/cv/cv-dropzone';
import { CvFound } from '@/components/intake/cv/cv-found';
import { CvReview } from '@/components/intake/cv/cv-review';
import { CvScanner } from '@/components/intake/cv/cv-scanner';
import { IntakeProgress } from '@/components/intake/intake-progress';
import type { IntakeStep } from '@/components/intake/intake-types';
import { QuestionStep } from '@/components/intake/question-step';
import { QUICK_FORM_STEPS } from '@/components/intake/quick-form-steps';
import { TemplateChoice } from '@/components/intake/template-choice';
import { Highlight } from '@/components/shared/marks';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useCreatePortfolio } from '@/hooks/use-create-portfolio';
import { createCvFlowStore, CV_PHASES, type CvPhase, FOUND_FIELDS } from '@/stores/cv-flow-store';

type CvFlowProps = {
  /** Keys the saved progress, so two accounts on one browser never share it. */
  userId: string;
  /** A template picked in the gallery before starting. */
  initialTemplateId?: TemplateId;
  fontClassName: string;
};

const extractionSchema = z.object({
  answers: intakeAnswersSchema,
  found: z.array(z.enum(FOUND_FIELDS)),
});

const errorSchema = z.object({ error: z.object({ message: z.string() }) });

/** A reading failure with a message for the person. Never retried: the same file fails the same way. */
class CvReadFailure extends Error {}

/** The scan always runs at least this long, so the moment reads as work being done, not a flicker. */
const MIN_SCAN_MS = 2800;

/** The questions to ask after a scan: whatever is required and missing, plus a project if none was found. */
function getFollowUpIds(answers: IntakeAnswers): string[] {
  const missing = new Set<string>(getMissingRequiredFields(answers));
  if (answers.projects.length === 0 || !answers.projects[0]?.title.trim()) {
    missing.add('project');
    missing.add('outcome');
  }
  return QUICK_FORM_STEPS.filter((step) => missing.has(step.id)).map((step) => step.id);
}

async function readCv(file: File) {
  const body = new FormData();
  body.append('file', file);
  const [response] = await Promise.all([
    fetch('/api/cv/extract', { method: 'POST', body }),
    new Promise((resolve) => setTimeout(resolve, MIN_SCAN_MS)),
  ]);
  const payload: unknown = await response.json().catch(() => null);
  const extraction = extractionSchema.safeParse(payload);
  if (response.ok && extraction.success) return extraction.data;
  const message = errorSchema.safeParse(payload);
  throw new CvReadFailure(
    message.success ? message.data.error.message : 'We could not read that file. Try again.',
  );
}

const PHASE_ORDER: readonly CvPhase[] = CV_PHASES;

export function CvFlow({ userId, initialTemplateId, fontClassName }: CvFlowProps) {
  const [store] = useState(() => createCvFlowStore({ userId, initialTemplateId }));
  const phase = useStore(store, (state) => state.phase);
  const fileName = useStore(store, (state) => state.fileName);
  const answers = useStore(store, (state) => state.answers);
  const found = useStore(store, (state) => state.found);
  const followUpIds = useStore(store, (state) => state.followUpIds);
  const questionIndex = useStore(store, (state) => state.questionIndex);
  const templateId = useStore(store, (state) => state.templateId);
  const [error, setError] = useState<string | null>(null);
  const { create, isCreating, errorMessage } = useCreatePortfolio({
    onCreated: () => store.persist.clearStorage(),
  });

  // Pick up a flow that was interrupted by a refresh in this tab.
  useEffect(() => {
    void store.persist.rehydrate();
  }, [store]);

  const followUps: IntakeStep[] = followUpIds.flatMap(
    (id) => QUICK_FORM_STEPS.find((step) => step.id === id) ?? [],
  );
  const setPhase = (next: CvPhase) => store.getState().update({ phase: next });
  const setAnswers = (next: IntakeAnswers) => store.getState().setAnswers(next);
  const setTemplateId = (next: TemplateId) => store.getState().update({ templateId: next });

  const scan = useMutation({
    mutationKey: ['cv', 'extract'],
    mutationFn: readCv,
    retry: (failureCount, failure) => !(failure instanceof CvReadFailure) && failureCount < 1,
    onSuccess: (extraction) => {
      const next = extraction.answers;
      if (next.projects.length === 0) next.projects = [createEmptyProject()];
      store.getState().update({
        answers: next,
        found: extraction.found,
        followUpIds: getFollowUpIds(next),
        questionIndex: 0,
        phase: 'found',
      });
    },
    onError: (failure) => {
      setError(
        failure instanceof CvReadFailure
          ? failure.message
          : 'We could not read that file. Check your connection and try again.',
      );
      setPhase('pick');
    },
  });

  function handleFile(file: File) {
    const problem = getCvFileProblem(file);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    store.getState().update({ fileName: file.name, phase: 'scanning' });
    scan.mutate(file);
  }

  function startOver() {
    store.getState().reset();
    setError(null);
  }

  function continueFromFound() {
    setPhase(followUps.length > 0 ? 'questions' : 'review');
  }

  function answerQuestion(skip: boolean) {
    if (!answers) return;
    const step = followUps[questionIndex];
    if (!step) return;
    if (!skip) {
      const missing = step.fields.find(
        (field) => field.isRequired && readAnswer(answers, field.path).trim() === '',
      );
      if (missing) {
        setError(`${missing.label} is needed to build your page.`);
        return;
      }
    } else {
      setAnswers(step.fields.reduce((cleared, field) => writeAnswer(cleared, field.path, ''), answers));
    }
    setError(null);
    if (questionIndex + 1 < followUps.length) store.getState().update({ questionIndex: questionIndex + 1 });
    else setPhase('review');
  }

  function continueFromReview() {
    if (!answers) return;
    if (getMissingRequiredFields(answers).length > 0) {
      setError('Your name, role and one-line summary are needed. They are marked with a star.');
      return;
    }
    setError(null);
    setPhase('template');
  }

  function handleCreate() {
    if (!answers || isCreating) return;
    setError(null);
    create({ answers, templateId });
  }

  const step = followUps[questionIndex];
  const isScanPhase = phase === 'scanning' || phase === 'found';

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-5xl">
        <IntakeProgress
          current={PHASE_ORDER.indexOf(phase)}
          total={PHASE_ORDER.length}
          label="CV upload progress"
        />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={isScanPhase ? 'scan' : phase === 'questions' ? `question-${step?.id}` : phase}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ type: 'spring', stiffness: 220, damping: 28 }}
            className="mt-12"
          >
            {phase === 'pick' ? (
              <Screen
                eyebrow="CV upload"
                title={
                  <>
                    Drop in your CV. We will <Highlight>read it for you.</Highlight>
                  </>
                }
              >
                <CvDropzone onFile={handleFile} error={error} />
              </Screen>
            ) : null}

            {isScanPhase ? (
              <div className="grid items-center gap-12 lg:grid-cols-[18rem_1fr] lg:gap-16">
                <CvScanner fileName={fileName} isScanning={phase === 'scanning'} />
                <div>
                  <p className="eyebrow">{phase === 'scanning' ? 'Scanning' : 'Here is what we found'}</p>
                  <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
                    {phase === 'scanning' ? 'Reading every line...' : 'Your details, pulled out.'}
                  </h1>
                  {phase === 'found' && answers ? (
                    <>
                      <div className="mt-8">
                        <CvFound found={found} answers={answers} />
                      </div>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 + found.length * 0.13 }}
                        className="mt-8 flex flex-wrap items-center gap-3"
                      >
                        <Button size="lg" onClick={continueFromFound}>
                          {followUps.length > 0
                            ? `Answer ${followUps.length} quick ${followUps.length === 1 ? 'question' : 'questions'}`
                            : 'Check the details'}
                          <ArrowRight aria-hidden="true" />
                        </Button>
                        <Button variant="ghost" onClick={startOver}>
                          <RotateCcw aria-hidden="true" />
                          Use a different file
                        </Button>
                      </motion.div>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}

            {phase === 'questions' && step && answers ? (
              <div>
                <p className="mb-6 font-mono text-xs text-muted-foreground">
                  Missing from your CV: {questionIndex + 1} of {followUps.length}
                </p>
                <QuestionStep
                  step={step}
                  answers={answers}
                  error={error}
                  onChange={(path, value) => {
                    setError(null);
                    setAnswers(writeAnswer(answers, path, value));
                  }}
                  onSubmit={() => answerQuestion(false)}
                />
                <div className="mt-10 flex items-center justify-end gap-2">
                  {step.isOptional ? (
                    <Button variant="ghost" onClick={() => answerQuestion(true)}>
                      Skip
                    </Button>
                  ) : null}
                  <Button size="lg" onClick={() => answerQuestion(false)}>
                    Continue
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ) : null}

            {phase === 'review' && answers ? (
              <Screen
                eyebrow="Check the details"
                title={
                  <>
                    Is this <Highlight>right?</Highlight>
                  </>
                }
                description="This is everything we read. Fix anything that is off. Nothing is written until you continue."
              >
                <CvReview answers={answers} onChange={setAnswers} />
                {error ? (
                  <p role="alert" className="mt-5 text-sm text-destructive">
                    {error}
                  </p>
                ) : null}
                <div className="mt-8 flex justify-end">
                  <Button size="lg" onClick={continueFromReview}>
                    Looks right
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </Screen>
            ) : null}

            {phase === 'template' && answers ? (
              <Screen
                eyebrow="The look"
                title={
                  <>
                    Your page is ready to <Highlight>wear something.</Highlight>
                  </>
                }
                description="Both are built from your CV. You can switch any time without losing a word."
              >
                <TemplateChoice
                  answers={answers}
                  value={templateId}
                  onChange={setTemplateId}
                  fontClassName={fontClassName}
                />
                {errorMessage ? (
                  <p role="alert" className="mt-5 text-sm text-destructive">
                    {errorMessage}
                  </p>
                ) : null}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  <Button variant="ghost" onClick={() => setPhase('review')} disabled={isCreating}>
                    <ArrowLeft aria-hidden="true" />
                    Back
                  </Button>
                  <Button variant="brand" size="lg" onClick={handleCreate} disabled={isCreating}>
                    {isCreating ? 'Building your portfolio...' : 'Build my portfolio'}
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </Screen>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {phase === 'pick' ? (
          <p className="mt-10 text-sm text-muted-foreground">
            No CV to hand?{' '}
            <Link
              href={ROUTES.quickForm}
              className="font-medium text-foreground underline underline-offset-4"
            >
              Answer a few questions instead
            </Link>
            .
          </p>
        ) : null}
      </div>
    </MotionConfig>
  );
}

type ScreenProps = {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  children: ReactNode;
};

function Screen({ eyebrow, title, description, children }: ScreenProps) {
  return (
    <section>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      {description ? <p className="mt-4 max-w-2xl text-lead text-muted-foreground">{description}</p> : null}
      <div className="mt-10">{children}</div>
    </section>
  );
}
