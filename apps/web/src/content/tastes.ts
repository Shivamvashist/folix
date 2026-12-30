/**
 * The five tastes: a template in one word, for people who choose by feeling. Used by the tour and by
 * the look step of every portfolio. Which template a taste stands for is in `components/tastes/looks.ts`.
 */
export const TASTES = [
  { id: 'quiet', name: 'Quiet', line: 'A letter on good paper' },
  { id: 'playful', name: 'Playful', line: 'A character says hello' },
  { id: 'dreamy', name: 'Dreamy', line: 'A night sky of your years' },
  { id: 'sunny', name: 'Sunny', line: 'A sun you can move' },
  { id: 'calm', name: 'Calm', line: 'A pond with koi to feed' },
] as const;

export type TasteId = (typeof TASTES)[number]['id'];
