import { Worker } from 'node:worker_threads';

import type { PdfPiece } from './pdf-lines';

export type PdfPage = { width: number; pieces: PdfPiece[]; links: string[] };
export type PdfAnswer = { kind: 'pages'; pages: PdfPage[] } | { kind: 'tooManyPages' };

/** An ordinary CV takes well under a second. */
const DEADLINE_MS = 12_000;
const MAX_MEMORY_MB = 384;

/**
 * Reads a PDF on a thread of its own and stops it when it takes too long or too much memory, so one bad
 * file cannot hold up everybody else. Rejects when the file cannot be read.
 */
export function readPdf(bytes: Uint8Array, maxPages: number, deadlineMs = DEADLINE_MS): Promise<PdfAnswer> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./pdf-worker.mjs', import.meta.url), {
      workerData: { bytes, maxPages },
      // The thread meets a stranger's file: it gets none of our keys.
      env: {},
      resourceLimits: { maxOldGenerationSizeMb: MAX_MEMORY_MB },
    });
    const finish = (settle: () => void) => {
      clearTimeout(timer);
      void worker.terminate();
      settle();
    };
    const timer = setTimeout(() => {
      finish(() => reject(new Error('Reading the PDF took too long')));
    }, deadlineMs);
    worker.once('message', (answer: PdfAnswer) => finish(() => resolve(answer)));
    worker.once('error', (error) => finish(() => reject(error)));
    worker.once('exit', () => finish(() => reject(new Error('The PDF reader stopped'))));
  });
}
