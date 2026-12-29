'use client';

import {
  buildContentFromAnswers,
  createEmptyProject,
  getMissingRequiredFields,
  type IntakeAnswers,
  intakeAnswersSchema,
  type TemplateId,
} from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useStore } from 'zustand';

import { writeAnswer } from '@/components/intake/answers-path';
import { findAnswerProblem } from '@/components/intake/check-answers';
import { CvDropzone, getCvFileProblem } from '@/components/intake/cv/cv-dropzone';
import { CvReview } from '@/components/intake/cv/cv-review';
import { CvScanScreen } from '@/components/intake/cv/cv-scan-screen';
import { IntakeProgress } from '@/components/intake/intake-progress';
import type { IntakeStep } from '@/components/intake/intake-types';
import { QuestionStep } from '@/components/intake/question-step';
import { QUICK_FORM_STEPS } from '@/components/intake/quick-form-steps';
import { StepScreen } from '@/components/intake/step-screen';
import { TemplateStep } from '@/components/intake/template-step';
import { Highlight } from '@/components/shared/marks';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useCreatePortfolio } from '@/hooks/use-create-portfolio';
import { useOncePerPress } from '@/hooks/use-once-per-press';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { withTemplateParam } from '@/lib/template-param';
import { createFromAnswersAction } from '@/server/intake/create-from-answers.action';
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
  throw new ActionFailure(
    message.success ? message.data.error.message : 'We could not read that file. Try again.',
  );
}

/** Addresses are read by a rule, so they are checked again once a person has seen them. */
const CHECKED_IN_REVIEW = QUICK_FORM_STEPS.find((step) => step.id === 'links')?.fields ?? [];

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
  const isNewPress = useOncePerPress();
  const { create, isCreating, errorMessage } = useCreatePortfolio<{
    answers: IntakeAnswers;
    templateId: TemplateId;
  }>({
    action: createFromAnswersAction,
    onCreated: () => store.persist.clearStorage(),
    onLeave: () => store.getState().reset(),
  });

  // Pick up a flow that was interrupted by a refresh in this tab.
  const [isRestored, setIsRestored] = useState(false);
  useEffect(() => {
    void Promise.resolve(store.persist.rehydrate()).then(() => setIsRestored(true));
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
    retry: retryUnlessActionFailure,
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
      setError(toFailureMessage(failure));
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

  function answerQuestion(isSkipped: boolean) {
    const step = followUps[questionIndex];
    if (!answers || !step) return;
    const problem = isSkipped ? null : findAnswerProblem(answers, step.fields);
    if (problem) {
      setError(problem);
      return;
    }
    if (!isNewPress()) return;
    const known = isSkipped
      ? step.fields.reduce((cleared, field) => writeAnswer(cleared, field.path, ''), answers)
      : answers;
    setAnswers(known);
    setError(null);
    const next = followUps.findIndex(
      (question, index) => index > questionIndex && question.isAsked?.(known) !== false,
    );
    if (next === -1) setPhase('review');
    else store.getState().update({ questionIndex: next });
  }

  /** The screen before this one: the question before, or what the scan found. */
  function goBack() {
    setError(null);
    const last = phase === 'review' ? followUps.length : questionIndex;
    const previous = followUps
      .slice(0, last)
      .map((question) => !answers || question.isAsked?.(answers) !== false)
      .lastIndexOf(true);
    if (previous === -1) setPhase('found');
    else store.getState().update({ phase: 'questions', questionIndex: previous });
  }

  function continueFromReview() {
    if (!answers) return;
    if (getMissingRequiredFields(answers).length > 0) {
      setError('Your name, role and one-line summary are needed. They are marked with a star.');
      return;
    }
    const problem = findAnswerProblem(answers, CHECKED_IN_REVIEW);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setPhase('template');
  }

  function handleCreate(chosenId: TemplateId) {
    if (!answers || isCreating) return;
    setError(null);
    create({ answers, templateId: chosenId });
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

  const step = followUps[questionIndex];
  const isScanPhase = phase === 'scanning' || phase === 'found';

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-5xl">
        <IntakeProgress
          current={CV_PHASES.indexOf(phase)}
          total={CV_PHASES.length}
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
              <StepScreen
                eyebrow="CV upload"
                title={
                  <>
                    Drop in your CV. We will <Highlight>read it for you.</Highlight>
                  </>
                }
              >
                <CvDropzone onFile={handleFile} error={error} />
              </StepScreen>
            ) : null}

            {isScanPhase ? (
              <CvScanScreen
                fileName={fileName}
                isScanning={phase === 'scanning'}
                answers={answers}
                found={found}
                questionCount={followUps.length}
                onContinue={continueFromFound}
                onStartOver={startOver}
              />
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
                <div className="mt-10 flex flex-wrap items-center gap-2">
                  <Button variant="ghost" className="mr-auto" onClick={goBack}>
                    <ArrowLeft aria-hidden="true" />
                    Back
                  </Button>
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
              <StepScreen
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
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  <Button variant="ghost" onClick={goBack}>
                    <ArrowLeft aria-hidden="true" />
                    Back
                  </Button>
                  <Button size="lg" onClick={continueFromReview}>
                    Looks right
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </StepScreen>
            ) : null}

            {phase === 'template' && answers ? (
              <StepScreen
                eyebrow="The look"
                title={
                  <>
                    Your page is ready to <Highlight>wear something.</Highlight>
                  </>
                }
                description="Every one is built from your CV. You can switch any time without losing a word."
              >
                <TemplateStep
                  content={buildContentFromAnswers(answers)}
                  value={templateId}
                  onChange={setTemplateId}
                  fontClassName={fontClassName}
                  isCreating={isCreating}
                  errorMessage={errorMessage}
                  onBack={() => setPhase('review')}
                  onCreate={handleCreate}
                />
              </StepScreen>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {phase === 'pick' ? (
          <p className="mt-10 text-sm text-muted-foreground">
            No CV to hand?{' '}
            <Link
              href={withTemplateParam(ROUTES.quickForm, templateId ?? undefined)}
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
