import {
  createEmptyAnswers,
  createEmptyExperience,
  createEmptyProject,
  type IntakeAnswers,
  intakeAnswersSchema,
  type TemplateId,
  templateIdSchema,
} from '@folix/schema';
import { z } from 'zod';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore, type Mutate, type StoreApi } from 'zustand/vanilla';

import { writeAnswer } from '@/components/intake/answers-path';

/**
 * The quick form's answers and position, kept in this browser so a refresh or a closed tab
 * picks up where the person left off. One store per signed-in person, saved under their id,
 * so two accounts on one browser never see each other's answers.
 */

const draftSchema = z.object({
  answers: intakeAnswersSchema,
  stepIndex: z.number().int().min(0).max(40),
  /** Null until a template is picked. */
  templateId: templateIdSchema.nullable(),
});

type QuickFormDraft = z.infer<typeof draftSchema>;

type QuickFormActions = {
  setAnswer: (path: string, value: string) => void;
  /** Empties every given answer: used when a step is skipped. */
  clearAnswers: (paths: readonly string[]) => void;
  goTo: (stepIndex: number) => void;
  setTemplate: (templateId: TemplateId) => void;
  /** Back to an empty form, once its portfolio is made. */
  reset: () => void;
};

/** The store, with the persist API used to restore and clear the saved copy. */
export type QuickFormStore = Mutate<
  StoreApi<QuickFormDraft & QuickFormActions>,
  [['zustand/persist', unknown]]
>;

type QuickFormStoreInput = {
  userId: string;
  accountName: string;
  accountEmail: string;
  /** A template picked before starting, from the templates gallery. */
  initialTemplateId?: TemplateId;
};

function createInitialDraft({
  accountName,
  accountEmail,
  initialTemplateId,
}: QuickFormStoreInput): QuickFormDraft {
  const answers: IntakeAnswers = createEmptyAnswers(accountEmail);
  answers.name = accountName;
  // The form asks about one project and one job. The editor adds more.
  answers.projects = [createEmptyProject()];
  answers.experience = [createEmptyExperience()];
  return { answers, stepIndex: 0, templateId: initialTemplateId ?? null };
}

export function createQuickFormStore(input: QuickFormStoreInput): QuickFormStore {
  return createStore<QuickFormDraft & QuickFormActions>()(
    persist(
      (set) => ({
        ...createInitialDraft(input),
        setAnswer: (path, value) => set((state) => ({ answers: writeAnswer(state.answers, path, value) })),
        clearAnswers: (paths) =>
          set((state) => ({
            answers: paths.reduce((answers, path) => writeAnswer(answers, path, ''), state.answers),
          })),
        goTo: (stepIndex) => set({ stepIndex: Math.max(0, stepIndex) }),
        setTemplate: (templateId) => set({ templateId }),
        reset: () => set({ ...createInitialDraft(input), templateId: null }),
      }),
      {
        name: `folix:quick-form:${input.userId}`,
        version: 3,
        // Version 2 chose a template for the person. Keep the answers and let them pick.
        migrate: (saved) => draftSchema.parse({ ...(saved as object), templateId: null }),
        storage: createJSONStorage(() => localStorage),
        // Read after mount, so the server and the browser render the same first frame.
        skipHydration: true,
        partialize: (state) => ({
          answers: state.answers,
          stepIndex: state.stepIndex,
          templateId: state.templateId,
        }),
        // A saved draft from an older shape, or a corrupted one, is dropped rather than trusted.
        merge: (persisted, current) => {
          const parsed = draftSchema.safeParse(persisted);
          if (!parsed.success) return current;
          // A template chosen in the gallery wins over the one in an old draft.
          const templateId = input.initialTemplateId ?? parsed.data.templateId;
          return { ...current, ...parsed.data, templateId };
        },
      },
    ),
  );
}
