import {
  createImportDraft,
  IMPORT_BIO_KEY,
  IMPORT_LISTS,
  type ImportKey,
  type PortfolioContent,
  portfolioContentSchema,
  type TemplateId,
  templateIdSchema,
} from '@folix/schema';
import { z } from 'zod';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore, type Mutate, type StoreApi } from 'zustand/vanilla';

/**
 * A portfolio's details on their way into a new one: the copy being reviewed, what is left out,
 * and the chosen template. Kept for this browser tab only (session storage), under the person
 * and the source portfolio, so a refresh loses nothing and nothing outlives the tab.
 */

export const IMPORT_PHASES = ['review', 'template'] as const;
export type ImportPhase = (typeof IMPORT_PHASES)[number];

const importKeySchema = z.union([
  z.literal(IMPORT_BIO_KEY),
  z.templateLiteral([z.enum(IMPORT_LISTS), ':', z.string()]),
]);

const stateSchema = z.object({
  phase: z.enum(IMPORT_PHASES),
  content: portfolioContentSchema,
  leftOut: z.array(importKeySchema).max(80),
  /** Null until a template is picked. */
  templateId: templateIdSchema.nullable(),
  /** Which saved version of the source this copy was made from. */
  sourceUpdatedAt: z.string(),
  /** Whether the person changed anything, so a newer source never replaces their work silently. */
  isTouched: z.boolean(),
});

type ImportFlowState = z.infer<typeof stateSchema>;

export type ImportFlowSource = { content: PortfolioContent; updatedAt: string };

type ImportFlowActions = {
  edit: (change: (content: PortfolioContent) => PortfolioContent) => void;
  /** Takes things along (`true`) or leaves them out. */
  setTaken: (keys: readonly ImportKey[], isTaken: boolean) => void;
  goTo: (phase: ImportPhase) => void;
  setTemplate: (templateId: TemplateId) => void;
  /** Starts again from the latest saved version of the source. */
  useSource: (source: ImportFlowSource) => void;
  /** Keeps the copy as it is, although the source is newer. */
  keepCopy: (source: ImportFlowSource) => void;
};

/** The store, with the persist API used to restore and clear the saved copy. */
export type ImportFlowStore = Mutate<
  StoreApi<ImportFlowState & ImportFlowActions>,
  [['zustand/persist', unknown]]
>;

type ImportFlowStoreInput = {
  userId: string;
  portfolioId: string;
  source: ImportFlowSource;
  /** A template picked in the gallery before starting. */
  initialTemplateId?: TemplateId;
};

function fromSource(source: ImportFlowSource) {
  return { ...createImportDraft(source.content), sourceUpdatedAt: source.updatedAt, isTouched: false };
}

export function createImportFlowStore({
  userId,
  portfolioId,
  source,
  initialTemplateId,
}: ImportFlowStoreInput): ImportFlowStore {
  return createStore<ImportFlowState & ImportFlowActions>()(
    persist(
      (set) => ({
        ...fromSource(source),
        phase: 'review',
        templateId: initialTemplateId ?? null,
        edit: (change) => set((state) => ({ content: change(state.content), isTouched: true })),
        setTaken: (keys, isTaken) =>
          set((state) => {
            const others = state.leftOut.filter((key) => !keys.includes(key));
            return { leftOut: isTaken ? others : [...others, ...keys], isTouched: true };
          }),
        goTo: (phase) => set({ phase }),
        setTemplate: (templateId) => set({ templateId }),
        useSource: (latest) => set(fromSource(latest)),
        keepCopy: (latest) => set({ sourceUpdatedAt: latest.updatedAt }),
      }),
      {
        name: `folix:import:${userId}:${portfolioId}`,
        version: 1,
        storage: createJSONStorage(() => sessionStorage),
        // Read after mount, so the server and the browser render the same first frame.
        skipHydration: true,
        partialize: (state): ImportFlowState => ({
          phase: state.phase,
          content: state.content,
          leftOut: state.leftOut,
          templateId: state.templateId,
          sourceUpdatedAt: state.sourceUpdatedAt,
          isTouched: state.isTouched,
        }),
        // A copy from an older shape, or a damaged one, is dropped and the source is read again.
        merge: (persisted, current) => {
          const parsed = stateSchema.safeParse(persisted);
          if (!parsed.success) return current;
          // A template chosen in the gallery wins over the one from earlier in this tab.
          return { ...current, ...parsed.data, templateId: initialTemplateId ?? parsed.data.templateId };
        },
      },
    ),
  );
}
