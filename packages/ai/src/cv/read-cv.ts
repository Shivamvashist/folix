import { type CvModel, extractWithModel } from './extract-with-model';
import { extractFromCvText } from './extract-from-text';
import type { CvExtraction } from './found-fields';
import { type CvReadFailure, readCvFile } from './read-cv-file';

type ReadCvOptions = {
  /** Used when the CV has no email of its own. */
  accountEmail: string;
  /** Null reads with the built-in rules only. */
  model: CvModel | null;
};

export type CvResult =
  { ok: true; extraction: CvExtraction } | { ok: false; reason: CvReadFailure | 'noText' };

/**
 * Reads a CV into intake answers. With a model it is read the way a person would. Without one, or when
 * the model fails, plain rules read its text, so an upload never depends on a service being up.
 */
export async function readCv(bytes: Uint8Array, { accountEmail, model }: ReadCvOptions): Promise<CvResult> {
  const result = await readCvFile(bytes);
  if (!result.ok) return result;
  const { file } = result;

  const extraction = model ? await extractWithModel(file, model, accountEmail) : null;
  if (extraction) return { ok: true, extraction };
  if (!file.hasText) return { ok: false, reason: 'noText' };
  return { ok: true, extraction: extractFromCvText(file, accountEmail) };
}
