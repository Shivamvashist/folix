import { generateText, type LanguageModel, NoObjectGeneratedError, NoOutputGeneratedError, Output } from 'ai';

import { describeCvFile, describeCvText, READ_CV_INSTRUCTIONS } from '../prompts/read-cv';
import { type CvReply, cvReplySchema } from './cv-reply';
import { dropUnfounded } from './drop-unfounded';
import { type CvExtraction, toExtraction } from './found-fields';
import type { CvFile } from './read-cv-file';
import { toAnswers } from './to-answers';

/** One call to a model, for the caller to write down. */
export type ModelCall = {
  model: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  outcome: 'ok' | 'invalid' | 'timeout' | 'failed';
};

export type CvModel = {
  model: LanguageModel;
  id: string;
  /** Called after every call, also a failed one. */
  onCall: (call: ModelCall) => void;
};

/** Words the model may add: the start of an address, and the group the instructions name. */
const ADDED_BY_US = 'https www Spoken languages';

/** Both tries together. A person is watching the scan, and the built-in reader can still take over. */
const TIME_LIMIT_MS = 50_000;
/** The longest CV that is accepted, copied out in full, is about half of this. */
const MAX_OUTPUT_TOKENS = 24_000;

/**
 * Reads a CV with a model. A PDF goes as the file itself: the model sees where things stand, and can
 * read a scan. Null when it did not work out, so the caller can use the built-in rules instead.
 */
export async function extractWithModel(
  file: CvFile,
  { model, id, onCall }: CvModel,
  accountEmail: string,
): Promise<CvExtraction | null> {
  const signal = AbortSignal.timeout(TIME_LIMIT_MS);
  // Only an answer in the wrong shape is worth asking for again.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const started = performance.now();
    const report = (outcome: ModelCall['outcome'], usage?: { inputTokens?: number; outputTokens?: number }) =>
      onCall({
        model: id,
        inputTokens: usage?.inputTokens ?? 0,
        outputTokens: usage?.outputTokens ?? 0,
        durationMs: Math.round(performance.now() - started),
        outcome,
      });
    try {
      const result = await generateText({
        model,
        instructions: READ_CV_INSTRUCTIONS,
        messages: [{ role: 'user', content: toContent(file) }],
        output: Output.object({ schema: cvReplySchema }),
        reasoning: 'low',
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        maxRetries: 1,
        abortSignal: signal,
      });
      const reply = readReply(result);
      report(reply ? 'ok' : 'invalid', result.usage);
      if (reply) return finish(reply, file, accountEmail);
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        report('invalid', error.usage);
        continue;
      }
      report(signal.aborted ? 'timeout' : 'failed');
      // The kind of failure only: the message can hold a part of the CV.
      console.error('[ai] a CV could not be read', { model: id, error: describe(error) });
      return null;
    }
  }
  return null;
}

/** The reply, or null when the model stopped before it was complete. */
function readReply(result: { output: CvReply }): CvReply | null {
  try {
    return result.output;
  } catch (error) {
    if (NoOutputGeneratedError.isInstance(error)) return null;
    throw error;
  }
}

function describe(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown';
  const status = 'statusCode' in error ? ` ${String(error.statusCode)}` : '';
  return `${error.name}${status}`;
}

function toContent(file: CvFile) {
  if (file.kind === 'docx') {
    const links = file.links.length > 0 ? `\n\n${file.links.join('\n')}` : '';
    return [{ type: 'text' as const, text: describeCvText(file.text + links) }];
  }
  return [
    { type: 'file' as const, data: file.bytes, mediaType: 'application/pdf' },
    { type: 'text' as const, text: describeCvFile(file.links) },
  ];
}

function finish(reply: CvReply, file: CvFile, accountEmail: string): CvExtraction {
  // A scan has no text to check against. The person checks everything on the next screen anyway.
  const source = [file.text, ...file.links, ADDED_BY_US].join('\n');
  const checked = file.hasText ? dropUnfounded(reply, source) : reply;
  return toExtraction(toAnswers(checked, accountEmail), checked.email.trim() !== '');
}
