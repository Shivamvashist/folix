import { createGoogle } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';

/**
 * The one place that names a provider and its models. Callers pass a key and get a model, so another
 * provider is a change to this file only.
 */
export const CV_MODEL_ID = 'gemini-3.8-flash';

/** The model that reads CVs. Quick, and good at layouts: it sees the pages, not only their text. */
export function createCvModel(apiKey: string): LanguageModel {
  return createGoogle({ apiKey })(CV_MODEL_ID);
}
