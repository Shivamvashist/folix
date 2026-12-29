/**
 * A taste is a template told in one small picture. The button around it says what is going on by
 * name, and every piece inside answers with its own movement: `rest`, `hover` or `picked`.
 */

export type TasteSceneProps = {
  /** The word on the picture. Decorative: the button carries it as text too. */
  word: string;
};

/** How long the longest answer to a press takes. The tour waits for it. */
export const TASTE_ANSWER_MS = 900;
