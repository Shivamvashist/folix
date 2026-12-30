import {
  CalmTaste,
  DreamyTaste,
  PlayfulTaste,
  QuietTaste,
  SunnyTaste,
  type TasteSceneProps,
} from '@folix/templates/tastes';
import type { ComponentType } from 'react';

import type { TasteId } from '@/content/tastes';

/** The small picture of each taste. */
export const SCENES: Record<TasteId, ComponentType<TasteSceneProps>> = {
  quiet: QuietTaste,
  playful: PlayfulTaste,
  dreamy: DreamyTaste,
  sunny: SunnyTaste,
  calm: CalmTaste,
};
