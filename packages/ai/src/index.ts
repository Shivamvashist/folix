// Public API of @folix/ai: prompts, interview logic, CV extraction and generation.
// Rules: docs/rules/05-ai.md.
export { type CvExtraction, type ExtractedField, extractFromCvText } from './cv/extract-from-text';
export {
  CV_MAX_BYTES,
  CV_MAX_PAGES,
  type CvFileKind,
  type CvReadResult,
  detectCvFileKind,
  readCvFile,
} from './cv/read-cv-file';
