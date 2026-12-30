'use client';

import { buildContentFromAnswers, type IntakeAnswers, type TemplateId } from '@folix/schema';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { useStore } from 'zustand';

import { findAnswerProblem } from '@/components/intake/check-answers';
import { IntakeProgress } from '@/components/intake/intake-progress';
import { ProfileCard } from '@/components/intake/profile-card';
import { QuestionNav } from '@/components/intake/question-nav';
import { QuestionStep } from '@/components/intake/question-step';
import { QUICK_FORM_CHAPTERS, QUICK_FORM_STEPS } from '@/components/intake/quick-form-steps';
import { TemplateStep } from '@/components/intake/template-step';
import { StepScreen } from '@/components/intake/step-screen';
import { Highlight } from '@/components/shared/marks';
import { useCreatePortfolio } from '@/hooks/use-create-portfolio';
import { useOncePerPress } from '@/hooks/use-once-per-press';
import { createFromAnswersAction } from '@/server/intake/create-from-answers.action';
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

/** Which chapter a step is in, and how far through the questions of that chapter that will be asked. */
function getPlace(stepIndex: number, answers: IntakeAnswers) {
  const step = QUICK_FORM_STEPS[stepIndex];
  if (!step) return { current: QUICK_FORM_CHAPTERS.length - 1, within: 0 };
  const asked = QUICK_FORM_STEPS.filter(
    (other) => other.chapter === step.chapter && other.isAsked?.(answers) !== false,
  );
  return {
    current: QUICK_FORM_CHAPTERS.indexOf(step.chapter),
    within: Math.max(0, asked.indexOf(step)) / asked.length,
  };
}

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
  const isNewPress = useOncePerPress();
  const { create, isCreating, errorMessage } = useCreatePortfolio<{
    answers: IntakeAnswers;
    templateId: TemplateId;
  }>({
    action: createFromAnswersAction,
    onCreated: () => store.persist.clearStorage(),
    onLeave: () => store.getState().reset(),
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

  /** Moves on (or back) to the nearest question that makes sense after the answers so far. */
  function move(by: 1 | -1) {
    const known = store.getState().answers;
    let index = stepIndex + by;
    while (QUICK_FORM_STEPS[index]?.isAsked?.(known) === false) index += by;
    setDirection(by);
    setError(null);
    store.getState().goTo(Math.min(TEMPLATE_STEP, index));
  }

  function handleContinue() {
    if (!step) return;
    const problem = findAnswerProblem(answers, step.fields);
    if (problem) {
      setError(problem);
      return;
    }
    if (isNewPress()) move(1);
  }

  function handleSkip() {
    if (!step || !isNewPress()) return;
    // Skipping clears this step, so a half-typed answer does not end up on the page.
    store.getState().clearAnswers(step.fields.map((field) => field.path));
    move(1);
  }

  function handleCreate(chosenId: TemplateId) {
    if (isCreating) return;
    create({ answers, templateId: chosenId });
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
        <IntakeProgress
          chapters={QUICK_FORM_CHAPTERS}
          {...getPlace(stepIndex, answers)}
          label="Quick form progress"
        />

        <div className={isTemplateStep ? 'mt-12' : 'mt-12 grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16'}>
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={isTemplateStep ? 'template' : step?.id}
                custom={direction}
                initial={{ opacity: 0, y: direction * 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: direction * -20, transition: { duration: 0.12 } }}
                transition={{ type: 'spring', stiffness: 220, damping: 28 }}
              >
                {isTemplateStep ? (
                  <StepScreen
                    eyebrow="The look"
                    title={
                      <>
                        Your page is ready to <Highlight>wear something.</Highlight>
                      </>
                    }
                    description="Pick a taste and see your own page in it. You can switch any time without losing a word."
                  >
                    <TemplateStep
                      content={buildContentFromAnswers(answers)}
                      value={templateId}
                      onChange={(next) => store.getState().setTemplate(next)}
                      fontClassName={fontClassName}
                      isCreating={isCreating}
                      errorMessage={errorMessage}
                      onBack={() => move(-1)}
                      onCreate={handleCreate}
                    />
                  </StepScreen>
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

            {isTemplateStep ? null : (
              <QuestionNav
                onBack={stepIndex > 0 ? () => move(-1) : undefined}
                onSkip={step?.isOptional ? handleSkip : undefined}
                onContinue={handleContinue}
              />
            )}
          </div>

          {isTemplateStep ? null : (
            <ProfileCard answers={answers} swing={step?.id} className="max-lg:hidden" />
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
