'use client';

import type { TemplateId } from '@folix/schema';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { useStore } from 'zustand';

import { readAnswer } from '@/components/intake/answers-path';
import { IntakeProgress } from '@/components/intake/intake-progress';
import { ProfileCard } from '@/components/intake/profile-card';
import { QuestionStep } from '@/components/intake/question-step';
import { QUICK_FORM_STEPS } from '@/components/intake/quick-form-steps';
import { TemplateChoice } from '@/components/intake/template-choice';
import { Highlight } from '@/components/shared/marks';
import { Button } from '@/components/ui/button';
import { useCreatePortfolio } from '@/hooks/use-create-portfolio';
import { createQuickFormStore } from '@/stores/quick-form-store';

type QuickFormProps = {
  /** Keys the saved draft, so two accounts on one browser never share answers. */
  userId: string;
  /** Prefills the name and contact email from the account. */
  accountName: string;
  accountEmail: string;
  /** A template picked in the gallery before starting. */
  initialTemplateId?: TemplateId;
  fontClassName: string;
};

const TEMPLATE_STEP = QUICK_FORM_STEPS.length;
const TOTAL_STEPS = QUICK_FORM_STEPS.length + 1;

/**
 * The quick form: a conversation, one question per screen, with the portfolio building up
 * beside it. Answers live in a store saved in this browser, so a refresh or a closed tab picks
 * up where the person left off.
 */
export function QuickForm({
  userId,
  accountName,
  accountEmail,
  initialTemplateId,
  fontClassName,
}: QuickFormProps) {
  const [store] = useState(() =>
    createQuickFormStore({ userId, accountName, accountEmail, initialTemplateId }),
  );
  const [isRestored, setIsRestored] = useState(false);
  const answers = useStore(store, (state) => state.answers);
  const savedStepIndex = useStore(store, (state) => state.stepIndex);
  const stepIndex = Math.min(savedStepIndex, TEMPLATE_STEP);
  const templateId = useStore(store, (state) => state.templateId);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [error, setError] = useState<string | null>(null);
  const { create, isCreating, errorMessage } = useCreatePortfolio({
    onCreated: () => store.persist.clearStorage(),
  });

  // Restore a saved draft after mount, so the first render matches the server's.
  useEffect(() => {
    void Promise.resolve(store.persist.rehydrate()).then(() => setIsRestored(true));
  }, [store]);

  const step = QUICK_FORM_STEPS[stepIndex];
  const isTemplateStep = stepIndex === TEMPLATE_STEP;

  function handleChange(path: string, value: string) {
    setError(null);
    store.getState().setAnswer(path, value);
  }

  function goTo(index: number) {
    setDirection(index > stepIndex ? 1 : -1);
    setError(null);
    store.getState().goTo(Math.min(TEMPLATE_STEP, index));
  }

  function handleContinue() {
    if (!step) return;
    const missing = step.fields.find(
      (field) => field.isRequired && readAnswer(answers, field.path).trim() === '',
    );
    if (missing) {
      setError(`${missing.label} is needed to build your page.`);
      return;
    }
    goTo(stepIndex + 1);
  }

  function handleSkip() {
    if (!step) return;
    // Skipping clears this step, so a half-typed answer does not end up on the page.
    store.getState().clearAnswers(step.fields.map((field) => field.path));
    goTo(stepIndex + 1);
  }

  function handleCreate() {
    if (isCreating) return;
    create({ answers, templateId });
  }

  if (!isRestored) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading your answers"
        className="h-[28rem] animate-pulse rounded-3xl bg-muted"
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-6xl">
        <IntakeProgress current={stepIndex} total={TOTAL_STEPS} label="Quick form progress" />

        <div className={isTemplateStep ? 'mt-12' : 'mt-12 grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16'}>
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={isTemplateStep ? 'template' : step?.id}
                custom={direction}
                initial={{ opacity: 0, y: direction * 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: direction * -20 }}
                transition={{ type: 'spring', stiffness: 220, damping: 28 }}
              >
                {isTemplateStep ? (
                  <section aria-labelledby="template-title">
                    <p className="eyebrow">The look</p>
                    <h1
                      id="template-title"
                      className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl"
                    >
                      Your page is ready to <Highlight>wear something.</Highlight>
                    </h1>
                    <p className="mt-4 max-w-xl text-lead text-muted-foreground">
                      Both are built from your answers. You can switch any time without losing a word.
                    </p>
                    <div className="mt-10">
                      <TemplateChoice
                        answers={answers}
                        value={templateId}
                        fontClassName={fontClassName}
                        onChange={(next: TemplateId) => store.getState().setTemplate(next)}
                      />
                    </div>
                  </section>
                ) : step ? (
                  <QuestionStep
                    step={step}
                    answers={answers}
                    error={error}
                    onChange={handleChange}
                    onSubmit={handleContinue}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>

            {isTemplateStep && errorMessage ? (
              <p role="alert" className="mt-6 text-sm text-destructive">
                {errorMessage}
              </p>
            ) : null}

            <div className="mt-10 flex flex-wrap items-center gap-3">
              {stepIndex > 0 ? (
                <Button variant="ghost" onClick={() => goTo(stepIndex - 1)} disabled={isCreating}>
                  <ArrowLeft aria-hidden="true" />
                  Back
                </Button>
              ) : null}
              <div className="ml-auto flex items-center gap-2">
                {step?.isOptional ? (
                  <Button variant="ghost" onClick={handleSkip}>
                    Skip
                  </Button>
                ) : null}
                {isTemplateStep ? (
                  <Button variant="brand" size="lg" onClick={handleCreate} disabled={isCreating}>
                    {isCreating ? 'Building your portfolio...' : 'Build my portfolio'}
                    <ArrowRight aria-hidden="true" />
                  </Button>
                ) : (
                  <Button size="lg" onClick={handleContinue}>
                    Continue
                    <ArrowRight aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          {isTemplateStep ? null : <ProfileCard answers={answers} className="hidden lg:block lg:pt-6" />}
        </div>
      </div>
    </MotionConfig>
  );
}
