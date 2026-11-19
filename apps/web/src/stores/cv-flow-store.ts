import {
  DEFAULT_TEMPLATE_ID,
  type IntakeAnswers,
  intakeAnswersSchema,
  type TemplateId,
  templateIdSchema,
} from '@folix/schema';
import { z } from 'zod';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore, type Mutate, type StoreApi } from 'zustand/vanilla';

/**
 * Where the CV flow is, and what was read from the CV. Kept for this browser tab only (session
 * storage), so a refresh during the questions or the review does not mean uploading again,
 * while nothing read from a CV outlives the tab. The file itself is never kept.
 */

export const CV_PHASES = ['pick', 'scanning', 'found', 'questions', 'review', 'template'] as const;
export type CvPhase = (typeof CV_PHASES)[number];

export const FOUND_FIELDS = [
  'name',
  'role',
  'headline',
  'bio',
  'email',
  'links',
  'skills',
  'experience',
  'education',
  'projects',
] as const;
export type FoundField = (typeof FOUND_FIELDS)[number];

const stateSchema = z.object({
  phase: z.enum(CV_PHASES),
  fileName: z.string().max(260),
  answers: intakeAnswersSchema.nullable(),
  found: z.array(z.enum(FOUND_FIELDS)),
  /** Ids of the quick form steps to ask, in order. */
  followUpIds: z.array(z.string().max(40)).max(20),
  questionIndex: z.number().int().min(0),
  templateId: templateIdSchema,
});

type CvFlowState = z.infer<typeof stateSchema>;

type CvFlowActions = {
  update: (next: Partial<CvFlowState>) => void;
  setAnswers: (answers: IntakeAnswers) => void;
  reset: () => void;
};

/** The store, with the persist API used to restore and clear the saved copy. */
export type CvFlowStore = Mutate<StoreApi<CvFlowState & CvFlowActions>, [['zustand/persist', unknown]]>;

function createInitialState(initialTemplateId?: TemplateId): CvFlowState {
  return {
    phase: 'pick',
    fileName: '',
    answers: null,
    found: [],
    followUpIds: [],
    questionIndex: 0,
    templateId: initialTemplateId ?? DEFAULT_TEMPLATE_ID,
  };
}

export function createCvFlowStore({
  userId,
  initialTemplateId,
}: {
  userId: string;
  initialTemplateId?: TemplateId;
}): CvFlowStore {
  return createStore<CvFlowState & CvFlowActions>()(
    persist(
      (set) => ({
        ...createInitialState(initialTemplateId),
        update: (next) => set(next),
        setAnswers: (answers) => set({ answers }),
        reset: () => set(createInitialState(initialTemplateId)),
      }),
      {
        name: `folix:cv-flow:${userId}`,
        version: 1,
        storage: createJSONStorage(() => sessionStorage),
        skipHydration: true,
        partialize: (state) => stateSchema.parse(state),
        merge: (persisted, current) => {
          const parsed = stateSchema.safeParse(persisted);
          if (!parsed.success) return current;
          // A scan cut short by a refresh cannot resume: the file is gone. Start again.
          if (parsed.data.phase === 'scanning' || !parsed.data.answers) return current;
          return { ...current, ...parsed.data };
        },
      },
    ),
  );
}
