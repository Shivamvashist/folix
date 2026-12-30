// Public API of @folix/ai: prompts, interview logic, CV extraction and generation.
// Rules: docs/rules/05-ai.md.
export { createCvModel, CV_MODEL_ID } from './model';
export type { CvModel, ModelCall } from './cv/extract-with-model';
export type { CvExtraction, ExtractedField } from './cv/found-fields';
export { type CvResult, readCv } from './cv/read-cv';
export { CV_MAX_BYTES, CV_MAX_PAGES } from './cv/read-cv-file';
